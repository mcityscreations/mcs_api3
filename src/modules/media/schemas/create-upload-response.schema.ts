import { z } from 'zod';

export const CreateUploadResponseSchema = z.object({
	uploadId: z.string().min(1),
	uploadUrl: z.string().url(),
	method: z.enum(['PUT']),
	headers: z.object({
		'Content-Type': z.string().min(1),
	}),
	expiresIn: z.number().min(1),
});
export type ICreateUploadResponse = z.infer<typeof CreateUploadResponseSchema>;
