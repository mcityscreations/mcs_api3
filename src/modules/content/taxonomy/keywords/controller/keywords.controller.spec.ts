import {
	CallHandler,
	ExecutionContext,
	INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { ZodValidationPipe } from 'nestjs-zod';
import { Server } from 'node:http';
import request from 'supertest';
import { MandatoryAuthGuard } from '../../../../security/guards/mandatory-auth/mandatory-auth.guard.js';
import { ThrottlerInterceptor } from '../../../../security/interceptors/throttler/throttler.interceptor.js';
import { KeywordsService } from '../service/keywords.service.js';
import { KeywordsController } from './keywords.controller.js';

describe('KeywordsController', () => {
	let app: INestApplication;
	const create = jest.fn();

	beforeAll(async () => {
		const module = await Test.createTestingModule({
			controllers: [KeywordsController],
			providers: [{ provide: KeywordsService, useValue: { create } }],
		})
			.overrideGuard(MandatoryAuthGuard)
			.useValue({ canActivate: () => true })
			.overrideInterceptor(ThrottlerInterceptor)
			.useValue({
				intercept: (_context: ExecutionContext, next: CallHandler) =>
					next.handle(),
			})
			.compile();

		app = module.createNestApplication();
		app.useGlobalPipes(new ZodValidationPipe());
		await app.init();
	});

	afterEach(() => create.mockReset());
	afterAll(async () => app.close());

	it('validates and passes the parsed body to the service', async () => {
		const body = [
			{
				idLanguage: 'fr',
				value: 'Sestri Levante',
				slug: 'sestri-levante',
				extra: 'removed',
			},
			{
				idLanguage: 'en',
				value: 'Sestri Levante',
				slug: 'sestri-levante',
			},
		];
		create.mockResolvedValue({ name: 'Sestri Levante' });

		await request(app.getHttpServer() as Server)
			.post('/taxonomy/keywords')
			.send(body)
			.expect(201)
			.expect({ name: 'Sestri Levante' });

		expect(create).toHaveBeenCalledWith([
			{
				idLanguage: body[0].idLanguage,
				value: body[0].value,
				slug: body[0].slug,
			},
			body[1],
		]);
	});

	it('rejects invalid language codes before calling the service', async () => {
		await request(app.getHttpServer() as Server)
			.post('/taxonomy/keywords')
			.send([{ idLanguage: 'invalid', value: 'Artwork', slug: 'artwork' }])
			.expect(400);

		expect(create).not.toHaveBeenCalled();
	});

	it('rejects invalid keyword values before calling the service', async () => {
		await request(app.getHttpServer() as Server)
			.post('/taxonomy/keywords')
			.send([{ idLanguage: 'fr', value: '', slug: 'artwork' }])
			.expect(400);

		expect(create).not.toHaveBeenCalled();
	});
});
