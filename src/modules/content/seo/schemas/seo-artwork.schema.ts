import { z } from 'zod';

export const SeoArtworkSchema = z.object({
	id: z.uuidv7().describe('ID of the SEO entry'),
	idArtwork: z.uuidv7().describe('Reference of the artwork'),
	idLanguage: z.string().describe('Language ID of the SEO entry'),
	slug: z.string().describe('Slug of the resource'),
	relativePath: z.string().describe('Relative path of the resource'),
	metaTitle: z.string().describe('Meta title of the resource'),
	metaDescription: z.string().describe('Meta description of the resource'),
	isCanonical: z.boolean().describe('Indicates if the SEO entry is canonical'),
	createdAt: z.string().describe('Creation date of the SEO entry'),
	updatedAt: z.string().describe('Last update date of the SEO entry'),
});
export type ISeoArtwork = z.infer<typeof SeoArtworkSchema>;

export const CreateSeoArtworkSchema = SeoArtworkSchema.omit({
	id: true,
	createdAt: true,
	updatedAt: true,
});
export type ICreateSeoArtwork = z.infer<typeof CreateSeoArtworkSchema>;
