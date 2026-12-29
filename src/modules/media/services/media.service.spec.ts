import { ConfigService } from '@nestjs/config';
import { jest } from '@jest/globals';
import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MediaService } from './media.service.js';
import { JobDispatcher } from '../../../system/jobdispatcher/interfaces/jobdispatcher.interface.js';
import { UnauthorizedError } from '../../../system/errors/index.js';
import { MediaRepository } from '../repository/media.repository.js';
import {
	S3_CLIENT,
	S3Client,
	s3ClientProvider,
} from '../s3-client/s3-client.service.js';
import { S3ConfigService } from '../s3-client/s3-config.service.js';
import type { ICreateUpload } from '../schemas/create-upload.schema.js';

const config = {
	MEDIA_S3_ENDPOINT: 'https://s3.example.test',
	MEDIA_S3_REGION: 'test-region',
	MEDIA_S3_BUCKET: 'test-bucket',
	MEDIA_S3_ACCESS_KEY_ID: 'test-access-key',
	MEDIA_S3_SECRET_ACCESS_KEY: 'test-secret-key',
};

const upload: ICreateUpload = {
	fileType: 'image',
	reference: 'artwork-1',
	ownerType: 'artwork',
	filename: 'painting.jpg',
	mimeType: 'image/jpeg',
	size: 1024,
	caption: { idLanguage: 'fr', value: 'Painting' },
};

describe('MediaService', () => {
	const repository = { createUpload: jest.fn(), findUpload: jest.fn() };
	const dispatcher = { dispatch: jest.fn() };

	async function createService(values: Record<string, string>) {
		const module = await Test.createTestingModule({
			providers: [
				MediaService,
				S3ConfigService,
				s3ClientProvider,
				{ provide: ConfigService, useValue: new ConfigService(values) },
				{ provide: JobDispatcher, useValue: dispatcher },
				{ provide: MediaRepository, useValue: repository },
			],
		}).compile();
		return { service: module.get(MediaService), module };
	}

	it('generates a unique, short-lived PUT URL for the requested content type', async () => {
		const { service, module } = await createService(config);
		const storage = module.get<S3Client>(S3_CLIENT);
		const first = await service.createUpload(upload, 'artist');
		const client = storage.initialize().client;
		const second = await service.createUpload(upload, 'artist');
		const url = new URL(first.uploadUrl);

		expect(first.method).toBe('PUT');
		expect(first.headers).toEqual({ 'Content-Type': 'image/jpeg' });
		expect(first.expiresIn).toBe(300);
		expect(first.uploadId).not.toBe(second.uploadId);
		expect(url.origin).toBe(config.MEDIA_S3_ENDPOINT);
		expect(url.pathname).toBe(`/test-bucket/uploads/${first.uploadId}`);
		expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
		expect(url.searchParams.get('X-Amz-Signature')).toBeTruthy();
		expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain(
			'content-type',
		);
		expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain(
			'content-length',
		);
		expect(first.uploadUrl).not.toContain(config.MEDIA_S3_SECRET_ACCESS_KEY);
		expect(storage.initialize().client).toBe(client);
		await module.close();
	});

	it('rejects a missing authenticated username', async () => {
		const { service } = await createService({});
		await expect(service.createUpload(upload, '')).rejects.toBeInstanceOf(
			UnauthorizedError,
		);
	});

	it('rejects unsupported or inconsistent file types before creating an upload', async () => {
		const { service } = await createService(config);
		await expect(
			service.createUpload({ ...upload, mimeType: 'image/gif' }, 'artist'),
		).rejects.toBeInstanceOf(BadRequestException);
		await expect(
			service.createUpload({ ...upload, fileType: 'video' }, 'artist'),
		).rejects.toBeInstanceOf(BadRequestException);
	});

	it('allows the size limit and rejects larger files before creating an upload', async () => {
		const { service } = await createService(config);
		repository.createUpload.mockClear();
		await expect(
			service.createUpload({ ...upload, size: 1_500_000 }, 'artist'),
		).resolves.toHaveProperty('uploadUrl');
		await expect(
			service.createUpload({ ...upload, size: 1_500_001 }, 'artist'),
		).rejects.toBeInstanceOf(PayloadTooLargeException);
		expect(repository.createUpload).toHaveBeenCalledTimes(1);
	});

	it.each(Object.keys(config))(
		'fails explicitly when %s is missing',
		async (name) => {
			const { service } = await createService({ ...config, [name]: '  ' });
			await expect(service.createUpload(upload, 'artist')).rejects.toThrow(
				`Missing required storage configuration: ${name}`,
			);
		},
	);
});
