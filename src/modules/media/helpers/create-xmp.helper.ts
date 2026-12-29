import { BadRequestError } from '../../../system/errors/index.js';
import { jsonToXMLConverter } from '../../../common/utils/jsonToXML.utils.js';

export interface ImageMetadata {
	title: string;
	author: string;
	copyright: string;
}
export function createImageXmp(metadata: ImageMetadata): string {
	for (const value of [metadata.title, metadata.author, metadata.copyright]) {
		for (const character of value) {
			const code = character.codePointAt(0);
			if (
				code === undefined ||
				(code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
				(code >= 0xd800 && code <= 0xdfff) ||
				code === 0xfffe ||
				code === 0xffff
			) {
				throw new BadRequestError(
					'Image metadata contains invalid XML characters.',
				);
			}
		}
	}

	return jsonToXMLConverter(
		{
			'@_xmlns:x': 'adobe:ns:meta/',
			'rdf:RDF': {
				'@_xmlns:rdf': 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
				'rdf:Description': {
					'@_rdf:about': '',
					'@_xmlns:dc': 'http://purl.org/dc/elements/1.1/',
					'dc:title': {
						'rdf:Alt': {
							'rdf:li': { '@_xml:lang': 'x-default', '#text': metadata.title },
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
		'x:xmpmeta',
	);
}
