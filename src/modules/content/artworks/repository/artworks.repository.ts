import { Injectable } from '@nestjs/common';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';
import type { PoolClient } from 'pg';
import { ICreateArtwork } from '../schemas/create-artwork.schema.js';
import { ICreateArtworkI18n } from '../schemas/create-i18n.schema.js';
import type { IArtwork } from '../schemas/read-artwork.schema.js';
import type { ISearchParams } from '../../../../common/schemas/search-params.schema.js';
import type { ISearchResult } from '../../../../common/schemas/search-result.schema.js';
import { queryBuilder } from './query.builder.js';

@Injectable()
export class ArtworksRepository {
	constructor(private readonly dbService: PostgreSQLService) {}

	get transactionClientInstance(): Promise<PoolClient | null> {
		const client = this.dbService.beginTransaction('standard');
		return client;
	}

	public async addArtwork(artwork: ICreateArtwork): Promise<{
		idArtwork: number;
		reference: string;
		idPublic: string;
	} | null> {
		const sqlRequest = `
        WITH new_artwork AS (
			INSERT INTO content.artwork (id_artist, release_date, id_category, id_subject, is_for_sale, id_status)
			VALUES (
				(SELECT id_artist FROM content.artist WHERE id_public = $1::uuid),
				$2,
				(SELECT id_category FROM taxonomy.category WHERE id_public = $3::uuid),
				(SELECT id_subject FROM taxonomy.subject WHERE id_public = $4::uuid),
				$5,
				$6
			)
			RETURNING id_artwork AS "idArtwork", reference, id_public AS "idPublic"
		),
		ins_dimensions AS (
			INSERT INTO content.artwork_dimensions (id_artwork, height, width, depth)
			SELECT "idArtwork", $7, $8, $9 FROM new_artwork
		),
		ins_techniques AS (
			INSERT INTO content.artwork_techniques (id_artwork, id_technique)
			SELECT new_artwork."idArtwork", tt.id_technique
			FROM new_artwork
			CROSS JOIN unnest($10::uuid[]) AS techniques(id_public)
			INNER JOIN taxonomy.technique tt ON tt.id_public = techniques.id_public::uuid
		),
		ins_keywords AS (
			INSERT INTO content.artwork_keywords (id_artwork, id_keyword)
			SELECT new_artwork."idArtwork", tk.id_keyword
			FROM new_artwork
			CROSS JOIN unnest($11::uuid[]) AS keywords(id_public)
			INNER JOIN taxonomy.keyword tk ON tk.id_public = keywords.id_public::uuid
		)
		SELECT "idArtwork", reference, "idPublic" FROM new_artwork
        `;

		const result = await this.dbService.execute<{
			idArtwork: number;
			reference: string;
			idPublic: string;
		}>(sqlRequest, [
			artwork.idArtist,
			artwork.releaseDate,
			artwork.idCategory,
			artwork.idSubject,
			(artwork?.price?.withoutFrame ?? 0) > 0,
			2, // draft status
			artwork.dimensions.height,
			artwork.dimensions.width,
			artwork.dimensions.depth,
			artwork.idTechnique,
			artwork.keywords,
		]);
		return result[0] ?? null;
	}

	public async addArtworkI18n(
		i18nPayload: ICreateArtworkI18n[],
	): Promise<boolean> {
		const sqlRequest = `
		INSERT INTO content.artwork_i18n (id_artwork, id_language, title, description, slug)
		SELECT 
			items."idArtwork",
			items."idLanguage",
			items.title,
			items.description,
			items.slug
		FROM jsonb_to_recordset($1::jsonb) AS items(
			"idArtwork" INT,
			"idLanguage" VARCHAR(255),
			title VARCHAR(255),
			description TEXT,
			slug VARCHAR(255)
		);`;

		await this.dbService.execute(sqlRequest, [JSON.stringify(i18nPayload)]);

		return true;
	}

	public async findOne(
		reference: string, // Reference or UUID depending on isUuid flag
		idLanguage: string | null,
		isUuid: boolean,
	): Promise<IArtwork | null> {
		const predicate = isUuid
			? 'en.id_artwork = $1::uuid'
			: 'en.reference = $1::text';
		const sqlRequest = `
		SELECT
			COALESCE(lang.id_artwork, en.id_artwork) AS id,
			COALESCE(lang.reference, en.reference) AS reference,
			COALESCE(lang.artist, en.artist) AS artist,
			COALESCE(lang.category, en.category) AS category,
			COALESCE(lang.techniques, en.techniques) AS techniques,
			COALESCE(lang.subject, en.subject) AS subject,
			COALESCE(lang.title, en.title) AS title,
			COALESCE(lang.description, en.description) AS description,
			COALESCE(lang.release_date, en.release_date) AS "releaseDate",
			COALESCE(lang.dimensions, en.dimensions) AS dimensions,
			COALESCE(lang.keywords, en.keywords) AS keywords,
			COALESCE(lang.colors, en.colors) AS colors,
			COALESCE(lang."isForSale", en."isForSale") AS "isForSale"
		FROM search.v_artwork_full_detail en
		LEFT JOIN search.v_artwork_full_detail lang
			ON lang.reference = en.reference
			AND lang.id_language = $2
		WHERE ${predicate}
			AND en.id_language = $3;
		`;

		const result = await this.dbService.execute<IArtwork>(
			sqlRequest,
			[reference, idLanguage, 'en'],
			'standard',
		);

		return result[0] ?? null;
	}

	public async findAll(payload: ISearchParams): Promise<ISearchResult[]> {
		const { query: sqlRequest, params } = queryBuilder(payload);
		return this.dbService.execute<ISearchResult>(
			sqlRequest,
			params,
			'standard',
		);
	}
}
