import { z } from 'zod';
import { normalizeToStringArray } from '../utils/stringToArray.utils.js';

const ENTITY_VALUES = ['artwork', 'article', 'exhibition', 'product'] as const;

const optionalStringArray = z
	.union([z.string(), z.array(z.string())])
	.transform(normalizeToStringArray)
	.optional();

const searchDate = z
	.string()
	.refine(
		(value) =>
			!value.startsWith('0000') &&
			(/^\d{4}$/.test(value) || z.iso.date().safeParse(value).success),
		{
			message: 'Date must be in YYYY or YYYY-MM-DD format.',
		},
	);

export const SearchParamsSchema = z
	.strictObject({
		entity: z
			.enum(ENTITY_VALUES)
			.optional()
			.describe('Slug of the requested entity.'),
		category: z.string().optional().describe('Slug of the requested category.'),
		subject: z.string().optional().describe('Slug of the requested subject.'),
		techniques: optionalStringArray.describe(
			'Slugs of the requested techniques separated by commas.',
		),
		keywords: optionalStringArray.describe(
			'Slugs of the requested keywords separated by commas.',
		),
		idArtwork: z.string().optional().describe('ID of the artwork.'),
		date: searchDate
			.optional()
			.describe(
				'Date in YYYY or YYYY-MM-DD format; a year matches all its days.',
			),
		from: searchDate
			.optional()
			.describe('Inclusive start date in YYYY or YYYY-MM-DD format.'),
		to: searchDate
			.optional()
			.describe('Inclusive end date in YYYY or YYYY-MM-DD format.'),
		orderBy: z.string().default('date').describe('Field to order by.'),
		sortDirection: z
			.enum(['asc', 'desc', 'ASC', 'DESC'])
			.transform((val) => val.toUpperCase())
			.default('DESC')
			.describe('Order by ascending or descending.'),
		page: z.coerce
			.number()
			.int()
			.min(1)
			.default(1)
			.describe('Page number for pagination.'),
		limit: z.coerce
			.number()
			.int()
			.min(1)
			.max(100)
			.default(25)
			.describe('Limit for pagination.'),
		lang: z
			.enum(['en', 'fr'])
			.nullable()
			.optional()
			.describe('Language for the search query.'),
	})
	.superRefine((data, ctx) => {
		if (
			data.from &&
			data.to &&
			searchDate.safeParse(data.from).success &&
			searchDate.safeParse(data.to).success
		) {
			const fromDate =
				data.from.length === 4 ? `${data.from}-01-01` : data.from;
			const toDate = data.to.length === 4 ? `${data.to}-01-01` : data.to;
			if (fromDate >= toDate) {
				ctx.addIssue({
					code: 'custom',
					message: 'Start date must be before end date.',
					path: ['to'],
				});
			}
		}
	});
export type ISearchParams = z.infer<typeof SearchParamsSchema>;
