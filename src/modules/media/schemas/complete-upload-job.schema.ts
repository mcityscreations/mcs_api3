import { z } from 'zod';

export const CompleteUploadJobSchema = z.object({
	uploadId: z.string(),
	objectKey: z.string(),
	mimeType: z.string(),
	username: z.string(),
});
export type ICompleteUploadJob = z.infer<typeof CompleteUploadJobSchema>;
