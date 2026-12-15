import { InternalError } from '../../../../system/errors/index.js';
import type { ISearchParams } from '../../../../common/schemas/search-params.schema.js';
import { calculateSearchOffset } from '../../../../common/utils/calculateSearchOffset.utils.js';
import { ALLOWED_ORDER_BY_FIELDS } from '../helpers/artwork.helpers.js';

type SortDirection = 'ASC' | 'DESC';
export type FilterKey =
	| 'category'
	| 'techniques'
	| 'subject'
	| 'date'
	| 'keywords'
	| 'idArtwork'
	| 'from'
	| 'to'
	| 'lang';

interface FilterStrategy {
	buildClause: (
		value: string | string[],
		paramIndex: number,
	) => { clause: string; param: unknown };
}

function dateParameter(value: string | string[]): string {
	if (typeof value !== 'string') {
		throw new InternalError('Date filter must be a string.');
	}
	return /^\d{4}$/.test(value) ? `${value}-01-01` : value;
}

export const FILTER_STRATEGIES: Record<FilterKey, FilterStrategy> = {
	category: {
		buildClause: (value, idx) => ({
			clause: `category ->> 'slug' = $${idx}`,
			param: value,
		}),
	},
	techniques: {
		buildClause: (value, idx) => {
			const list = Array.isArray(value) ? value : [value];
			return {
				clause: `EXISTS (
					SELECT 1
					FROM jsonb_array_elements(COALESCE(techniques, '[]'::jsonb)) AS tech
					WHERE tech ->> 'slug' = ANY($${idx}::text[])
				)`,
				param: list,
			};
		},
	},
	subject: {
		buildClause: (value, idx) => ({
			clause: `subject ->> 'slug' = $${idx}`,
			param: value,
		}),
	},
	date: {
		buildClause: (value, idx) => ({
			clause: `(release_date >= ($${idx}::date::timestamp AT TIME ZONE 'UTC') AND release_date < (($${idx}::date + INTERVAL '${
				typeof value === 'string' && /^\d{4}$/.test(value) ? '1 year' : '1 day'
			}') AT TIME ZONE 'UTC'))`,
			param: dateParameter(value),
		}),
	},
	from: {
		buildClause: (value, idx) => ({
			clause: `release_date >= ($${idx}::date::timestamp AT TIME ZONE 'UTC')`,
			param: dateParameter(value),
		}),
	},
	to: {
		buildClause: (value, idx) => ({
			clause: `release_date < (($${idx}::date + INTERVAL '${
				typeof value === 'string' && /^\d{4}$/.test(value) ? '1 year' : '1 day'
			}') AT TIME ZONE 'UTC')`,
			param: dateParameter(value),
		}),
	},
	keywords: {
		buildClause: (value, idx) => {
			const list = Array.isArray(value) ? value : [value];
			return {
				clause: `EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(keywords, '[]'::jsonb)) AS keyword WHERE keyword ->> 'slug' = ANY($${idx}::text[]))`,
				param: list,
			};
		},
	},
	lang: {
		buildClause: (value, idx) => ({
			clause: `id_language = $${idx}`,
			param: value,
		}),
	},
	idArtwork: {
		buildClause: (value, idx) => ({
			clause: `id_artwork = $${idx}`,
			param: value,
		}),
	},
};

export const SORT_DIRECTIONS: Record<SortDirection, 'ASC' | 'DESC'> = {
	ASC: 'ASC',
	DESC: 'DESC',
};

export function queryBuilder(payload: ISearchParams) {
	if (payload.entity && payload.entity !== 'artwork') {
		throw new InternalError(`Unsupported entity: ${payload.entity}`);
	}
	const orderBy = payload.orderBy === 'date' ? 'release_date' : payload.orderBy;
	if (!ALLOWED_ORDER_BY_FIELDS.includes(orderBy)) {
		throw new InternalError(`Unsupported order by field: ${payload.orderBy}`);
	}
	if (payload.sortDirection !== 'ASC' && payload.sortDirection !== 'DESC') {
		throw new InternalError(
			`Unsupported sort direction: ${payload.sortDirection}`,
		);
	}
	const selectBlock = `
		SELECT
		 id_artwork AS id, reference, title, release_date AS "releaseDate",
		 COUNT(*) OVER() AS "totalCount"
		FROM search.v_artwork_full_detail
	`;
	const clauses: string[] = [];
	const params: unknown[] = [];
	const payloadKeys: FilterKey[] = [
		'category',
		'techniques',
		'subject',
		'date',
		'keywords',
		'idArtwork',
		'from',
		'to',
		'lang',
	];
	for (const key of payloadKeys) {
		const value = payload[key];
		if (value === undefined) {
			continue;
		}
		if (
			typeof value !== 'string' &&
			!(Array.isArray(value) && value.every((item) => typeof item === 'string'))
		) {
			throw new InternalError(`Invalid filter value: ${key}`);
		}
		const strategy = FILTER_STRATEGIES[key];
		const { clause, param } = strategy.buildClause(value, clauses.length + 1);
		clauses.push(clause);
		params.push(param);
	}
	const whereBlock = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
	const offset = calculateSearchOffset(payload.page, payload.limit);
	params.push(offset, payload.limit);
	const query = `
		${selectBlock}
		${whereBlock}
		ORDER BY ${orderBy} ${payload.sortDirection}, id_artwork ${payload.sortDirection}
		OFFSET $${params.length - 1}
		LIMIT $${params.length}
	`;
	return { query, params };
}
