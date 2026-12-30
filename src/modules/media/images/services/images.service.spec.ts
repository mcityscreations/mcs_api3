import { NotImplementedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import sharp from 'sharp';
import { BadRequestError } from '../../../../system/errors/index.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
import { ArtworksService } from '../../../content/artworks/services/artworks.service.js';
import { MediaRepository } from '../../repository/media.repository.js';
import { S3_CLIENT } from '../../s3-client/s3-client.service.js';
import { ImagesService } from './images.service.js';
import { createImageXmp } from '../../helpers/create-xmp.helper.js';

describe('image XMP metadata', () => {
	it('escapes metadata and embeds the correct XMP structure in an image', async () => {
		const metadata = {
			title: 'Art & <light> 🎨',
			author: 'A & B',
			copyright: '© Artist <2026>',
		};
		const xmp = createImageXmp(metadata);
		expect(XMLValidator.validate(xmp)).toBe(true);

		const image = await sharp({
			create: { width: 2, height: 2, channels: 3, background: '#ffffff' },
		})
			.png()
			.withXmp(xmp)
			.toBuffer();
		const embedded = (await sharp(image).metadata()).xmp;
		expect(embedded).toBeDefined();
		const parsed: unknown = new XMLParser({
			ignoreAttributes: false,
			parseTagValue: false,
		}).parse(embedded!.toString('utf8'));
		expect(parsed).toMatchObject({
			'x:xmpmeta': {
				'rdf:RDF': {
					'rdf:Description': {
						'dc:title': {
							'rdf:Alt': {
								'rdf:li': {
									'@_xml:lang': 'x-default',
									'#text': metadata.title,
								},
							},
						},
						'dc:creator': { 'rdf:Seq': { 'rdf:li': metadata.author } },
						'dc:rights': {
							'rdf:Alt': {
								'rdf:li': {
									'@_xml:lang': 'x-default',
									'#text': metadata.copyright,
								},
							},
						},
					},
				},
			},
		});
	});

	it.each(['\u0000', '\ud800'])(
		'rejects invalid XML characters',
		(character) => {
			expect(() =>
				createImageXmp({
					title: character,
					author: 'Artist',
					copyright: 'Rights',
				}),
			).toThrow(BadRequestError);
		},
	);

	it('reports that resizing is not implemented', async () => {
		const module = await Test.createTestingModule({
			providers: [
				ImagesService,
				{ provide: MediaRepository, useValue: {} },
				{ provide: ArtworksService, useValue: {} },
				{ provide: WinstonLoggerService, useValue: {} },
				{ provide: S3_CLIENT, useValue: {} },
			],
		}).compile();
		await expect(
			module.get(ImagesService).resizeImage(
				Buffer.alloc(0),
				`
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:creator>
        <rdf:Seq>
          <rdf:li>Jean Dupont</rdf:li>
        </rdf:Seq>
      </dc:creator>
      <dc:rights>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">© 2026 Tous droits réservés</rdf:li>
        </rdf:Alt>
      </dc:rights>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>`,
			),
		).rejects.toBeInstanceOf(NotImplementedException);
		await module.close();
	});
});
