import { z } from 'zod';

export const VideoResolutionSchema = z.enum([
	'2160p',
	'1440p',
	'1080p',
	'720p',
	'480p',
	'360p',
]);
