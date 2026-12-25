// src/modules/content/weather/weather.controller.ts
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import { ApiGetErrorResponses } from '../../../common/decorators/api-get-error-responses.decorator.js';
import { WeatherService } from './weather.service.js';
import { IWeatherData } from './weather.interface.js';
import { WeatherDto, WeatherArrayDto } from './weather.dtos.js';

const weatherExample: IWeatherData = {
	date: '21.12.2026 11.00',
	pressure: 1015,
	humidity: 65,
	temperature: 14,
	weather_score: 1.5,
};

function weatherResponseExample(
	path: string,
	data: IWeatherData | IWeatherData[],
) {
	return {
		success: true,
		statusCode: 200,
		path,
		data,
		method: 'GET',
		timestamp: '2026-12-21T11:19:11.501Z',
		version: 'v3',
	};
}

@ApiTags('Weather')
@Controller('weather')
export class WeatherController {
	constructor(private readonly _weatherService: WeatherService) {}

	@ApiOperation({ summary: 'Get weather data for the last hour' })
	@ApiOkResponse({
		description: 'Returns weather data in Marseilles for the last hour',
		type: WeatherDto.Output,
		example: weatherResponseExample('/weather/last1h', weatherExample),
	})
	@ApiGetErrorResponses('/weather/last1h')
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
		example: weatherResponseExample('/weather/last24h', [weatherExample]),
	})
	@ApiGetErrorResponses('/weather/last24h')
	@Get('last24h')
	async getLast24h() {
		const weatherData: IWeatherData[] | null =
			await this._weatherService.getLast24h();
		return weatherData;
	}
}
