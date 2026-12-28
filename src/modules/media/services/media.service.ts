import { randomUUID } from 'node:crypto';
import {
	Injectable,
	NotImplementedException,
	UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { ICreateUpload } from '../schemas/create-upload.schema.js';
import type { ICreateUploadResponse } from '../schemas/create-upload-response.schema.js';

@Injectable()
export class MediaService {
	constructor(private readonly configService: ConfigService) {}

	async createUpload(
		dto: ICreateUpload,
		username: string,
	): Promise<ICreateUploadResponse> {
		if (!username?.trim()) {
			throw new UnauthorizedException('An authenticated user is required.');
		}

		const endpoint = this.getStorageConfig('MEDIA_S3_ENDPOINT');
		const region = this.getStorageConfig('MEDIA_S3_REGION');
		const bucket = this.getStorageConfig('MEDIA_S3_BUCKET');
		const accessKeyId = this.getStorageConfig('MEDIA_S3_ACCESS_KEY_ID');
		const secretAccessKey = this.getStorageConfig('MEDIA_S3_SECRET_ACCESS_KEY');
		const uploadId = randomUUID();
		const expiresIn = 300;
		const client = new S3Client({
			endpoint,
			region,
			forcePathStyle: true,
			credentials: { accessKeyId, secretAccessKey },
			requestChecksumCalculation: 'WHEN_REQUIRED',
		});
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

	private getStorageConfig(name: string): string {
		const value = this.configService.get<string>(name);
		if (!value?.trim()) {
			throw new Error(`Missing required storage configuration: ${name}`);
		}
		return value;
	}
}
