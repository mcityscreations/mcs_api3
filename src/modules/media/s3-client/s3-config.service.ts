import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class S3ConfigService {
	constructor(private readonly configService: ConfigService) {}

	get config() {
		return {
			endpoint: this.getRequired('MEDIA_S3_ENDPOINT'),
			region: this.getRequired('MEDIA_S3_REGION'),
			bucket: this.getRequired('MEDIA_S3_BUCKET'),
			accessKeyId: this.getRequired('MEDIA_S3_ACCESS_KEY_ID'),
			secretAccessKey: this.getRequired('MEDIA_S3_SECRET_ACCESS_KEY'),
		};
	}

	private getRequired(name: string): string {
		const value = this.configService.get<string>(name);
		if (!value?.trim()) {
			throw new Error(`Missing required storage configuration: ${name}`);
		}
		return value;
	}
}
