import {
	CallHandler,
	ExecutionContext,
	INestApplication,
} from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { cleanupOpenApiDoc, ZodValidationPipe } from 'nestjs-zod';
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

		it.each([
			['/artworks', '/artworks?category=test'],
			['/artworks/{id}', '/artworks/019b6bfc-b315-7537-8b9b-e558f3016f9e'],
		])(
			'documents GET %s errors with their original examples',
			(route, path) => {
				const document = cleanupOpenApiDoc(
					SwaggerModule.createDocument(app, new DocumentBuilder().build()),
				);
				const responses = document.paths[route].get!.responses;
				const sharedExample = {
					success: false,
					path,
					method: 'GET',
					timestamp: '2026-12-21T11:19:11.501Z',
					version: 'v3',
				};
				const errors = [
					[
						400,
						'Bad request due to invalid query parameters',
						'BAD_REQUEST',
						'Validation failed',
					],
					[
						404,
						'The requested resource was not found',
						'NOT_FOUND',
						'[ Artwork Service ] No artworks found',
					],
					[429, 'Too many requests', 'TOO_MANY_REQUESTS', 'Too many requests'],
					[
						500,
						'An unexpected server error occurred',
						'INTERNAL_SERVER_ERROR',
						'An unexpected server error occurred',
					],
				] as const;

				for (const [statusCode, description, code, message] of errors) {
					expect(responses[statusCode]).toMatchObject({
						description,
						content: {
							'application/json': {
								example: {
									...sharedExample,
									statusCode,
									code,
									message,
									correlationId:
										statusCode === 404
											? '07086165-19bd-453c-8a45-286243741bbe'
											: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
								},
							},
						},
					});
				}
			},
		);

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
