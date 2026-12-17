import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import { SeoRepository } from './seo.repository.js';
import type { ICreateSeoEntityRepo } from '../schemas/seo-create-entity.schema.js';

const mockedSeoEntityRepo: ICreateSeoEntityRepo = {
	idEntity: '01a2230d-225f-7e9f-af91-e33ba6b867aa',
	idLanguage: 'en',
	entityReference: 'A1282',
	title: 'Cucuron',
	description:
		'A subtle pencil drawing depicting a view of Cucuron backlit against the light. A deep sense of poetry emanates from the pine trees rising towards the sky, seeming to dance.', // length is 176
	slug: 'artwork-title',
	isCanonical: true,
	entityType: 'artwork',
};

describe('SeoRepository', () => {
	let service: SeoRepository;
	const execute =
		jest.fn<
			(
				query: string,
				params: unknown[],
				pool: string,
			) => Promise<{ id_public: string }[]>
		>();

	beforeEach(async () => {
		execute.mockReset();
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				SeoRepository,
				{ provide: PostgreSQLService, useValue: { execute } },
			],
		}).compile();

		service = module.get<SeoRepository>(SeoRepository);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('addArtwork', () => {
		it('executes the insert with the artwork data and returns the first result', async () => {
			execute.mockResolvedValue([{ id_public: 'created-id' }]);

			await expect(service.addArtwork(mockedSeoEntityRepo)).resolves.toBe(
				'created-id',
			);
			expect(execute).toHaveBeenCalledTimes(1);
			expect(execute).toHaveBeenCalledWith(
				expect.stringContaining('INSERT INTO seo.artwork_metadata'),
				[
					mockedSeoEntityRepo.idEntity,
					mockedSeoEntityRepo.idLanguage,
					mockedSeoEntityRepo.slug,
					mockedSeoEntityRepo.title,
					mockedSeoEntityRepo.description,
					mockedSeoEntityRepo.isCanonical,
					mockedSeoEntityRepo.entityType,
				],
				'standard',
			);
		});

		it('returns null when the insert returns no rows', async () => {
			execute.mockResolvedValue([]);

			await expect(service.addArtwork(mockedSeoEntityRepo)).resolves.toBeNull();
		});

		it('propagates database errors', async () => {
			const error = new Error('Database unavailable');
			execute.mockRejectedValue(error);

			await expect(service.addArtwork(mockedSeoEntityRepo)).rejects.toBe(error);
		});
	});
});
