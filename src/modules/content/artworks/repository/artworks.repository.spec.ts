import { Test, TestingModule } from '@nestjs/testing';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ArtworksRepository } from './artworks.repository.js';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import { SearchParamsSchema } from '../../../../common/schemas/search-params.schema.js';

describe('ArtworksRepository', () => {
	let service: ArtworksRepository;
	let dbService: PostgreSQLService;
	const mockDbService = {
		execute:
			jest.fn<
				(query: string, params: unknown[], pool: string) => Promise<unknown[]>
			>(),
		beginTransaction: jest.fn(),
		commit: jest.fn(),
		rollback: jest.fn(),
	};

	beforeEach(async () => {
		mockDbService.execute.mockReset();
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ArtworksRepository,
				{
					provide: PostgreSQLService,
					useValue: mockDbService,
				},
			],
		}).compile();

		service = module.get<ArtworksRepository>(ArtworksRepository);
		dbService = module.get<PostgreSQLService>(PostgreSQLService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
		expect(dbService).toBeDefined();
	});

	describe('findOne', () => {
		it.each([
			[
				'UUID',
				'019b92c3-1fbd-7cf8-b071-0e585c9eb9c3',
				true,
				'en.id_artwork = $1::uuid',
			],
			['reference', 'ART-123', false, 'en.reference = $1::text'],
		])(
			'uses the correct PostgreSQL parameter type for a %s',
			async (_label, id, isUuid, predicate) => {
				const artwork = { id: '019b92c3-1fbd-7cf8-b071-0e585c9eb9c3' };
				mockDbService.execute.mockResolvedValueOnce([artwork]);

				await expect(service.findOne(id, 'fr', isUuid)).resolves.toEqual(
					artwork,
				);
				expect(mockDbService.execute).toHaveBeenCalledWith(
					expect.stringContaining(predicate),
					[id, 'fr', 'en'],
					'standard',
				);
			},
		);

		it('returns null when no artwork is found', async () => {
			mockDbService.execute.mockResolvedValueOnce([]);

			await expect(
				service.findOne('019b92c3-1fbd-7cf8-b071-0e585c9eb9c3', 'en', true),
			).resolves.toBeNull();
		});
	});

	describe('findAll', () => {
		it('executes the built query with its parameters and returns the rows', async () => {
			const rows = [{ id: 'artwork-id', title: 'Artwork' }];
			mockDbService.execute.mockResolvedValueOnce(rows);
			const payload = SearchParamsSchema.parse({
				category: 'paintings',
				keywords: ['abstract', 'modern'],
				lang: 'fr',
				page: 2,
				limit: 10,
			});

			await expect(service.findAll(payload)).resolves.toEqual(rows);
			expect(mockDbService.execute).toHaveBeenCalledTimes(1);
			expect(mockDbService.execute).toHaveBeenCalledWith(
				expect.stringContaining('FROM search.v_artwork_full_detail'),
				['paintings', ['abstract', 'modern'], 'fr', 10, 10],
				'standard',
			);
		});

		it('propagates database errors', async () => {
			const error = new Error('Database unavailable');
			mockDbService.execute.mockRejectedValueOnce(error);

			await expect(service.findAll(SearchParamsSchema.parse({}))).rejects.toBe(
				error,
			);
		});

		it('does not execute a query for an unsupported sort field', async () => {
			const payload = SearchParamsSchema.parse({ orderBy: 'not-a-column' });

			await expect(service.findAll(payload)).rejects.toThrow(
				'Unsupported order by field',
			);
			expect(mockDbService.execute).not.toHaveBeenCalled();
		});
	});
});
