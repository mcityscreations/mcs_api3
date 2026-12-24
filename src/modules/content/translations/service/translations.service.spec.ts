import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import z from 'zod';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import { RedisService } from '../../../../system/database/redis/redis.service.js';
import { TranslationsRepository } from '../repository/translations.repository.js';
import type { IPublicStaticTranslations } from '../schemas/static-translations.schemas.js';
import { TranslationsService } from './translations.service.js';

function readTranslationFixture() {
	const csv = readFileSync(
		new URL('./static_translations.csv', import.meta.url),
		'utf8',
	);
	const [header, ...rows] = csv.trimEnd().split(/\r?\n/);
	if (
		header !==
		'"uikey","uidescription","modulename","moduledescription","translations"'
	) {
		throw new Error('Unexpected static translations CSV header');
	}

	return rows.map((row) => {
		const fields = row.match(
			/^"((?:[^"]|"")*)","((?:[^"]|"")*)","((?:[^"]|"")*)","((?:[^"]|"")*)","((?:[^"]|"")*)"$/,
		);
		if (!fields) {
			throw new Error('Invalid static translations CSV row');
		}
		const [, ...values] = fields.map((field) => field.replace(/""/g, '"'));
		return {
			uiKey: values[0],
			uiDescription: values[1],
			moduleName: values[2],
			moduleDescription: values[3],
			translations: z
				.record(z.string(), z.unknown())
				.parse(JSON.parse(values[4])),
		};
	});
}

describe('TranslationsService', () => {
	let service: TranslationsService;
	let repository: {
		getStaticTranslations: jest.Mock<
			() => Promise<ReturnType<typeof readTranslationFixture> | null>
		>;
		saveStaticTranslations: jest.Mock<
			(translations: IPublicStaticTranslations) => Promise<void>
		>;
		getCachedStaticTranslations: jest.Mock<
			() => Promise<IPublicStaticTranslations | null>
		>;
	};

	beforeEach(async () => {
		repository = {
			getStaticTranslations:
				jest.fn<
					() => Promise<ReturnType<typeof readTranslationFixture> | null>
				>(),
			saveStaticTranslations:
				jest.fn<(translations: IPublicStaticTranslations) => Promise<void>>(),
			getCachedStaticTranslations:
				jest.fn<() => Promise<IPublicStaticTranslations | null>>(),
		};
		repository.saveStaticTranslations.mockResolvedValue(undefined);
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				TranslationsService,
				{ provide: TranslationsRepository, useValue: repository },
			],
		}).compile();

		service = module.get<TranslationsService>(TranslationsService);
	});

	describe('loadStaticTranslations', () => {
		it('loads the translations returned by the repository', async () => {
			const staticTranslations = readTranslationFixture();
			expect(staticTranslations.length).toBeGreaterThan(0);
			repository.getStaticTranslations.mockResolvedValue(staticTranslations);

			const result = await service.loadStaticTranslations();
			expect(repository.getStaticTranslations).toHaveBeenCalledTimes(1);
			expect(result?.nav.home).toEqual(
				staticTranslations.find(
					(translation) => translation.uiKey === 'nav.home',
				)?.translations,
			);
			expect(repository.saveStaticTranslations).toHaveBeenCalledTimes(1);
			expect(repository.saveStaticTranslations).toHaveBeenCalledWith(result!);
		});

		it('does not save when translations are not found', async () => {
			repository.getStaticTranslations.mockResolvedValue(null);

			await expect(service.loadStaticTranslations()).resolves.toBeNull();
			expect(repository.saveStaticTranslations).not.toHaveBeenCalled();
		});

		it('propagates repository errors', async () => {
			const error = new Error('Database unavailable');
			repository.getStaticTranslations.mockRejectedValue(error);

			await expect(service.loadStaticTranslations()).rejects.toBe(error);
			expect(repository.saveStaticTranslations).not.toHaveBeenCalled();
		});

		it('propagates Redis write errors', async () => {
			repository.getStaticTranslations.mockResolvedValue(
				readTranslationFixture(),
			);
			const error = new Error('Redis unavailable');
			repository.saveStaticTranslations.mockRejectedValue(error);

			await expect(service.loadStaticTranslations()).rejects.toBe(error);
		});

		describe('getStaticTranslations', () => {
			it('reuses translations cached after the first request', async () => {
				let cached: string | null = null;
				const redis = {
					get: jest
						.fn<RedisService['get']>()
						.mockImplementation(() => Promise.resolve(cached)),
					setWithTTL: jest
						.fn<RedisService['setWithTTL']>()
						.mockImplementation((_key, value) => {
							cached = value;
							return Promise.resolve();
						}),
				};
				const database = {
					execute: jest
						.fn<() => Promise<ReturnType<typeof readTranslationFixture>>>()
						.mockResolvedValue(readTranslationFixture()),
				};
				const module = await Test.createTestingModule({
					providers: [
						TranslationsService,
						TranslationsRepository,
						{ provide: RedisService, useValue: redis },
						{ provide: PostgreSQLService, useValue: database },
					],
				}).compile();
				const serviceWithCache = module.get(TranslationsService);

				expect(
					(await serviceWithCache.getStaticTranslations('fr')).nav.home.value,
				).toBe('Accueil');
				expect(
					(await serviceWithCache.getStaticTranslations('en')).nav.home.value,
				).toBe('Home');
				expect(database.execute).toHaveBeenCalledTimes(1);
				expect(redis.setWithTTL).toHaveBeenCalledTimes(1);
			});

			it('returns full entries for the requested language, falling back to English', async () => {
				repository.getCachedStaticTranslations.mockResolvedValue({
					nav: {
						home: {
							en: { value: 'Home' },
							fr: {
								value: 'Accueil',
								seo: [{ metaTitle: 'Accueil', custom: 'preserved' }],
							},
						},
					},
					button: { submit: { en: { value: 'Submit' } } },
					label: { title: { fr: { value: 'Titre' } } },
				});

				await expect(service.getStaticTranslations('fr')).resolves.toEqual({
					nav: {
						home: {
							value: 'Accueil',
							seo: [{ metaTitle: 'Accueil', custom: 'preserved' }],
						},
					},
					button: { submit: { value: 'Submit' } },
					label: { title: { value: 'Titre' } },
				});
				expect(repository.getStaticTranslations).not.toHaveBeenCalled();
			});

			it('reloads and saves translations on a cache miss', async () => {
				repository.getCachedStaticTranslations.mockResolvedValue(null);
				repository.getStaticTranslations.mockResolvedValue(
					readTranslationFixture(),
				);

				const result = await service.getStaticTranslations('fr');

				expect(result.nav.home.value).toBe('Accueil');
				expect(repository.saveStaticTranslations).toHaveBeenCalledTimes(1);
			});

			it('reports a missing translation when neither language exists', async () => {
				repository.getCachedStaticTranslations.mockResolvedValue({
					nav: { home: { de: { value: 'Startseite' } } },
					button: {},
					label: {},
				});

				await expect(service.getStaticTranslations('fr')).rejects.toThrow(
					'Translation not found for nav.home in fr or en',
				);
			});

			it('reports when there are no translations to reload', async () => {
				repository.getCachedStaticTranslations.mockResolvedValue(null);
				repository.getStaticTranslations.mockResolvedValue(null);

				await expect(service.getStaticTranslations('fr')).rejects.toThrow(
					'Static translations not found',
				);
			});

			it('propagates cache read errors instead of treating them as misses', async () => {
				const error = new Error('Redis unavailable');
				repository.getCachedStaticTranslations.mockRejectedValue(error);

				await expect(service.getStaticTranslations('fr')).rejects.toBe(error);
				expect(repository.getStaticTranslations).not.toHaveBeenCalled();
			});
		});
	});
});
