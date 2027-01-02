import { z } from 'zod';
import { EntityTypeSchema } from '../../content/taxonomy/entities/schemas/entity.schema.js';
import { VideoResolutionSchema } from './video-resolution.schema.js';

export const VideoSchema = z.object({
	id: z.uuidv7(),
	type: z.literal('video'),
	mimeType: z.string(),
	owner: EntityTypeSchema,
	reference: z.string().describe('The reference of the owner entity'),
	caption: z.string().optional(),
	variants: z.array(
		z.object({
			resolution: VideoResolutionSchema,
			bitrate: z.number().nonnegative(),
			codec: z.string(),
			fileSize: z.number().nonnegative(),
			storageKey: z.url(),
		}),
	),
	createdAt: z.date(),
	updatedAt: z.date(),
});
