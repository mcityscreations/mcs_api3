import { INestApplication } from '@nestjs/common';
import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	jest,
} from '@jest/globals';
import { Test } from '@nestjs/testing';
import { ZodValidationPipe } from 'nestjs-zod';
import { Server } from 'node:http';
import request from 'supertest';
import { TranslationsService } from '../service/translations.service.js';
import { TranslationsController } from './translations.controller.js';

describe('TranslationsController', () => {
	let app: INestApplication;
	const getStaticTranslations =
		jest.fn<TranslationsService['getStaticTranslations']>();

	beforeAll(async () => {
		const module = await Test.createTestingModule({
			controllers: [TranslationsController],
			providers: [
				{ provide: TranslationsService, useValue: { getStaticTranslations } },
			],
		}).compile();

		app = module.createNestApplication();
		app.useGlobalPipes(new ZodValidationPipe());
		await app.init();
	});

	beforeEach(() => {
		getStaticTranslations.mockReset();
		getStaticTranslations.mockResolvedValue({
			nav: { home: { value: 'Accueil' } },
			button: {},
			label: {},
		});
	});
	afterAll(async () => app.close());

	it('passes the requested language to the service', async () => {
		await request(app.getHttpServer() as Server)
			.get('/translations/static?lang=fr')
			.expect(200)
			.expect({ nav: { home: { value: 'Accueil' } }, button: {}, label: {} });

		expect(getStaticTranslations).toHaveBeenCalledWith('fr');
	});

	it('defaults to English and rejects invalid language codes', async () => {
		await request(app.getHttpServer() as Server)
			.get('/translations/static')
			.expect(200);
		expect(getStaticTranslations).toHaveBeenCalledWith('en');

		getStaticTranslations.mockClear();
		await request(app.getHttpServer() as Server)
			.get('/translations/static?lang=invalid')
			.expect(400);
		expect(getStaticTranslations).not.toHaveBeenCalled();
	});
});
