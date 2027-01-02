import { z } from 'zod';
import { EntityTypeSchema } from '../../content/taxonomy/entities/schemas/entity.schema.js';
import { I18nSchema } from '../../../common/schemas/i18n.schema.js';

export const SaveImageSchema = z.object({
	idMedia: z.uuidv7(),
	mediaType: z.literal('image'),
	mimeType: z.string(),
	ownerType: EntityTypeSchema,
	reference: z.string(),
	variants: z.array(
		z.object({
			imageSizeCode: z.enum(['sm', 'md', 'lg', 'thumbnail']),
			width: z.int().nonnegative(),
			height: z.int().nonnegative(),
			fileSize: z.int32().nonnegative(),
			storageKey: z.url(),
		}),
	),
	version: z.number().default(1),
	captions: z.array(I18nSchema.omit({ slug: true })).optional(),
});

export type ISaveImage = z.infer<typeof SaveImageSchema>;
