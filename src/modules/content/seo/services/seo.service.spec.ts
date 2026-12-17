import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import {
	InternalError,
	ValidationError,
} from '../../../../system/errors/index.js';
import { SeoRepository } from '../repositories/seo.repository.js';
import type { ICreateSeoEntity } from '../schemas/seo-create-entity.schema.js';
import { SeoService } from './seo.service.js';

const mockedSeoEntity: ICreateSeoEntity = {
	idEntity: '018f47a2-7b00-7000-8000-000000000000',
	idLanguage: 'en',
	entityReference: 'artwork-123',
	title: 'Artwork Title',
	description: 'Artwork Description',
	entityType: 'artwork',
};

describe('SeoService.addSeoEntity', () => {
	let service: SeoService;
	const addArtwork = jest.fn<SeoRepository['addArtwork']>();

	beforeEach(async () => {
		addArtwork.mockReset();
		const module = await Test.createTestingModule({
			providers: [
				SeoService,
				{ provide: SeoRepository, useValue: { addArtwork } },
			],
		}).compile();

		service = module.get(SeoService);
	});

	it('creates SEO data for an artwork', async () => {
		addArtwork.mockResolvedValue('created-id');

		await expect(service.addSeoEntity(mockedSeoEntity)).resolves.toBe(true);
		expect(addArtwork).toHaveBeenCalledWith({
			idEntity: mockedSeoEntity.idEntity,
			idLanguage: 'en',
			entityType: 'artwork',
			slug: 'artwork-title',
			title: 'Artwork Title',
			description: 'Artwork Description',
			isCanonical: true,
		});
		expect(addArtwork).toHaveBeenCalledTimes(1);
	});

	it('marks non-English artwork as non-canonical', async () => {
		addArtwork.mockResolvedValue('created-id');

		await expect(
			service.addSeoEntity({ ...mockedSeoEntity, idLanguage: 'fr' }),
		).resolves.toBe(true);
		expect(addArtwork).toHaveBeenCalledWith(
			expect.objectContaining({ idLanguage: 'fr', isCanonical: false }),
		);
	});

	it('rejects invalid payloads without calling the repository', async () => {
		await expect(
			service.addSeoEntity({ ...mockedSeoEntity, idEntity: 'invalid' }),
		).rejects.toBeInstanceOf(ValidationError);
		expect(addArtwork).not.toHaveBeenCalled();
	});

	it('throws when the repository does not create the artwork', async () => {
		addArtwork.mockResolvedValue(null);

		await expect(service.addSeoEntity(mockedSeoEntity)).rejects.toBeInstanceOf(
			InternalError,
		);
	});
});
