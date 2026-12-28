import { ConfigService } from '@nestjs/config';
import { NotImplementedException, UnauthorizedException } from '@nestjs/common';
import { MediaService } from './media.service.js';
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
	it('generates a unique, short-lived PUT URL for the requested content type', async () => {
		const service = new MediaService(new ConfigService(config));
		const first = await service.createUpload(upload, 'artist');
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
		expect(first.uploadUrl).not.toContain(config.MEDIA_S3_SECRET_ACCESS_KEY);
	});

	it('rejects a missing authenticated username', async () => {
		const service = new MediaService(new ConfigService(config));
		await expect(service.createUpload(upload, '')).rejects.toBeInstanceOf(
			UnauthorizedException,
		);
	});

	it('fails explicitly when storage configuration is missing', async () => {
		const service = new MediaService(new ConfigService({}));
		await expect(service.createUpload(upload, 'artist')).rejects.toThrow(
			'Missing required storage configuration: MEDIA_S3_ENDPOINT',
		);
	});

	it('does not report successful completion before it is implemented', () => {
		const service = new MediaService(new ConfigService(config));
		expect(() => service.completeUpload()).toThrow(NotImplementedException);
	});
});
