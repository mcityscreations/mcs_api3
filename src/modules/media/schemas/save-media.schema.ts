import { z } from 'zod';
import { SaveImageSchema } from './save-image.schema.js';
import { SaveVideoSchema } from './save-video.schema.js';

export const SaveMediaSchema = z.discriminatedUnion('mediaType', [
	SaveImageSchema,
	SaveVideoSchema,
]);

export type ISaveMedia = z.infer<typeof SaveMediaSchema>;
