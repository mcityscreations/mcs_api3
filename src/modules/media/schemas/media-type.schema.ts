import { z } from 'zod';

export const MediaTypeSchema = z.enum(['image', 'video', 'audio', 'document']);

export type IMediaType = z.infer<typeof MediaTypeSchema>;
