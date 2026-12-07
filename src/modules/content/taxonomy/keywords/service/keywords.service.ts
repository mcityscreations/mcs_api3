import { Injectable } from '@nestjs/common';
import {
	ValidationError,
	NotFoundError,
} from '../../../../../system/errors/index.js';
import { isUuidV7 } from '../../../../../common/validators/isuuidv7.validator.js';
import { KeywordsRepository } from '../repository/keywords.repository.js';
import type {
	IReadAdminKeywordDto,
	IReadPublicKeywordDto,
	ICreateKeyword,
} from '../schemas/keywords.schemas.js';
import { CreateKeywordSchema } from '../schemas/keywords.schemas.js';

import { LanguageParamSchema } from '../../languages/schemas/languages.schemas.js';

@Injectable()
export class KeywordsService {
	constructor(private readonly keywordsRepository: KeywordsRepository) {}

	public async findOne(id: string): Promise<IReadAdminKeywordDto | null> {
		if (!id || !isUuidV7(id)) {
			throw new ValidationError(
				'[ Keywords Service ] Keyword ID must be provided',
			);
		}
		const keyword = await this.keywordsRepository.findOne(id);
		if (!keyword) {
			throw new NotFoundError('[ Keywords Service ] Keyword not found');
		}
		return keyword;
	}

	public async findOnei18n(
		keywordId: string,
		languageId: string,
	): Promise<IReadPublicKeywordDto | null> {
		if (!keywordId || !isUuidV7(keywordId)) {
			throw new ValidationError(
				'[ Keywords Service ] Keyword ID must be provided',
			);
		}
		const parsedLanguageId = LanguageParamSchema.safeParse(languageId);
		if (!parsedLanguageId.success) {
			throw new ValidationError(
				'[ Keywords Service ] Invalid language ID format',
			);
		}
		const keyword = await this.keywordsRepository.findOnei18n(
			keywordId,
			languageId,
		);
		if (!keyword) {
			throw new NotFoundError('[ Keywords Service ] Keyword not found');
		}
		return keyword;
	}

	public async findAll(): Promise<IReadAdminKeywordDto[] | null> {
		const keywords = await this.keywordsRepository.findAll();
		if (!keywords || keywords.length === 0) {
			throw new NotFoundError('[ Keywords Service ] No keywords found');
		}
		return keywords;
	}

	public async findAlli18n(
		languageId: string,
	): Promise<IReadPublicKeywordDto[] | null> {
		const parsedLanguageId = LanguageParamSchema.safeParse(languageId);
		if (!parsedLanguageId.success) {
			throw new ValidationError(
				'[ Keywords Service ] Invalid language ID format',
			);
		}
		const keywords = await this.keywordsRepository.findAlli18n(
			parsedLanguageId.data,
		);
		if (!keywords || keywords.length === 0) {
			throw new NotFoundError('[ Keywords Service ] No keywords found');
		}
		return keywords;
	}

	public async create(data: ICreateKeyword): Promise<IReadPublicKeywordDto> {
		const parsedData = CreateKeywordSchema.safeParse(data);
		if (!parsedData.success) {
			throw new ValidationError(
				'[ Keywords Service ] Invalid keyword data format',
			);
		}
		const keyword = await this.keywordsRepository.create(parsedData.data);
		console.log('Created keyword ID:', keyword);
		if (!keyword) {
			throw new NotFoundError('[ Keywords Service ] Failed to create keyword');
		}
		const keywordData = await this.findOnei18n(keyword, 'fr');
		if (!keywordData) {
			throw new NotFoundError(
				'[ Keywords Service ] Failed to retrieve created keyword',
			);
		}
		return keywordData;
	}
}
