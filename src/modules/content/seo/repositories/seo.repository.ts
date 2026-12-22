import { Injectable } from '@nestjs/common';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import type { ICreateSeoEntityRepo } from '../schemas/seo-create-entity.schema.js';

@Injectable()
export class SeoRepository {
	constructor(private readonly postgreSQLService: PostgreSQLService) {}
	public async addArtwork(
		payload: ICreateSeoEntityRepo,
	): Promise<string | null> {
		const query = `
		WITH entity_data AS (
			SELECT
				te.id_entity AS "idEntity",
				tei18n.slug AS "slug"
			FROM taxonomy.entity te
			INNER JOIN taxonomy.entity_i18n tei18n ON te.id_entity = tei18n.id_entity
			WHERE te.title=$7 AND tei18n.id_language=$2
		),
		artwork_data AS (
			SELECT
				ca.reference AS "reference",
				ca.id_artwork AS "idArtwork",
				ca.id_category AS "idCategory"
			FROM content.artwork ca
			WHERE ca.id_public=$1
		),
		category_data AS (
			SELECT
				tseoc.id_category AS "idCategory",
				tseoc.slug AS "slug"
			FROM seo.category_metadata tseoc
			INNER JOIN content.artwork ca ON tseoc.id_category = ca.id_category
			WHERE ca.id_public=$1 AND tseoc.id_language=$2
		)
		INSERT INTO seo.artwork_metadata (id_artwork, id_language, slug, relative_path, meta_title, meta_description, is_canonical)
			VALUES ((SELECT "idArtwork" FROM artwork_data), $2, $3::text, CONCAT((SELECT "slug" FROM entity_data), '/', (SELECT "slug" FROM category_data), '/', (SELECT "reference" FROM artwork_data), '-', $3::text), $4, $5, $6)
		RETURNING id_public`;
		const values = [
			payload.idEntity,
			payload.idLanguage,
			payload.slug,
			payload.title,
			payload.description,
			payload.isCanonical,
			payload.entityType,
		];
		const result = await this.postgreSQLService.execute<{ id_public: string }>(
			query,
			values,
			'standard',
		);
		return result[0]?.id_public ?? null;
	}
}
