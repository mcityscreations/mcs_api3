import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import { RedisService } from '../../../../system/database/redis/redis.service.js';
import { PublicStaticTranslationsSchema } from '../schemas/static-translations.schemas.js';
import { TranslationsRepository } from './translations.repository.js';

describe('TranslationsRepository', () => {
	let service: TranslationsRepository;
	const redis = {
		setWithTTL: jest.fn<RedisService['setWithTTL']>(),
		get: jest.fn<RedisService['get']>(),
	};

	beforeEach(async () => {
		redis.setWithTTL.mockReset();
		redis.get.mockReset();
		redis.setWithTTL.mockResolvedValue(undefined);
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				TranslationsRepository,
				{ provide: RedisService, useValue: redis },
				{ provide: PostgreSQLService, useValue: {} },
			],
		}).compile();

		service = module.get<TranslationsRepository>(TranslationsRepository);
	});

	it('stores the serialized translations for one hour', async () => {
		const translations = PublicStaticTranslationsSchema.parse({
			nav: {
				home: { en: { value: 'Home' } },
				aboutUs: {},
				contact: {},
				exhibitions: {},
				blog: {},
				termsAndConditions: {},
				privacyPolicy: {},
				legalNotice: {},
				store: {},
				artworks: {},
			},
			button: {},
			label: {},
		});

		await service.saveStaticTranslations(translations);

		expect(redis.setWithTTL).toHaveBeenCalledWith(
			'translations:static',
			JSON.stringify(translations),
			3600,
		);
	});

	it('reads cached translations without dropping extra entry or SEO fields', async () => {
		const cached = {
			nav: {
				home: {
					fr: {
						value: 'Accueil',
						extra: 'entry detail',
						seo: [{ metaTitle: 'Accueil', extra: 'SEO detail' }],
					},
				},
			},
			button: {},
			label: {},
		};
		redis.get.mockResolvedValue(JSON.stringify(cached));

		await expect(service.getCachedStaticTranslations()).resolves.toEqual(
			cached,
		);
		expect(redis.get).toHaveBeenCalledWith('translations:static');
	});

	it('returns null on a cache miss', async () => {
		redis.get.mockResolvedValue(null);

		await expect(service.getCachedStaticTranslations()).resolves.toBeNull();
	});

	it.each([
		['invalid JSON', '{'],
		['invalid format', JSON.stringify({ nav: {}, button: {}, label: null })],
	])('reports cached translations with %s', async (_description, cached) => {
		redis.get.mockResolvedValue(cached);

		await expect(service.getCachedStaticTranslations()).rejects.toThrow(
			'Cached static translations',
		);
	});
});
