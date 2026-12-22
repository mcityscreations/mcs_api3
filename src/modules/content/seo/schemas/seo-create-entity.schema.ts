import { z } from 'zod';

export const CreateSeoEntitySchema = z.object({
	idEntity: z.uuidv7().describe('The database public key ID of the entity'),
	entityType: z
		.enum(['article', 'product', 'artwork', 'exhibition', 'project'])
		.describe('Type of the entity'),
	entityReference: z
		.string()
		.nullable()
		.optional()
		.describe('Reference of the entity'),
	idLanguage: z.string().describe('ID of the language'),
	title: z.string().optional().describe('Title of the entity'),
	description: z.string().optional().describe('Description of the entity'),
});
export type ICreateSeoEntity = z.infer<typeof CreateSeoEntitySchema>;

export const CreateSeoEntityRepoSchema = CreateSeoEntitySchema.extend({
	slug: z.string().describe('Slug of the entity'),
	isCanonical: z.boolean().describe('Indicates if the entity is canonical'),
});
export type ICreateSeoEntityRepo = z.infer<typeof CreateSeoEntityRepoSchema>;
