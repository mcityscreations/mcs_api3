import { Injectable, OnModuleInit } from '@nestjs/common';
import {
	InternalError,
	NotFoundError,
} from '../../../../system/errors/index.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
import { TranslationsRepository } from '../repository/translations.repository.js';
import { PublicStaticTranslationsSchema } from '../schemas/static-translations.schemas.js';
import type {
	ILocalizedStaticTranslations,
	IPublicStaticTranslations,
	ITranslationEntry,
} from '../schemas/static-translations.schemas.js';

@Injectable()
export class TranslationsService implements OnModuleInit {
	constructor(
		private readonly translationsRepository: TranslationsRepository,
		private readonly logger: WinstonLoggerService,
	) {}

	onModuleInit() {
		// Loading translations from database and storing them in memory for quick access
		this.loadStaticTranslations().catch((error) => {
			// Log the error but do not prevent the application from starting
			this.logger.error(
				'[ Translations Service ] Failed to load static translations:',
				JSON.stringify(error),
			);
		});
	}

	// Loads all static translations from the database and stores them in memory
	public async loadStaticTranslations(): Promise<IPublicStaticTranslations | null> {
		const translations: IPublicStaticTranslations = {
			nav: {},
			button: {},
			label: {},
		};
		const staticTranslations =
			await this.translationsRepository.getStaticTranslations();
		if (!staticTranslations) {
			return null;
		}
		for (const translation of staticTranslations) {
			const translationKeys = translation.uiKey.split('.');
			const category = translationKeys[0];
			const key = translationKeys[1];

			if (!category || !key || !Object.hasOwn(translations, category)) {
				throw new InternalError(
					`Invalid translation key: ${translation.uiKey}`,
				);
			}
			switch (category) {
				case 'nav':
					Object.assign(translations.nav, { [key]: translation.translations });
					break;
				case 'button':
					Object.assign(translations.button, {
						[key]: translation.translations,
					});
					break;
				case 'label':
					Object.assign(translations.label, {
						[key]: translation.translations,
					});
					break;
			}
		}
		const result = PublicStaticTranslationsSchema.safeParse(translations);
		if (!result.success) {
			throw new InternalError('Static translations have an invalid format');
		}
		await this.translationsRepository.saveStaticTranslations(result.data);
		return result.data;
	}

	// Serves all static translations for a given language (used by the frontend to load all translations at once)
	async getStaticTranslations(
		language: string,
	): Promise<ILocalizedStaticTranslations> {
		const translations =
			(await this.translationsRepository.getCachedStaticTranslations()) ??
			(await this.loadStaticTranslations());
		if (!translations) {
			throw new NotFoundError('Static translations not found');
		}

		const selectLanguage = (
			category: string,
			entries: Record<string, Record<string, ITranslationEntry>>,
		): Record<string, ITranslationEntry> =>
			Object.fromEntries(
				Object.entries(entries).map(([key, languages]) => {
					const entry =
						(Object.hasOwn(languages, language) && languages[language]) ||
						(Object.hasOwn(languages, 'en') && languages.en);
					if (!entry) {
						throw new NotFoundError(
							`Translation not found for ${category}.${key} in ${language} or en`,
						);
					}
					return [key, entry];
				}),
			);

		return {
			nav: selectLanguage('nav', translations.nav),
			button: selectLanguage('button', translations.button),
			label: selectLanguage('label', translations.label),
		};
	}
}
