import { z } from 'zod';

export const ImageMetadataSchema = z.object({
	title: z.string(),
	author: z.string(),
	copyright: z.string(),
});

export type ImageMetadata = z.infer<typeof ImageMetadataSchema>;
