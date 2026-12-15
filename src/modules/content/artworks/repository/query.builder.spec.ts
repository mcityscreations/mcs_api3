import { SearchParamsSchema } from '../../../../common/schemas/search-params.schema.js';
import { queryBuilder } from './query.builder.js';

describe('queryBuilder', () => {
	const testPayload = {
		category: 'paintings',
		keywords: ['abstract', 'modern'],
		date: '2026',
		lang: 'fr',
	};

	it('builds a parameterized query for the example payload', () => {
		const { query, params } = queryBuilder(
			SearchParamsSchema.parse(testPayload),
		);

		expect(query).toContain('FROM search.v_artwork_full_detail');
		expect(query).toContain('id_artwork AS id');
		expect(query).toContain("category ->> 'slug' = $1");
		expect(query).toContain(
			"release_date >= ($2::date::timestamp AT TIME ZONE 'UTC') AND release_date < (($2::date + INTERVAL '1 year') AT TIME ZONE 'UTC')",
		);
		expect(query).toContain('jsonb_array_elements');
		expect(query).toContain("keyword ->> 'slug' = ANY($3::text[])");
		expect(query).toContain('id_language = $4');
		expect(query).toContain('ORDER BY release_date DESC, id_artwork DESC');
		expect(query).toContain('OFFSET $5');
		expect(query).toContain('LIMIT $6');
		expect(params).toEqual([
			'paintings',
			'2026-01-01',
			['abstract', 'modern'],
			'fr',
			0,
			25,
		]);
		console.log(query, params);
	});

	it('binds filter values and pagination and applies allowed sorting', () => {
		const category = "x' OR 1=1 --";
		const { query, params } = queryBuilder(
			SearchParamsSchema.parse({
				category,
				page: '3',
				limit: '10',
				orderBy: 'title',
				sortDirection: 'asc',
			}),
		);

		expect(query).not.toContain(category);
		expect(query).toContain('ORDER BY title ASC, id_artwork ASC');
		expect(params).toEqual([category, 'en', 20, 10]);
	});

	it('rejects unsafe and unsupported sort columns', () => {
		const payload = SearchParamsSchema.parse({
			orderBy: 'title; DROP TABLE content.artwork',
		});
		expect(() => queryBuilder(payload)).toThrow('Unsupported order by field');
	});

	it('uses inclusive year bounds and a full-day date filter', () => {
		const { query, params } = queryBuilder(
			SearchParamsSchema.parse({
				date: '2024-02-29',
				from: '2023',
				to: '2024',
			}),
		);
		expect(query).toContain(
			"release_date < (($1::date + INTERVAL '1 day') AT TIME ZONE 'UTC')",
		);
		expect(query).toContain(
			"release_date >= ($2::date::timestamp AT TIME ZONE 'UTC')",
		);
		expect(query).toContain(
			"release_date < (($3::date + INTERVAL '1 year') AT TIME ZONE 'UTC')",
		);
		expect(params).toEqual([
			'2024-02-29',
			'2023-01-01',
			'2024-01-01',
			'en',
			0,
			25,
		]);
	});

	it('uses the artwork id column and inclusive full-date upper bound', () => {
		const { query, params } = queryBuilder(
			SearchParamsSchema.parse({
				idArtwork: '00000000-0000-0000-0000-000000000001',
				to: '2024-12-31',
			}),
		);
		expect(query).toContain('id_artwork = $1');
		expect(query).toContain(
			"release_date < (($2::date + INTERVAL '1 day') AT TIME ZONE 'UTC')",
		);
		expect(params[1]).toBe('2024-12-31');
	});

	it('rejects unsupported entities instead of querying artworks', () => {
		const payload = SearchParamsSchema.parse({ entity: 'article' });
		expect(() => queryBuilder(payload)).toThrow('Unsupported entity');
	});
});
