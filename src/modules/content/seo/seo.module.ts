import { Module } from '@nestjs/common';
import { SeoRepository } from './repositories/seo.repository.js';
import { SeoService } from './services/seo.service.js';
import { BackfillSeoArtworkService } from '../../../migrations-data/backfill-seo-slugs.service.js';

@Module({
	providers: [SeoRepository, SeoService, BackfillSeoArtworkService],
	exports: [SeoService],
})
export class SeoModule {}
