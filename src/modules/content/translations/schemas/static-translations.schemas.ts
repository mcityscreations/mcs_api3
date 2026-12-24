// src/modules/content/translations/schemas/static-translations.schemas.ts
import z from 'zod';

/** Output example
 * 
 * nav:
 *  home: {
 *  "uiKey": "home",
 *  "moduleName": "MCS Common",
 *  "uiDescription": "Home page translations",
    "translations": {
      "en": {
        "seo": [
          {
            "slug": "",
            "metaTitle": "Mcitys - The digital portal of the French artist Yves-Léonardo Marchon",
            "lastUpdate": "2026-01-25T18:59:40.619661+01:00",
            "isCanonical": true,
            "relativePath": "/",
            "metaDescription": "Mcitys is the digital portal of French artist Yves-Léonardo Marchon. Discover his latest works and subscribe to the newsletter to stay informed."
          }
        ],
        "value": "Home",
        "metadata": {
          "createdAt": "2026-12-22T16:39:29.655273+01:00",
          "updatedAt": "2026-12-22T16:39:29.655273+01:00"
        }
      },
      "fr": {
        "seo": [
          {
            "slug": "",
            "metaTitle": "Mcitys - le portail numérique de l'artiste français Yves-Léonardo Marchon",
            "lastUpdate": "2026-01-25T18:53:17.075053+01:00",
            "isCanonical": false,
            "relativePath": "/",
            "metaDescription": "Mcitys est le portail numérique de l'artiste français Yves-Léonardo Marchon. Découvrez ses dernières réalisations et inscrivez-vous à la newsletter pour rester informé."
          }
        ],
        "value": "Accueil",
        "metadata": {
          "createdAt": "2026-12-22T16:39:29.655273+01:00",
          "updatedAt": "2026-12-22T16:39:29.655273+01:00"
        }
      }
    },
    "moduleDescription": "Common keys used accross Mcitys system."
  }

*/

export const TranslationEntrySchema = z.looseObject({
	value: z.string(), // The translation (ex: "Accueil")
	seo: z
		.array(
			z.looseObject({
				slug: z.string().optional(),
				relativePath: z.string().nullable().optional(),
				isCanonical: z.boolean().nullable().optional(),
				metaTitle: z.string().nullable().optional(),
				metaDescription: z.string().nullable().optional(),
				lastUpdate: z.string().nullable().optional(),
			}),
		)
		.optional(),
	metadata: z
		.looseObject({
			createdAt: z.string(),
			updatedAt: z.string(),
		})
		.optional(),
});
export type ITranslationEntry = z.infer<typeof TranslationEntrySchema>;

export const TranslationDescriptionSchema = z.object({
	uiKey: z.string(),
	uiDescription: z.string(),
	moduleName: z.string(),
	moduleDescription: z.string(),
	translations: z.record(z.string(), TranslationEntrySchema),
});
export type ITranslationDescription = z.infer<
	typeof TranslationDescriptionSchema
>;

export const NavTranslationSchema = z.object({
	home: z.record(z.string(), TranslationDescriptionSchema),
	aboutUs: z.record(z.string(), TranslationDescriptionSchema),
	contact: z.record(z.string(), TranslationDescriptionSchema),
	exhibitions: z.record(z.string(), TranslationDescriptionSchema),
	blog: z.record(z.string(), TranslationDescriptionSchema),
	termsAndConditions: z.record(z.string(), TranslationDescriptionSchema),
	privacyPolicy: z.record(z.string(), TranslationDescriptionSchema),
	legalNotice: z.record(z.string(), TranslationDescriptionSchema),
	store: z.record(z.string(), TranslationDescriptionSchema),
	artworks: z.record(z.string(), TranslationDescriptionSchema),
});
export type INavTranslations = z.infer<typeof NavTranslationSchema>;

export const PublicNavTranslationSchema = z.record(
	z.string(),
	z.record(z.string(), TranslationEntrySchema),
);
export type IPublicNavTranslations = z.infer<typeof PublicNavTranslationSchema>;

export const StaticTranslationsSchema = z.object({
	nav: NavTranslationSchema,
	button: z.record(z.string(), z.array(TranslationEntrySchema)), // Boutons dynamiques (ex: "submit", "cancel")
	label: z.record(z.string(), z.array(TranslationEntrySchema)), // Labels dynamiques
});
export type IStaticTranslations = z.infer<typeof StaticTranslationsSchema>;

export const PublicStaticTranslationsSchema = z.object({
	nav: PublicNavTranslationSchema,
	button: z.record(z.string(), z.record(z.string(), TranslationEntrySchema)),
	label: z.record(z.string(), z.record(z.string(), TranslationEntrySchema)),
});
export type IPublicStaticTranslations = z.infer<
	typeof PublicStaticTranslationsSchema
>;

export const LocalizedStaticTranslationsSchema = z.object({
	nav: z.record(z.string(), TranslationEntrySchema),
	button: z.record(z.string(), TranslationEntrySchema),
	label: z.record(z.string(), TranslationEntrySchema),
});
export type ILocalizedStaticTranslations = z.infer<
	typeof LocalizedStaticTranslationsSchema
>;
