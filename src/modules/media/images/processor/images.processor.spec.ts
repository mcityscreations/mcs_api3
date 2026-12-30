import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { Job, UnrecoverableError } from 'bullmq';
import sharp from 'sharp';
import {
	BadRequestError,
	InternalError,
} from '../../../../system/errors/index.js';
import type { IJobDescriptor } from '../../../../system/jobdispatcher/schemas/job.schema.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
import { createImageXmp } from '../../helpers/create-xmp.helper.js';
import type { ICompleteUploadJob } from '../../schemas/complete-upload-job.schema.js';
import type { IUploadRecord } from '../../schemas/upload-record.schema.js';
import { MediaService } from '../../services/media.service.js';
import { ImagesService } from '../services/images.service.js';
import { ProcessImageUploadProcessor } from './images.processor.js';

const image = {
	uploadId: 'upload-1',
	objectKey: 'upload-snapshots/upload-1/snapshot',
	mimeType: 'image/png',
	username: 'artist',
};

const upload: IUploadRecord = {
	uploadId: image.uploadId,
	username: image.username,
	request: {
		fileType: 'image',
		reference: 'artwork-1',
		ownerType: 'artwork',
		filename: 'artwork.png',
		mimeType: image.mimeType,
		size: 100,
		caption: { idLanguage: 'en', value: 'Artwork' },
	},
	snapshotKey: image.objectKey,
	status: 'queued',
};

const metadata = {
	title: 'Artwork',
	author: 'Artist',
	copyright: 'All rights reserved.',
};

function createJob() {
	return {
		id: image.uploadId,
		name: 'complete-upload',
		queueName: 'media.upload-image',
		data: {
			id: '019b902e-d7e5-75d5-92a7-8d257c91c375',
			pattern: 'media.upload-image',
			timestamp: '2026-01-01T00:00:00.000Z',
			version: '1.0.0',
			correlationId: image.uploadId,
			data: image,
		},
	} as unknown as Job<IJobDescriptor<ICompleteUploadJob>>;
}

describe('ProcessImageUploadProcessor', () => {
	let processor: ProcessImageUploadProcessor;
	let png: Buffer;
	const mediaService = {
		getUploadData: jest.fn<MediaService['getUploadData']>(),
	};
	const imagesService = {
		getImageMetadata: jest.fn<ImagesService['getImageMetadata']>(),
		getImageBuffer: jest.fn<ImagesService['getImageBuffer']>(),
		resizeImage: jest.fn<ImagesService['resizeImage']>(),
		saveImage: jest.fn<ImagesService['saveImage']>(),
	};
	const logger = { log: jest.fn(), warn: jest.fn(), error: jest.fn() };
	const variants: Awaited<ReturnType<ImagesService['resizeImage']>> = [
		{ imageSize: 'sm', buffer: Buffer.from('small') },
		{ imageSize: 'md', buffer: Buffer.from('medium') },
		{ imageSize: 'lg', buffer: Buffer.from('large') },
	];

	beforeAll(async () => {
		png = await sharp({
			create: { width: 2, height: 2, channels: 3, background: '#ffffff' },
		})
			.png()
			.toBuffer();
		const module = await Test.createTestingModule({
			providers: [
				ProcessImageUploadProcessor,
				{ provide: MediaService, useValue: mediaService },
				{ provide: ImagesService, useValue: imagesService },
				{ provide: WinstonLoggerService, useValue: logger },
			],
		}).compile();
		processor = module.get(ProcessImageUploadProcessor);
	});

	beforeEach(() => {
		jest.resetAllMocks();
		mediaService.getUploadData.mockResolvedValue(upload);
		imagesService.getImageMetadata.mockResolvedValue(metadata);
		imagesService.getImageBuffer.mockResolvedValue(png);
		imagesService.resizeImage.mockResolvedValue(variants);
		imagesService.saveImage.mockResolvedValue('image/key.webp');
	});

	it('validates the image and saves each variant with the upload data', async () => {
		await expect(processor.process(createJob())).resolves.toBeUndefined();

		expect(mediaService.getUploadData).toHaveBeenCalledWith(
			image.uploadId,
			image.username,
		);
		expect(imagesService.getImageMetadata).toHaveBeenCalledWith(
			image.uploadId,
			image.username,
		);
		expect(imagesService.getImageBuffer).toHaveBeenCalledWith(
			image.uploadId,
			image.objectKey,
			image.username,
		);
		expect(imagesService.resizeImage).toHaveBeenCalledWith(
			png,
			createImageXmp(metadata),
		);
		expect(imagesService.saveImage).toHaveBeenCalledTimes(3);
		for (const variant of variants) {
			expect(imagesService.saveImage).toHaveBeenCalledWith(
				variant.buffer,
				variant.imageSize,
				upload,
			);
		}
	});

	it('rejects invalid jobs without accessing storage', async () => {
		const job = createJob();
		job.name = '';

		await expect(processor.process(job)).rejects.toBeInstanceOf(
			UnrecoverableError,
		);
		expect(logger.error).toHaveBeenCalled();
		expect(mediaService.getUploadData).not.toHaveBeenCalled();
		expect(imagesService.saveImage).not.toHaveBeenCalled();
	});

	it('treats missing metadata as an unrecoverable error', async () => {
		imagesService.getImageMetadata.mockResolvedValue(null);

		await expect(processor.process(createJob())).rejects.toThrow(
			UnrecoverableError,
		);
		expect(imagesService.getImageBuffer).not.toHaveBeenCalled();
		expect(imagesService.saveImage).not.toHaveBeenCalled();
	});

	it('treats a missing buffer as an unrecoverable error', async () => {
		imagesService.getImageBuffer.mockResolvedValue(null);

		await expect(processor.process(createJob())).rejects.toThrow(
			UnrecoverableError,
		);
		expect(imagesService.resizeImage).not.toHaveBeenCalled();
		expect(imagesService.saveImage).not.toHaveBeenCalled();
	});

	it('rejects an unsupported image before resizing', async () => {
		const webp = await sharp(png).webp().toBuffer();
		imagesService.getImageBuffer.mockResolvedValue(webp);

		await expect(processor.process(createJob())).rejects.toThrow(
			UnrecoverableError,
		);
		expect(imagesService.resizeImage).not.toHaveBeenCalled();
		expect(imagesService.saveImage).not.toHaveBeenCalled();
	});

	it('does not retry a bad request or a duplicate error', async () => {
		imagesService.resizeImage.mockRejectedValueOnce(
			new BadRequestError('Invalid image'),
		);
		await expect(processor.process(createJob())).rejects.toThrow(
			UnrecoverableError,
		);

		imagesService.resizeImage.mockRejectedValueOnce(
			Object.assign(new Error('Duplicate'), { code: '23505' }),
		);
		await expect(processor.process(createJob())).rejects.toThrow(
			UnrecoverableError,
		);
		expect(imagesService.saveImage).not.toHaveBeenCalled();
	});

	it('propagates a storage failure as a retryable internal error', async () => {
		imagesService.saveImage.mockRejectedValueOnce(new Error('Storage offline'));

		await expect(processor.process(createJob())).rejects.toThrow(InternalError);
		expect(imagesService.saveImage).toHaveBeenCalledTimes(1);
		expect(logger.log).not.toHaveBeenCalled();
	});
});
