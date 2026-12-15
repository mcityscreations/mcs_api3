import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UrlsService {
	constructor(private readonly configService: ConfigService) {}

	getAPIUrl(): string {
		const apiUrl = this.configService.get<string>('API_URL') || 'localhost';
		return apiUrl;
	}
}
