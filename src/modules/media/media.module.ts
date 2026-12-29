import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ImagesService } from './images/services/images.service.js';
import { MediaController } from './media.controller.js';
import { MediaService } from './services/media.service.js';
import { SecurityModule } from '../security/security.module.js';
import { S3_CLIENT, s3ClientProvider } from './s3-client/s3-client.service.js';
import { S3ConfigService } from './s3-client/s3-config.service.js';
import { MediaRepository } from './repository/media.repository.js';
import { ArtworksModule } from '../content/artworks/artworks.module.js';

@Module({
	imports: [
		SecurityModule,
		BullModule.registerQueue({
			name: 'media.upload-image',
			defaultJobOptions: {
				removeOnComplete: false,
				removeOnFail: false,
			},
		}),
		BullBoardModule.forFeature({
			name: 'media.upload-image',
			adapter: BullMQAdapter,
		}),
		BullModule.registerQueue({
			name: 'media.upload-video',
			defaultJobOptions: {
				removeOnComplete: false,
				removeOnFail: false,
			},
		}),
		BullBoardModule.forFeature({
			name: 'media.upload-video',
			adapter: BullMQAdapter,
		}),
		ArtworksModule,
	],
	providers: [
		ImagesService,
		MediaService,
		MediaRepository,
		S3ConfigService,
		s3ClientProvider,
	],
	controllers: [MediaController],
	exports: [S3_CLIENT],
})
export class MediaModule {}
