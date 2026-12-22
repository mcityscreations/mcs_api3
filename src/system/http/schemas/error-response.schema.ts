import { z } from 'zod';

export const ErrorResponseSchema = z.object({
	success: z.literal(false),
	statusCode: z.number().int(),
	code: z.string(),
	message: z.union([z.string(), z.array(z.string())]),
	correlationId: z.string(),
	path: z.string(),
	method: z.string(),
	timestamp: z.iso.datetime(),
	version: z.literal('v3'),
});
