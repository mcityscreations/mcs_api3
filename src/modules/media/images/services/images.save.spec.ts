import { PutObjectCommand } from '@aws-sdk/client-s3';
import { Test, type TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import sharp from 'sharp';
import { InternalError } from '../../../../system/errors/index.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
import { ArtworksService } from '../../../content/artworks/services/artworks.service.js';
import { createImageXmp } from '../../helpers/create-xmp.helper.js';
import { MediaRepository } from '../../repository/media.repository.js';
import { S3_CLIENT } from '../../s3-client/s3-client.service.js';
import type { IUploadRecord } from '../../schemas/upload-record.schema.js';
import { ImagesService } from './images.service.js';

describe('ImagesService.saveImage', () => {
	let module: TestingModule;
	let service: ImagesService;
	let image: Buffer;
	const send = jest.fn<(command: PutObjectCommand) => Promise<void>>();
	const logger = { error: jest.fn() };
	const upload: IUploadRecord = {
		uploadId: 'upload-1',
		username: 'artist',
		request: {
			fileType: 'image',
			ownerType: 'artwork',
			reference: 'artwork-1',
			filename: 'artwork.png',
			mimeType: 'image/png',
			size: 100,
			caption: { idLanguage: 'en', value: 'Artwork' },
		},
		snapshotKey: 'snapshot',
		status: 'queued',
	};

	beforeAll(async () => {
		const xmp = createImageXmp({
			title: 'Artwork',
			author: 'Artist',
			copyright: 'Rights',
		});
		image = await sharp({
			create: { width: 10, height: 5, channels: 3, background: '#ffffff' },
		})
			.png()
			.withXmp(xmp)
			.toBuffer();
		module = await Test.createTestingModule({
			providers: [
				ImagesService,
				{ provide: MediaRepository, useValue: {} },
				{ provide: ArtworksService, useValue: {} },
				{ provide: WinstonLoggerService, useValue: logger },
				{
					provide: S3_CLIENT,
					useValue: {
						initialize: () => ({ client: { send }, bucket: 'images' }),
					},
				},
			],
		}).compile();
		service = module.get(ImagesService);
	});

	beforeEach(() => {
		jest.resetAllMocks();
		send.mockResolvedValue();
	});

	afterAll(async () => {
		await module.close();
	});

	it('uploads WebP with the correct content type and preserved XMP', async () => {
		const variants = await service.resizeImage(
			image,
			createImageXmp({
				title: 'Artwork',
				author: 'Artist',
				copyright: 'Rights',
			}),
		);
		const key = await service.saveImage(variants[0].buffer, 'sm', upload);

		expect(key).toBe('image/artwork/artwork-1/upload-1-sm.webp');
		expect(send).toHaveBeenCalledTimes(1);
		const command = send.mock.calls[0][0];
		expect(command).toBeInstanceOf(PutObjectCommand);
		expect(command.input).toMatchObject({
			Bucket: 'images',
			Key: key,
			ContentType: 'image/webp',
		});
		const body = command.input.Body;
		if (!Buffer.isBuffer(body)) {
			throw new Error('Expected the uploaded body to be a Buffer.');
		}
		const saved = await sharp(body).metadata();
		expect(saved.format).toBe('webp');
		expect(saved.width).toBe(10);
		expect(saved.height).toBe(5);
		expect(saved.xmp?.toString()).toContain('Artwork');
		expect(saved.xmp?.toString()).toContain('Artist');
		expect(saved.xmp?.toString()).toContain('Rights');
	});

	it('uses the same key on retry and distinct keys for other variants and uploads', async () => {
		const first = await service.saveImage(image, 'sm', upload);
		const retry = await service.saveImage(image, 'sm', upload);
		const medium = await service.saveImage(image, 'md', upload);
		const other = await service.saveImage(image, 'sm', {
			...upload,
			uploadId: 'upload-2',
		});

		expect(retry).toBe(first);
		expect(medium).not.toBe(first);
		expect(other).not.toBe(first);
		expect(send.mock.calls.map(([command]) => command.input.Key)).toEqual([
			first,
			first,
			medium,
			other,
		]);
	});

	it('logs an upload failure and propagates an internal error', async () => {
		send.mockRejectedValueOnce(null);

		await expect(service.saveImage(image, 'sm', upload)).rejects.toThrow(
			InternalError,
		);
		expect(logger.error).toHaveBeenCalledWith(
			expect.stringContaining('An unknown error occurred.'),
		);
	});

	it('does not upload when image conversion fails', async () => {
		await expect(
			service.saveImage(Buffer.from('not an image'), 'sm', upload),
		).rejects.toThrow();
		expect(send).not.toHaveBeenCalled();
	});
});
