import { z } from 'zod';

export const SeoJobDataSchema = z.object({
	idEntity: z.string().describe('ID of the entity'),
	entityType: z
		.enum(['article', 'product', 'artwork', 'exhibition', 'project'])
		.describe('Type of the entity'),
	idLanguage: z.string().describe('ID of the language'),
	title: z.string().optional().describe('Title of the entity'),
	description: z.string().optional().describe('Description of the entity'),
});
export type ISeoJobData = z.infer<typeof SeoJobDataSchema>;
