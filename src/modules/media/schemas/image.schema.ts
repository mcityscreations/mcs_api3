import { z } from 'zod';
import { EntityTypeSchema } from '../../content/taxonomy/entities/schemas/entity.schema.js';

export const ImageSchema = z.object({
	id: z.uuidv7(),
	type: z.literal('image'),
	mimeType: z.string(),
	owner: EntityTypeSchema,
	reference: z.string().describe('The reference of the owner entity'),
	caption: z.string().optional(),
	rank: z.number().nonnegative().default(1),
	isCoverImage: z.boolean().default(true),
	variants: z.array(
		z.object({
			imageSize: z.enum(['thumbnail', 'XL', 'M', 'S']),
			width: z.number().nonnegative(),
			height: z.number().nonnegative(),
			fileSize: z.number().nonnegative(),
			storageKey: z.url(),
		}),
	),
	createdAt: z.date(),
	updatedAt: z.date(),
});
