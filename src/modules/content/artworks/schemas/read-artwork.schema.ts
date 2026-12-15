import { z } from 'zod';
import { MediaSchema } from '../../../../common/schemas/media.schema.js';

const ItemDetailsSchema = z.object({
	id: z.uuidv7(),
	title: z.string(),
	slug: z.string().nullable().optional(),
	relativePath: z.string().nullable().optional(),
});

export const ReadArtworkSchema = z.object({
	id: z.uuidv7(),
	reference: z.string(),
	artist: z.object({
		id: z.uuidv7(),
		name: z.string(),
	}),
	category: ItemDetailsSchema,
	techniques: z.array(ItemDetailsSchema),
	subject: ItemDetailsSchema,
	title: z.string(),
	description: z.string().optional(),
	dimensions: z.object({
		height: z.number().nonnegative(),
		width: z.number().nonnegative(),
		depth: z.number().nonnegative().nullable().optional(),
	}),
	keywords: z.array(ItemDetailsSchema),
	colours: z.array(z.string()).nullable().optional(),
	medias: z.array(MediaSchema).nullable().optional(),
	isForSale: z.boolean(),
	createdAt: z.date(),
	updatedAt: z.date(),
});

export type IArtwork = z.infer<typeof ReadArtworkSchema>;
