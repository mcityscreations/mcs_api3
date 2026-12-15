import { z } from 'zod';

export const SearchResultSchema = z.object({
	id: z.uuidv7(),
	reference: z.string(),
	title: z.string(),
	releaseDate: z.string(),
	totalCount: z.number().nullable().optional(),
});
export type ISearchResult = z.infer<typeof SearchResultSchema>;
