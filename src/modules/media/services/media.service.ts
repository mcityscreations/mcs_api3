import { Injectable, Inject } from '@nestjs/common';
import {
	CopyObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { fileTypeFromBuffer } from 'file-type';
import { uuidv7 } from 'uuidv7';
import {
	BadRequestError,
	UnauthorizedError,
	NotFoundError,
	InternalError,
} from '../../../system/errors/index.js';
import { S3_CLIENT, S3Client } from '../s3-client/s3-client.service.js';
import type { ICreateUpload } from '../schemas/create-upload.schema.js';
import type { ICreateUploadResponse } from '../schemas/create-upload-response.schema.js';
import { JobDispatcher } from '../../../system/jobdispatcher/interfaces/jobdispatcher.interface.js';
import { MediaRepository } from '../repository/media.repository.js';
import { validateFileSize } from '../validators/file-size.validator.js';
import { validateMimeType } from '../validators/mime-type.validator.js';
import type { ISaveMedia } from '../schemas/save-media.schema.js';

@Injectable()
export class MediaService {
	constructor(
		@Inject(S3_CLIENT) private readonly s3Client: S3Client,
		@Inject(JobDispatcher)
		private readonly jobDispatcher: JobDispatcher,
		private readonly mediaRepository: MediaRepository,
	) {}

	async createUpload(
		dto: ICreateUpload,
		username: string,
	): Promise<ICreateUploadResponse> {
		if (!username?.trim()) {
			throw new UnauthorizedError(
				'[MediaService] An authenticated user is required.',
			);
		}
		validateFileSize(dto.size);
		if (
			!validateMimeType(dto.mimeType) ||
			(dto.fileType === 'image' && !dto.mimeType.startsWith('image/')) ||
			(dto.fileType === 'video' && dto.mimeType !== 'video/mp4') ||
			dto.fileType === 'document'
		) {
			throw new BadRequestError('Unsupported media type.');
		}

		const { client, bucket } = this.s3Client.initialize();
		const uploadId = uuidv7();
		const expiresIn = 300;
		const command = new PutObjectCommand({
			Bucket: bucket,
			Key: `uploads/${uploadId}`,
			ContentType: dto.mimeType,
			ContentLength: dto.size,
		});
		const uploadUrl = await getSignedUrl(client, command, {
			expiresIn,
			signableHeaders: new Set(['content-type', 'content-length']),
		});
		await this.mediaRepository.createUpload(uploadId, username, dto);

		return {
			uploadId,
			uploadUrl,
			method: 'PUT',
			headers: { 'Content-Type': dto.mimeType },
			expiresIn,
		};
	}

	async completeUpload(
		uploadId: string,
		username: string,
	): Promise<{ status: 'queued' }> {
		if (!username?.trim()) {
			throw new UnauthorizedError(
				'[MediaService] An authenticated user is required.',
			);
		}
		let upload = await this.mediaRepository.findUpload(uploadId, username);
		if (!upload) {
			throw new NotFoundError('Upload not found.');
		}
		if (upload.status === 'queued') {
			return { status: 'queued' };
		}
		validateFileSize(upload.request.size);

		const { client, bucket } = this.s3Client.initialize();
		if (!upload.snapshotKey) {
			const sourceKey = `uploads/${uploadId}`;
			const source = await client.send(
				new HeadObjectCommand({ Bucket: bucket, Key: sourceKey }),
			);
			if (source.ContentLength === undefined) {
				throw new InternalError(
					'Storage did not provide the uploaded file size.',
				);
			}
			validateFileSize(source.ContentLength);
			if (source.ContentLength !== upload.request.size) {
				throw new BadRequestError(
					'Uploaded file size does not match the request.',
				);
			}
			const snapshotKey = `upload-snapshots/${uploadId}/${uuidv7()}`;
			await client.send(
				new CopyObjectCommand({
					Bucket: bucket,
					Key: snapshotKey,
					CopySource: `${encodeURIComponent(bucket)}/${sourceKey}`,
				}),
			);
			const snapshot = await client.send(
				new HeadObjectCommand({ Bucket: bucket, Key: snapshotKey }),
			);
			if (snapshot.ContentLength === undefined) {
				throw new InternalError(
					'Storage did not provide the snapshot file size.',
				);
			}
			validateFileSize(snapshot.ContentLength);
			if (snapshot.ContentLength !== upload.request.size) {
				throw new BadRequestError(
					'Uploaded file size does not match the request.',
				);
			}
			const object = await client.send(
				new GetObjectCommand({
					Bucket: bucket,
					Key: snapshotKey,
					Range: 'bytes=0-4100',
				}),
			);
			if (!object.Body) {
				throw new BadRequestError('Uploaded file is empty.');
			}
			const detected = await fileTypeFromBuffer(
				await object.Body.transformToByteArray(),
			);
			if (
				!detected ||
				!validateMimeType(detected.mime) ||
				detected.mime !== upload.request.mimeType
			) {
				throw new BadRequestError(
					'Uploaded file type does not match the request.',
				);
			}
			await this.mediaRepository.setSnapshot(uploadId, snapshotKey);
			upload = await this.mediaRepository.findUpload(uploadId, username);
			if (!upload?.snapshotKey) {
				throw new InternalError('Failed to persist upload snapshot.');
			}
		}

		const queue =
			upload.request.fileType === 'image'
				? 'media.upload-image'
				: 'media.upload-video';
		await this.jobDispatcher.dispatch(
			queue,
			'complete-upload',
			{
				id: uuidv7(),
				pattern: queue,
				timestamp: new Date().toISOString(),
				version: '1.0.0',
				correlationId: uploadId,
				data: {
					uploadId,
					objectKey: upload.snapshotKey,
					mimeType: upload.request.mimeType,
					username,
				},
			},
			{ jobId: uploadId },
		);
		await this.mediaRepository.markQueued(uploadId);
		return { status: 'queued' };
	}

	async getUploadData(uploadId: string, username: string) {
		const upload = await this.mediaRepository.findUpload(uploadId, username);
		if (!upload) {
			throw new NotFoundError(`Upload data with ID ${uploadId} not found.`);
		}
		return upload;
	}

	/** This method saves media information to the repository.
	 * @param payload The media information to be saved.
	 */
	async saveMedia(payload: ISaveMedia): Promise<void> {
		const idMedia =
			payload.mediaType == 'image'
				? await this.mediaRepository.saveImage(payload)
				: undefined;
		return idMedia;
	}
}
