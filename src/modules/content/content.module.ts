import { Module } from '@nestjs/common';
import { ContactModule } from './contact/contact.module.js';
import { PeopleModule } from './people/people.module.js';
import { EntitiesModule } from './taxonomy/entities/entities.module.js';
import { CategoriesModule } from './taxonomy/categories/categories.module.js';
import { TechniquesModule } from './taxonomy/techniques/techniques.module.js';
import { KeywordsModule } from './taxonomy/keywords/keywords.module.js';
import { TranslationsModule } from './translations/translations.module.js';
import { WeatherModule } from './weather/weather.module.js';
import { ArtworksModule } from './artworks/artworks.module.js';
import { CountryModule } from './taxonomy/country/country.module.js';
import { AddressModule } from './address/address.module.js';
import { TechniquesRepository } from './taxonomy/techniques/techniques.repository.js';
import { LanguagesModule } from './taxonomy/languages/languages.module.js';
import { SubjectModule } from './taxonomy/subject/subject.module.js';
import { ArtistModule } from './artist/artist.module.js';
import { SearchModule } from './search/search.module.js';
import { SeoModule } from './seo/seo.module.js';

/** Module wrapper for content */
@Module({
	imports: [
		ContactModule,
		PeopleModule,
		CategoriesModule,
		TechniquesModule,
		KeywordsModule,
		TranslationsModule,
		WeatherModule,
		ArtworksModule,
		CountryModule,
		AddressModule,
		LanguagesModule,
		SubjectModule,
		EntitiesModule,
		ArtistModule,
		SeoModule,
		SearchModule,
	],
	providers: [TechniquesRepository],
})
export class ContentModule {}
