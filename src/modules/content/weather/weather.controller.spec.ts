import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test, TestingModule } from '@nestjs/testing';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import type { Server } from 'node:http';
import { runInNewContext } from 'node:vm';
import request from 'supertest';
import { z } from 'zod';
import { WeatherController } from './weather.controller.js';
import { WeatherService } from './weather.service.js';
import { WeatherSchema } from './weather.schemas.js';

describe('WeatherController', () => {
	let controller: WeatherController;
	let app: INestApplication<Server>;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			controllers: [WeatherController],
			providers: [{ provide: WeatherService, useValue: {} }],
		}).compile();

		controller = module.get<WeatherController>(WeatherController);
		app = module.createNestApplication<INestApplication<Server>>();
	});

	afterEach(async () => {
		await app.close();
	});

	it('should be defined', () => {
		expect(controller).toBeDefined();
	});

	it('generates an executable Swagger UI script with weather examples', async () => {
		const document = cleanupOpenApiDoc(
			SwaggerModule.createDocument(app, new DocumentBuilder().build()),
		);
		SwaggerModule.setup('docs', app, document);
		await app.init();

		const response = await request(app.getHttpServer())
			.get('/docs/swagger-ui-init.js')
			.expect(200);
		let spec: typeof document | undefined;
		const swaggerUIBundle = Object.assign(
			(options: { spec: typeof document }) => {
				spec = options.spec;
				return {};
			},
			{ presets: { apis: {} }, plugins: { DownloadUrl: {} } },
		);
		const context = {
			window: { location: { search: '', origin: 'http://localhost' } },
			SwaggerUIBundle: swaggerUIBundle,
			SwaggerUIStandalonePreset: {},
		};
		runInNewContext(`${response.text}\nwindow.onload();`, context);

		expect(spec).toBeDefined();
		const hourResponse = spec!.paths['/weather/last1h'].get!.responses['200'];
		const dayResponse = spec!.paths['/weather/last24h'].get!.responses['200'];
		if (
			!hourResponse ||
			!dayResponse ||
			!('content' in hourResponse) ||
			!('content' in dayResponse)
		) {
			throw new Error('Weather responses have no content');
		}
		const hourExample: unknown =
			hourResponse.content!['application/json'].example;
		const dayExample: unknown =
			dayResponse.content!['application/json'].example;
		expect(
			z.object({ data: WeatherSchema }).safeParse(hourExample).success,
		).toBe(true);
		expect(
			z.object({ data: WeatherSchema.array().min(1) }).safeParse(dayExample)
				.success,
		).toBe(true);
	});
});
