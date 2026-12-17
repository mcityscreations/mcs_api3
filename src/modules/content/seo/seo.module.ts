import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { SeoRepository } from './repositories/seo.repository.js';

@Module({
	providers: [SeoRepository],
	imports: [
		BullModule.registerQueue({
			name: 'seo.process-entity',
		}),
		BullBoardModule.forFeature({
			name: 'seo.process-entity',
			adapter: BullMQAdapter,
		}),
	],
})
export class SeoModule {}
