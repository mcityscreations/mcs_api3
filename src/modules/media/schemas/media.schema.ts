import { z } from 'zod';
import { ImageSchema } from './image.schema.js';
import { VideoSchema } from './video.schema.js';

export const MediaSchema = z.discriminatedUnion('type', [
	ImageSchema,
	VideoSchema,
]);

export type IMedia = z.infer<typeof MediaSchema>;
