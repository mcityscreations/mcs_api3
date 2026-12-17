import { Injectable } from '@nestjs/common';
import {
	ValidationError,
	InternalError,
} from '../../../../system/errors/index.js';
import { SeoRepository } from '../repositories/seo.repository.js';
import {
	type ICreateSeoEntity,
	CreateSeoEntitySchema,
} from '../schemas/seo-create-entity.schema.js';
import { slugGenerator } from '../utils/slug-generator.util.js';
import { descriptionGenerator } from '../utils/description-generator.util.js';

@Injectable()
export class SeoService {
	constructor(private readonly seoRepository: SeoRepository) {}

	public async addSeoEntity(payload: ICreateSeoEntity): Promise<boolean> {
		const parsedPayload = CreateSeoEntitySchema.safeParse(payload);
		if (!parsedPayload.success) {
			throw new ValidationError('[SeoService.addSeoEntity] Invalid payload');
		}
		const entityType = parsedPayload.data.entityType;

		// Generate slug & description for the entity
		const slug = slugGenerator(parsedPayload.data.title ?? '');
		const description = descriptionGenerator(
			parsedPayload.data.description ?? '',
		);

		let result;
		switch (entityType) {
			case 'artwork': {
				const finalPayload = {
					idLanguage: parsedPayload.data.idLanguage,
					idEntity: parsedPayload.data.idEntity,
					slug,
					title: parsedPayload.data.title,
					description: description,
					isCanonical: parsedPayload.data.idLanguage === 'en' ? true : false,
					entityType: parsedPayload.data.entityType,
				};
				result = await this.seoRepository.addArtwork(finalPayload);
				if (!result) {
					throw new InternalError(
						'[SeoService.addSeoEntity] Failed to add SEO artwork',
					);
				}
				break;
			}

			default:
				throw new InternalError(
					`[SeoService.addSeoEntity] Unsupported entity type: ${entityType}`,
				);
		}
		return !!result;
	}
}
