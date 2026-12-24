import {
	CallHandler,
	ExecutionContext,
	INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ZodValidationPipe } from 'nestjs-zod';
import { Server } from 'node:http';
import request from 'supertest';
import { ArtworksController } from './artworks.controller.js';
import { ArtworksService } from '../services/artworks.service.js';
import { MandatoryAuthGuard } from '../../../security/guards/mandatory-auth/mandatory-auth.guard.js';
import { ThrottlerInterceptor } from '../../../security/interceptors/throttler/throttler.interceptor.js';
import { jest } from '@jest/globals';

describe('ArtworksController', () => {
	describe('GET /artworks/:id', () => {
		let app: INestApplication;
		const findOne =
			jest.fn<
				(id: string, language: string | null) => Promise<{ id: string }>
			>();

		beforeAll(async () => {
			const module = await Test.createTestingModule({
				controllers: [ArtworksController],
				providers: [{ provide: ArtworksService, useValue: { findOne } }],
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

		beforeEach(() => {
			findOne.mockReset();
			findOne.mockImplementation((id) => Promise.resolve({ id }));
		});

		afterAll(async () => app.close());

		it('accepts a UUIDv7 and forwards the requested language', async () => {
			const id = '019b92c3-1fbd-7cf8-b071-0e585c9eb9c3';

			await request(app.getHttpServer() as Server)
				.get(`/artworks/${id}?lang=fr`)
				.expect(200)
				.expect({ id });

			expect(findOne).toHaveBeenCalledWith(id, 'fr');
		});

		it('defaults to English when no language is provided', async () => {
			const id = '019b92c3-1fbd-7cf8-b071-0e585c9eb9c3';

			await request(app.getHttpServer() as Server)
				.get(`/artworks/${id}`)
				.expect(200);
			expect(findOne).toHaveBeenCalledWith(id, 'en');
		});

		it.each(['not-a-uuid', '550e8400-e29b-41d4-a716-446655440000'])(
			'rejects invalid or non-v7 IDs: %s',
			async (id) => {
				await request(app.getHttpServer() as Server)
					.get(`/artworks/${id}`)
					.expect(400);
				expect(findOne).not.toHaveBeenCalled();
			},
		);
	});
});
