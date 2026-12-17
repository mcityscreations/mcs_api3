import { z } from 'zod';

export const SeoEntitySchema = z.object({
	id: z.uuidv7().describe('ID of the SEO entry'),
	idEntity: z.uuidv7().describe('Public ID of the entity'),
	idLanguage: z.string().describe('Language ID of the SEO entry'),
	slug: z.string().describe('Slug of the resource'),
	relativePath: z.string().describe('Relative path of the resource'),
	metaTitle: z.string().describe('Meta title of the resource'),
	metaDescription: z.string().describe('Meta description of the resource'),
	isCanonical: z.boolean().describe('Indicates if the SEO entry is canonical'),
	createdAt: z.string().describe('Creation date of the SEO entry'),
	updatedAt: z.string().describe('Last update date of the SEO entry'),
});
export type ISeoArtwork = z.infer<typeof SeoEntitySchema>;
