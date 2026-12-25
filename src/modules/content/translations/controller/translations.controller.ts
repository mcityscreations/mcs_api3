// src/modules/content/translations/controller/translations.controller.ts

import { Controller, Get, Query, Header } from '@nestjs/common';
import {
	ApiBadRequestResponse,
	ApiTooManyRequestsResponse,
	ApiInternalServerErrorResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../../../../system/http/dtos/error-response.dto.js';
import { LanguageQueryDto } from '../../../../common/dtos/language.dto.js';
import { TranslationsService } from '../service/translations.service.js';
import type { ILocalizedStaticTranslations } from '../schemas/static-translations.schemas.js';

@Controller('translations')
export class TranslationsController {
	constructor(private readonly translationsService: TranslationsService) {}

	@ApiBadRequestResponse({
		description: 'Bad request due to invalid query parameters',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 400,
			code: 'BAD_REQUEST',
			message: 'Validation failed',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/translations/static',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiTooManyRequestsResponse({
		description: 'Too many requests',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 429,
			code: 'TOO_MANY_REQUESTS',
			message: 'Too many requests',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/translations/static',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiInternalServerErrorResponse({
		description: 'An unexpected server error occurred',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 500,
			code: 'INTERNAL_SERVER_ERROR',
			message: 'An unexpected server error occurred',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/translations/static',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@Get('static')
	@Header('Cache-Control', 'public, max-age=300') // Http caching for 5 minutes
	public async getStaticTranslations(
		@Query() query: LanguageQueryDto,
	): Promise<ILocalizedStaticTranslations> {
		return this.translationsService.getStaticTranslations(query.lang);
	}
}
