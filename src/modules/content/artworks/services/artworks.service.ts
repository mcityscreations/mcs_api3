import { Injectable } from '@nestjs/common';
import { decodeHTML } from 'entities';
import { SeoService } from '../../seo/services/seo.service.js';
import type { ICreateArtworkI18n } from '../schemas/create-i18n.schema.js';
import { slugGenerator } from '../../seo/utils/slug-generator.util.js';
import { isUuidV7 } from '../../../../common/validators/isuuidv7.validator.js';
import {
	ValidationError,
	NotFoundError,
	BadRequestError,
} from '../../../../system/errors/index.js';
import { TransactionManager } from '../../../../system/database/postgresql/transactions/transaction-manager.service.js';
import { UrlsService } from '../../../../system/urls/urls.service.js';
import { CategoriesService } from '../../taxonomy/categories/categories.service.js';
import { TechniquesService } from '../../taxonomy/techniques/techniques.service.js';
import { SubjectService } from '../../taxonomy/subject/service/subject.service.js';
import {
	CreateArtworkSchema,
	type ICreateArtwork,
} from '../schemas/create-artwork.schema.js';
import { ArtworksRepository } from '../repository/artworks.repository.js';
import { KeywordsService } from '../../taxonomy/keywords/service/keywords.service.js';
import { LanguagesService } from '../../taxonomy/languages/languages.service.js';
import { UsersService } from '../../../identity/users/users.service.js';
import { ArtistService } from '../../artist/service/artist.service.js';
import {
	SearchParamsSchema,
	type ISearchParams,
} from '../../../../common/schemas/search-params.schema.js';
import { calculateNbPages } from '../../../../common/utils/calculateNbPages.utils.js';

@Injectable()
export class ArtworksService {
	constructor(
		private readonly transactionManager: TransactionManager,
		private readonly categoriesService: CategoriesService,
		private readonly techniquesService: TechniquesService,
		private readonly subjectService: SubjectService,
		private readonly artworksRepository: ArtworksRepository,
		private readonly keywordsService: KeywordsService,
		private readonly languagesService: LanguagesService,
		private readonly userService: UsersService,
		private readonly artistService: ArtistService,
		private readonly urlsService: UrlsService,
		private readonly seoService: SeoService,
	) {}

	public async addArtwork(
		username: string,
		artworkPayload: ICreateArtwork,
	): Promise<{
		idArtwork: number;
		reference: string;
		idPublic: string;
	} | null> {
		// Get person ID from the username
		const personID = await this.userService.getPersonIDByUsername(username);
		if (!personID)
			throw new NotFoundError('[ Artwork Service ] Artist not found');
		// Get artist ID from person ID
		const artist = await this.artistService.findOneByPersonId(personID);
		if (!artist)
			throw new NotFoundError('[ Artwork Service ] Artist not found');
		artworkPayload.idArtist = artist.id;
		// Parse the payload and validate it against the ICreateArtwork schema
		const parsedArtwork = CreateArtworkSchema.safeParse(artworkPayload);
		if (!parsedArtwork.success) {
			throw new ValidationError('[ Artwork Service ] Invalid artwork payload');
		}
		// Validate category ID
		const categoryData = await this.categoriesService.findOne(
			artworkPayload.idCategory,
		);
		if (!categoryData)
			throw new ValidationError('[ Artwork Service ] Invalid category ID');
		// Validate technique IDs
		const techniqueData: string[] = [];
		for (const currentTechnique of artworkPayload.idTechnique) {
			const technique = await this.techniquesService.findOne(currentTechnique);
			if (!technique)
				throw new ValidationError('[ Artwork Service ] Invalid technique ID');
			techniqueData.push(technique.id);
		}
		// Validate subject ID
		const subjectData = await this.subjectService.findOne(
			artworkPayload.idSubject,
		);
		if (!subjectData)
			throw new ValidationError('[ Artwork Service ] Invalid subject ID');
		// Validate keywords
		if (!artworkPayload.keywords)
			throw new ValidationError('[ Artwork Service ] Invalid keywords');
		const keywords: string[] = [];
		for (const keywordId of artworkPayload.keywords) {
			const keywordData = await this.keywordsService.findOne(keywordId);
			if (!keywordData)
				throw new NotFoundError('[ Artwork Service ] Invalid keyword ID');
			keywords.push(keywordData.id);
		}
		// Start transaction
		return this.transactionManager.run(async () => {
			// Add main artwork data and get the generated reference
			const artworkReference =
				await this.artworksRepository.addArtwork(artworkPayload);
			if (!artworkReference)
				throw new ValidationError(
					'[ Artwork Service ] Failed to add artwork data',
				);
			// Handle i18n titles and descriptions //
			const i18nPayload: {
				idArtwork: number;
				idLanguage: string;
				title: string;
				description?: string;
				slug: string;
			}[] = [];

			// Generate slugs for each title in the artwork payload
			for (const artworkTitle of artworkPayload.title) {
				// Check language existence
				const languageData = await this.languagesService.findOne(
					artworkTitle.idLanguage,
				);
				if (!languageData)
					throw new NotFoundError(
						'[ Artwork Service ] Invalid language ID for title',
					);
				const slugI18n = slugGenerator(artworkTitle.value);
				i18nPayload.push({
					idArtwork: artworkReference.idArtwork,
					idLanguage: artworkTitle.idLanguage,
					title: artworkTitle.value,
					slug: slugI18n,
				});
			}
			// Add descriptions to the i18nPayload
			for (const artworkDescription of artworkPayload.description) {
				const existingEntry = i18nPayload.find(
					(entry) => entry.idLanguage === artworkDescription.idLanguage,
				);
				if (existingEntry) {
					existingEntry.description = artworkDescription.value;
				}
			}
			await this.artworksRepository.addArtworkI18n(
				i18nPayload as ICreateArtworkI18n[],
			);
			// Add SEO entity for the artwork
			for (const i18nEntry of i18nPayload) {
				await this.seoService.addSeoEntity({
					idEntity: artworkReference.idPublic,
					entityType: 'artwork',
					entityReference: artworkReference.reference,
					idLanguage: i18nEntry.idLanguage,
					title: i18nEntry.title,
					description: i18nEntry.description,
				});
			}
			return artworkReference;
		});
	}

	public async findOne(artworkId: string, languageId: string | null) {
		if (!artworkId)
			throw new BadRequestError('[ Artwork Service ] Invalid artwork ID');
		const parsedLanguageId = languageId ?? 'en';
		const result = isUuidV7(artworkId)
			? await this.artworksRepository.findOne(artworkId, parsedLanguageId, true)
			: await this.artworksRepository.findOne(
					artworkId,
					parsedLanguageId,
					false,
				);
		if (!result)
			throw new NotFoundError('[ Artwork Service ] Artwork not found');
		result.title = decodeHTML(result.title);
		result.description = result.description
			? decodeHTML(result.description)
			: 'N/A';
		return result;
	}

	public async findAll(searchParams: ISearchParams) {
		const parsedParams = SearchParamsSchema.safeParse(searchParams);
		if (!parsedParams.success)
			throw new ValidationError(
				'[ Artwork Service ] Invalid search parameters',
			);
		const results = await this.artworksRepository.findAll(parsedParams.data);
		if (!results || results.length === 0) {
			throw new NotFoundError('[ Artwork Service ] No artworks found');
		}
		const totalItems = Number.parseInt(String(results[0].totalCount), 10);
		const totalPages = calculateNbPages(totalItems, parsedParams.data.limit);
		const previousPage = generatePageUrl(parsedParams.data, false, totalPages);
		const nextPage = generatePageUrl(parsedParams.data, true, totalPages);
		const finalResults = results.map((result) => ({
			id: result.id,
			reference: result.reference,
			title: result.title,
			releaseDate: result.releaseDate,
		}));

		return {
			results: finalResults,
			metaData: {
				nbResults: totalItems,
				nbPages: totalPages,
				currentPage: parsedParams.data.page,
				limit: parsedParams.data.limit,
				previousPage:
					parsedParams.data.page > 1
						? this.urlsService.getAPIUrl() + '/artworks?' + previousPage
						: null,
				nextPage:
					parsedParams.data.page < totalPages
						? this.urlsService.getAPIUrl() + '/artworks?' + nextPage
						: null,
			},
		};
	}
}

function generatePageUrl(
	searchParams: ISearchParams,
	isNextPage: boolean,
	totalPages: number,
): string {
	const searchParamsArray = Object.entries(searchParams);
	const queryString = searchParamsArray
		.map(([key, value]) => {
			if (key == 'page' && isNextPage) {
				const currentPage = Number.parseInt(String(value), 10);
				const newPage = currentPage < totalPages ? currentPage + 1 : null;
				return `${key}=${newPage}`;
			} else if (key == 'page' && !isNextPage) {
				const currentPage = Number.parseInt(String(value), 10);
				const newPage = currentPage > 1 ? currentPage - 1 : null;
				return `${key}=${newPage}`;
			} else {
				return `${key}=${String(value)}`;
			}
		})
		.join('&');
	return queryString;
}
