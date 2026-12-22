import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PostgreSQLService } from '../system/database/postgresql/postgresql.service.js';
import { SeoService } from '../modules/content/seo/services/seo.service.js';
import { BackfillSeoArtworkService } from './backfill-seo-slugs.service.js';

interface ArtworkRow {
	idArtwork: number;
	idPublic: string;
	idLanguage: string;
	title: string;
	description: string;
}

describe('BackfillSeoArtworkService.run', () => {
	let service: BackfillSeoArtworkService;
	const execute =
		jest.fn<
			(query: string, params: unknown[], pool: string) => Promise<ArtworkRow[]>
		>();
	const addSeoEntity = jest.fn<SeoService['addSeoEntity']>();

	beforeEach(() => {
		execute.mockReset();
		addSeoEntity.mockReset();
		service = new BackfillSeoArtworkService(
			{ execute } as unknown as PostgreSQLService,
			{ addSeoEntity } as unknown as SeoService,
		);
	});

	it('processes every batch and advances the artwork cursor', async () => {
		execute
			.mockResolvedValueOnce([
				{
					idArtwork: 10,
					idPublic: 'artwork-10',
					idLanguage: 'en',
					title: 'First &amp; artwork',
					description: 'A &lt;description&gt;',
				},
			])
			.mockResolvedValueOnce([
				{
					idArtwork: 20,
					idPublic: 'artwork-20',
					idLanguage: 'en',
					title: 'Second artwork',
					description: 'Second description',
				},
			])
			.mockResolvedValueOnce([]);
		addSeoEntity.mockResolvedValue(true);

		await service.run({ batchSize: 1 });

		expect(execute).toHaveBeenCalledTimes(3);
		expect(execute.mock.calls.map((call) => call[1])).toEqual([
			[0, 'en', 1],
			[10, 'en', 1],
			[20, 'en', 1],
		]);
		expect(execute.mock.calls[0][0]).toContain('WHERE cai18n.id_artwork > $1');
		expect(execute.mock.calls[0][0]).toContain('LIMIT $3');
		expect(addSeoEntity).toHaveBeenNthCalledWith(1, {
			idEntity: 'artwork-10',
			entityType: 'artwork',
			idLanguage: 'en',
			title: 'First & artwork',
			description: 'A <description>',
		});
		expect(addSeoEntity).toHaveBeenNthCalledWith(2, {
			idEntity: 'artwork-20',
			entityType: 'artwork',
			idLanguage: 'en',
			title: 'Second artwork',
			description: 'Second description',
		});
	});

	it('does not write SEO data during a dry run', async () => {
		execute
			.mockResolvedValueOnce([
				{
					idArtwork: 10,
					idPublic: 'artwork-10',
					idLanguage: 'en',
					title: 'Artwork',
					description: 'Description',
				},
			])
			.mockResolvedValueOnce([]);

		await service.run({ dryRun: true });

		expect(execute).toHaveBeenCalledTimes(2);
		expect(execute.mock.calls[0][1]).toEqual([0, 'en', 500]);
		expect(addSeoEntity).not.toHaveBeenCalled();
	});

	it('stops without writing when no rows match', async () => {
		execute.mockResolvedValue([]);

		await service.run();

		expect(execute).toHaveBeenCalledTimes(1);
		expect(addSeoEntity).not.toHaveBeenCalled();
	});

	it('propagates database errors', async () => {
		const error = new Error('Database unavailable');
		execute.mockRejectedValue(error);

		await expect(service.run()).rejects.toBe(error);
		expect(addSeoEntity).not.toHaveBeenCalled();
	});
});
