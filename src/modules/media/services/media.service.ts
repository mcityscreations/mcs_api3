import { randomUUID } from 'node:crypto';
import {
	Injectable,
	Inject,
	NotImplementedException,
	UnauthorizedException,
} from '@nestjs/common';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { S3_CLIENT, S3Client } from '../s3-client/s3-client.service.js';
import type { ICreateUpload } from '../schemas/create-upload.schema.js';
import type { ICreateUploadResponse } from '../schemas/create-upload-response.schema.js';

@Injectable()
export class MediaService {
	constructor(@Inject(S3_CLIENT) private readonly s3Client: S3Client) {}

	async createUpload(
		dto: ICreateUpload,
		username: string,
	): Promise<ICreateUploadResponse> {
		if (!username?.trim()) {
			throw new UnauthorizedException('An authenticated user is required.');
		}

		const { client, bucket } = this.s3Client.initialize();
		const uploadId = randomUUID();
		const expiresIn = 300;
		const command = new PutObjectCommand({
			Bucket: bucket,
			Key: `uploads/${uploadId}`,
			ContentType: dto.mimeType,
		});
		const uploadUrl = await getSignedUrl(client, command, {
			expiresIn,
			signableHeaders: new Set(['content-type']),
		});

		return {
			uploadId,
			uploadUrl,
			method: 'PUT',
			headers: { 'Content-Type': dto.mimeType },
			expiresIn,
		};
	}

	completeUpload(): never {
		throw new NotImplementedException('Upload completion is not implemented.');
	}
}
