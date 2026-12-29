import { Injectable } from '@nestjs/common';
import { S3Client as AwsS3Client } from '@aws-sdk/client-s3';
import { S3ConfigService } from './s3-config.service.js';

export const S3_CLIENT = 'S3_CLIENT';

@Injectable()
export class S3Client {
	private storage?: { client: AwsS3Client; bucket: string };

	constructor(private readonly s3ConfigService: S3ConfigService) {}

	public initialize(): { client: AwsS3Client; bucket: string } {
		if (!this.storage) {
			const { endpoint, region, bucket, accessKeyId, secretAccessKey } =
				this.s3ConfigService.config;
			this.storage = {
				client: new AwsS3Client({
					endpoint,
					region,
					forcePathStyle: true,
					credentials: { accessKeyId, secretAccessKey },
					requestChecksumCalculation: 'WHEN_REQUIRED',
				}),
				bucket,
			};
		}
		return this.storage;
	}
}

export const s3ClientProvider = {
	provide: S3_CLIENT,
	useFactory: (s3ConfigService: S3ConfigService) =>
		new S3Client(s3ConfigService),
	inject: [S3ConfigService],
};
