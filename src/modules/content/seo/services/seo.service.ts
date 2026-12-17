import { Injectable } from '@nestjs/common';
import {
	ValidationError,
	InternalError,
} from '../../../../system/errors/index.js';
import { SeoRepository } from '../repositories/seo.repository.js';
import {
	SeoArtworkSchema,
	type ICreateSeoArtwork,
	type ISeoArtwork,
} from '../schemas/seo-artwork.schema.js';

@Injectable()
export class SeoService {
	constructor(private readonly seoRepository: SeoRepository) {}

	public async addArtworkSEO(
		payload: ICreateSeoArtwork,
	): Promise<ISeoArtwork | null> {
		const parsedPayload = SeoArtworkSchema.safeParse(payload);
		if (!parsedPayload.success) {
			throw new ValidationError('[SeoService.addArtworkSEO] Invalid payload');
		}
		const result = await this.seoRepository.addArtwork(parsedPayload.data);
		if (!result) {
			throw new InternalError(
				'[SeoService.addArtworkSEO] Failed to add SEO artwork',
			);
		}
		return result;
	}
}
