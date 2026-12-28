import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ImagesService } from './images/services/images.service.js';
import { MediaController } from './media.controller.js';
import { MediaService } from './services/media.service.js';
import { SecurityModule } from '../security/security.module.js';

@Module({
	imports: [
		SecurityModule,
		BullModule.registerQueue({
			name: 'media.upload-image',
			defaultJobOptions: {
				removeOnComplete: 100, // Keep only the last 100 successful jobs in Redis
				removeOnFail: 500, // Keep the last 500 failed jobs for debugging
			},
		}),
		BullBoardModule.forFeature({
			name: 'media.upload-image',
			adapter: BullMQAdapter,
		}),
		BullModule.registerQueue({
			name: 'media.upload-video',
			defaultJobOptions: {
				removeOnComplete: 100, // Keep only the last 100 successful jobs in Redis
				removeOnFail: 500, // Keep the last 500 failed jobs for debugging
			},
		}),
		BullBoardModule.forFeature({
			name: 'media.upload-video',
			adapter: BullMQAdapter,
		}),
	],
	providers: [ImagesService, MediaService],
	controllers: [MediaController],
})
export class MediaModule {}
