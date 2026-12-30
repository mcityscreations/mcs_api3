import { z } from 'zod';
import { CreateUploadSchema } from './create-upload.schema.js';

export const UploadRecordSchema = z.object({
	uploadId: z.string(),
	username: z.string(),
	request: CreateUploadSchema,
	snapshotKey: z.string().nullable(),
	status: z.enum(['pending', 'queued']),
});
export type IUploadRecord = z.infer<typeof UploadRecordSchema>;
