// src/modules/content/weather/weather.controller.ts
import { Controller, Get } from '@nestjs/common';
import {
	ApiTags,
	ApiOperation,
	ApiOkResponse,
	ApiTooManyRequestsResponse,
	ApiInternalServerErrorResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../../../system/http/dtos/error-response.dto.js';
import { WeatherService } from './weather.service.js';
import { IWeatherData } from './weather.interface.js';
import { WeatherDto, WeatherArrayDto } from './weather.dtos.js';

@ApiTags('Weather')
@Controller('weather')
export class WeatherController {
	constructor(private readonly _weatherService: WeatherService) {}

	@ApiOperation({ summary: 'Get weather data for the last hour' })
	@ApiOkResponse({
		description: 'Returns weather data in Marseilles for the last hour',
		type: WeatherDto.Output,
		example: {
			success: true,
			statusCode: 200,
			path: '/weather/last1h',
			data: {
				date: '21.12.2026 11.00',
				pressure: 1015,
				humidity: 65,
				temperature: 14,
				weather_score: 1.5,
			},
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
			path: '/weather/last1h',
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
			path: '/weather/last1h',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@Get('last1h')
	async getLastHour() {
		const weatherData: IWeatherData | null =
			await this._weatherService.getLastHour();

		return weatherData;
	}

	@ApiOperation({ summary: 'Get weather data for the last 24 hours' })
	@ApiOkResponse({
		description: 'Returns weather data in Marseilles for the last 24 hours',
		type: WeatherArrayDto.Output,
		example: {
			success: true,
			statusCode: 200,
			path: '/weather/last24h',
			data: [
				{
					date: '21.12.2026 11.00',
					pressure: 1015,
					humidity: 65,
					temperature: 14,
					weather_score: 1.5,
				},
			],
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
			path: '/weather/last24h',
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
			path: '/weather/last24h',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@Get('last24h')
	async getLast24h() {
		const weatherData: IWeatherData[] | null =
			await this._weatherService.getLast24h();
		return weatherData;
	}
}
