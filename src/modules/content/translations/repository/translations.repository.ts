import { Injectable } from '@nestjs/common';
import { RedisService } from '../../../../system/database/redis/redis.service.js';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import { InternalError } from '../../../../system/errors/index.js';
import { PublicStaticTranslationsSchema } from '../schemas/static-translations.schemas.js';
import type {
	IPublicStaticTranslations,
	ITranslationDescription,
} from '../schemas/static-translations.schemas.js';

const STATIC_TRANSLATIONS_KEY = 'translations:static';
const STATIC_TRANSLATIONS_TTL_SECONDS = 60 * 60;

@Injectable()
export class TranslationsRepository {
	constructor(
		private readonly redisService: RedisService,
		private readonly postgreSQLService: PostgreSQLService,
	) {}

	async getStaticTranslations(): Promise<ITranslationDescription[] | null> {
		// Call static_translations view in PostgreSQL to get all translations
		const result =
			await this.postgreSQLService.execute<ITranslationDescription>(
				'SELECT * FROM taxonomy.static_translations',
				[],
				'standard',
			);
		return result ?? null;
	}

	async saveStaticTranslations(
		translations: IPublicStaticTranslations,
	): Promise<void> {
		await this.redisService.setWithTTL(
			STATIC_TRANSLATIONS_KEY,
			JSON.stringify(translations),
			STATIC_TRANSLATIONS_TTL_SECONDS,
		);
	}

	async getCachedStaticTranslations(): Promise<IPublicStaticTranslations | null> {
		const cached = await this.redisService.get(STATIC_TRANSLATIONS_KEY);
		if (cached === null) {
			return null;
		}

		let parsed: unknown;
		try {
			parsed = JSON.parse(cached);
		} catch (error) {
			if (error instanceof SyntaxError) {
				throw new InternalError(
					'Cached static translations contain invalid JSON',
				);
			}
			throw error;
		}
		const result = PublicStaticTranslationsSchema.safeParse(parsed);
		if (!result.success) {
			throw new InternalError(
				'Cached static translations have an invalid format',
			);
		}
		return result.data;
	}
}
