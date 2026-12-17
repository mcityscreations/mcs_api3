import { Injectable } from '@nestjs/common';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import type {
	ICreateSeoArtwork,
	ISeoArtwork,
} from '../schemas/seo-artwork.schema.js';

@Injectable()
export class SeoRepository {
	constructor(private readonly postgreSQLService: PostgreSQLService) {}
	public async addArtwork(
		payload: ICreateSeoArtwork,
	): Promise<ISeoArtwork | null> {
		const query = `INSERT INTO seo_artwork (id_artwork, id_language, slug, relative_path, meta_title, meta_description, is_canonical)
			VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id_public AS id, id_artwork AS "idArtwork", id_language AS "idLanguage", slug, relative_path AS "relativePath", meta_title AS "metaTitle", meta_description AS "metaDescription", is_canonical AS "isCanonical", created_at AS "createdAt", updated_at AS "updatedAt"`;
		const values = [
			payload.idArtwork,
			payload.idLanguage,
			payload.slug,
			payload.relativePath,
			payload.metaTitle,
			payload.metaDescription,
			payload.isCanonical,
		];
		const result = await this.postgreSQLService.execute<ISeoArtwork>(
			query,
			values,
			'standard',
		);
		return result[0] ?? null;
	}
}
