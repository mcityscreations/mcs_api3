import {
	BadRequestException,
	NotFoundException,
	PayloadTooLargeException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import {
	CopyObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { JobDispatcher } from '../../../system/jobdispatcher/interfaces/jobdispatcher.interface.js';
import { S3_CLIENT } from '../s3-client/s3-client.service.js';
import {
	MediaRepository,
	type UploadRecord,
} from '../repository/media.repository.js';
import { MediaService } from './media.service.js';

const uploadId = 'c0c4d973-a84b-4cad-8236-2c9b8cb89015';
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0, 0, 0, 0]);
const png = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
	'base64',
);
const mp4 = Buffer.from(
	'000000186674797069736f6d0000020069736f6d69736f32',
	'hex',
);

describe('completeUpload', () => {
	async function setup(
		bytes: Buffer,
		mimeType: string,
		fileType: 'image' | 'video',
	) {
		const record: UploadRecord = {
			uploadId,
			username: 'artist',
			request: {
				fileType,
				reference: 'artwork-1',
				ownerType: 'artwork',
				filename: 'file',
				mimeType,
				size: bytes.length,
				caption: { idLanguage: 'fr', value: 'Title' },
			},
			snapshotKey: null,
			status: 'pending',
		};
		const repository = {
			findUpload: jest.fn((_id: string, username: string) =>
				Promise.resolve(username === record.username ? record : undefined),
			),
			setSnapshot: jest.fn((_id: string, key: string) => {
				record.snapshotKey ??= key;
				return Promise.resolve();
			}),
			markQueued: jest.fn(() => {
				record.status = 'queued';
				return Promise.resolve();
			}),
		};
		const send = jest.fn((command: unknown) => {
			if (command instanceof HeadObjectCommand)
				return Promise.resolve({ ContentLength: bytes.length });
			if (command instanceof CopyObjectCommand) return Promise.resolve({});
			if (command instanceof GetObjectCommand) {
				return Promise.resolve({
					Body: { transformToByteArray: () => Promise.resolve(bytes) },
				});
			}
			throw new Error('Unexpected S3 command');
		});
		const dispatch = jest
			.fn<(...args: unknown[]) => Promise<void>>()
			.mockResolvedValue();
		const module = await Test.createTestingModule({
			providers: [
				MediaService,
				{
					provide: S3_CLIENT,
					useValue: {
						initialize: () => ({ client: { send }, bucket: 'bucket' }),
					},
				},
				{ provide: JobDispatcher, useValue: { dispatch } },
				{ provide: MediaRepository, useValue: repository },
			],
		}).compile();
		return {
			service: module.get(MediaService),
			record,
			repository,
			dispatch,
			send,
		};
	}

	it.each([
		[jpeg, 'image/jpeg', 'image', 'media.upload-image'],
		[png, 'image/png', 'image', 'media.upload-image'],
		[mp4, 'video/mp4', 'video', 'media.upload-video'],
	] as const)('queues validated %s in %s', async (bytes, mime, type, queue) => {
		const { service, record, dispatch } = await setup(bytes, mime, type);
		await expect(service.completeUpload(uploadId, 'artist')).resolves.toEqual({
			status: 'queued',
		});
		expect(record.snapshotKey).toMatch(
			new RegExp(`^upload-snapshots/${uploadId}/`),
		);
		expect(dispatch).toHaveBeenCalledWith(
			queue,
			'complete-upload',
			expect.objectContaining({
				data: {
					uploadId,
					objectKey: record.snapshotKey,
					mimeType: mime,
					username: 'artist',
				},
			}),
			{ jobId: uploadId },
		);
		await service.completeUpload(uploadId, 'artist');
		expect(dispatch).toHaveBeenCalledTimes(1);
	});

	it('rejects a file that does not match the declared type', async () => {
		const { service, dispatch, repository } = await setup(
			jpeg,
			'image/png',
			'image',
		);
		await expect(
			service.completeUpload(uploadId, 'artist'),
		).rejects.toBeInstanceOf(BadRequestException);
		expect(dispatch).not.toHaveBeenCalled();
		expect(repository.setSnapshot).not.toHaveBeenCalled();
	});

	it('does not expose or process another user’s upload', async () => {
		const { service, dispatch, send } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		await expect(
			service.completeUpload(uploadId, 'other'),
		).rejects.toBeInstanceOf(NotFoundException);
		expect(send).not.toHaveBeenCalled();
		expect(dispatch).not.toHaveBeenCalled();
	});

	it('keeps the snapshot pending if dispatch fails', async () => {
		const { service, dispatch, repository, record } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		dispatch.mockRejectedValueOnce(new Error('queue unavailable'));
		await expect(service.completeUpload(uploadId, 'artist')).rejects.toThrow(
			'queue unavailable',
		);
		expect(record.snapshotKey).toBeTruthy();
		expect(repository.markQueued).not.toHaveBeenCalled();
		await expect(service.completeUpload(uploadId, 'artist')).resolves.toEqual({
			status: 'queued',
		});
	});

	it('retries with the same snapshot and job ID if saving the queued status fails', async () => {
		const { service, dispatch, repository, record } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		repository.markQueued.mockRejectedValueOnce(
			new Error('database unavailable'),
		);
		await expect(service.completeUpload(uploadId, 'artist')).rejects.toThrow(
			'database unavailable',
		);
		const snapshotKey = record.snapshotKey;
		await service.completeUpload(uploadId, 'artist');
		expect(record.snapshotKey).toBe(snapshotKey);
		expect(repository.setSnapshot).toHaveBeenCalledTimes(1);
		expect(dispatch).toHaveBeenCalledTimes(2);
		expect(dispatch).toHaveBeenLastCalledWith(
			'media.upload-image',
			'complete-upload',
			expect.objectContaining({
				data: {
					uploadId,
					objectKey: snapshotKey,
					mimeType: 'image/jpeg',
					username: 'artist',
				},
			}),
			{ jobId: uploadId },
		);
	});

	it('rejects a size mismatch before copying or dispatching', async () => {
		const { service, send, dispatch } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		send.mockResolvedValueOnce({ ContentLength: jpeg.length + 1 });
		await expect(
			service.completeUpload(uploadId, 'artist'),
		).rejects.toBeInstanceOf(BadRequestException);
		expect(send).toHaveBeenCalledTimes(1);
		expect(dispatch).not.toHaveBeenCalled();
	});

	it('rejects an oversized source object before copying or dispatching', async () => {
		const { service, send, dispatch } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		send.mockResolvedValueOnce({ ContentLength: 1_500_001 });
		await expect(
			service.completeUpload(uploadId, 'artist'),
		).rejects.toBeInstanceOf(PayloadTooLargeException);
		expect(send).toHaveBeenCalledTimes(1);
		expect(dispatch).not.toHaveBeenCalled();
	});

	it('rejects an oversized snapshot if the source changes during copying', async () => {
		const { service, send, dispatch } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		send
			.mockResolvedValueOnce({ ContentLength: jpeg.length })
			.mockResolvedValueOnce({})
			.mockResolvedValueOnce({ ContentLength: 1_500_001 });
		await expect(
			service.completeUpload(uploadId, 'artist'),
		).rejects.toBeInstanceOf(PayloadTooLargeException);
		expect(send).toHaveBeenCalledTimes(3);
		expect(dispatch).not.toHaveBeenCalled();
	});

	it('rejects a pending upload created with an oversized declared size', async () => {
		const { service, record, send, dispatch } = await setup(
			jpeg,
			'image/jpeg',
			'image',
		);
		record.request.size = 1_500_001;
		await expect(
			service.completeUpload(uploadId, 'artist'),
		).rejects.toBeInstanceOf(PayloadTooLargeException);
		expect(send).not.toHaveBeenCalled();
		expect(dispatch).not.toHaveBeenCalled();
	});
});
