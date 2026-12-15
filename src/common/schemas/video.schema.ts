import { z } from 'zod';

export const VideoSchema = z.object({
	id: z.uuidv7(),
	type: z.literal('video'),
	mimeType: z.string(),
	owner: z.enum(['artwork', 'product', 'project', 'article', 'exhibition']),
	reference: z.string().describe('The reference of the owner entity'),
	caption: z.string().optional(),
	variants: z.array(
		z.object({
			resolution: z.enum(['2160p', '1440p', '1080p', '720p', '480p', '360p']),
			bitrate: z.number().nonnegative(),
			codec: z.string(),
			fileSize: z.number().nonnegative(),
			storageKey: z.url(),
		}),
	),
	createdAt: z.date(),
	updatedAt: z.date(),
});
