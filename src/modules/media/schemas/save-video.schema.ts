import { z } from 'zod';
import { EntityTypeSchema } from '../../content/taxonomy/entities/schemas/entity.schema.js';
import { VideoResolutionSchema } from './video-resolution.schema.js';
import { I18nSchema } from '../../../common/schemas/i18n.schema.js';

export const SaveVideoSchema = z.object({
	idMedia: z.uuidv7(),
	mediaType: z.literal('video'),
	mimeType: z.string(),
	ownerType: EntityTypeSchema,
	reference: z.string(),
	resolution: VideoResolutionSchema,
	bitrate: z.number().nonnegative(),
	codec: z.string(),
	fileSize: z.number().nonnegative(),
	storageKey: z.url().optional(),
	captions: z.array(I18nSchema.omit({ slug: true })).optional(),
});
