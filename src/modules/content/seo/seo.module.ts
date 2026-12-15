import { Module } from '@nestjs/common';
import { SeoRepository } from './repositories/seo.repository.js';

@Module({
	providers: [SeoRepository],
})
export class SeoModule {}
