import { z } from 'zod';

export const MetadataSchema = z
	.object({
		nbResults: z.number(),
		nbPages: z.number(),
		currentPage: z.number(),
		limit: z.number(),
		previousPage: z.string().nullable(),
		nextPage: z.string().nullable(),
	})
	.nullable()
	.optional();
export type IMetadata = z.infer<typeof MetadataSchema>;
