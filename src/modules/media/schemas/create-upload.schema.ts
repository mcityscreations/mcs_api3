import { z } from 'zod';
import { I18nSchema } from '../../../common/schemas/i18n.schema.js';

export const CreateUploadSchema = z.object({
	fileType: z.enum(['image', 'video', 'document']),
	reference: z.string().min(1),
	ownerType: z.enum(['artwork', 'product', 'article', 'project', 'exhibition']),
	filename: z.string().min(1),
	mimeType: z.string().min(1),
	size: z.number().min(1), // Size in bytes
	caption: I18nSchema.omit({ slug: true }),
});
export type ICreateUpload = z.infer<typeof CreateUploadSchema>;
