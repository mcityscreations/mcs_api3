import { Inject } from '@nestjs/common';
// Worker and Queues
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import {
	createJobDescriptorSchema,
	type IJobDescriptor,
} from '../../../../system/jobdispatcher/schemas/job.schema.js';
import {
	type ICompleteUploadJob,
	CompleteUploadJobSchema,
} from '../../schemas/complete-upload-job.schema.js';

// System
import {
	BadRequestError,
	InternalError,
} from '../../../../system/errors/index.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
import { MediaRepository } from '../../repository/media.repository.js';
// Content services
import { ArtworksService } from '../../../content/artworks/services/artworks.service.js';
import { ImagesService } from '../services/images.service.js';

// Validators
import { validateImageDimensions } from '../../validators/image-dimensions.validator.js';

@Processor('media.upload-image', {})
export class ProcessImageUploadProcessor extends WorkerHost {
	constructor(
		private readonly mediaRepository: MediaRepository,
		private readonly logger: WinstonLoggerService,
		private readonly artworksService: ArtworksService,
		private readonly imagesService: ImagesService,
	) {
		super();
	}
	async process(job: Job<IJobDescriptor<ICompleteUploadJob>>): Promise<void> {
		// 1. Validating job structure
		const zodSchema = createJobDescriptorSchema(CompleteUploadJobSchema);
		const parsedImage = zodSchema.safeParse(job);

		if (!parsedImage.success) {
			// An invalid schema should not be retried by BullMQ (corrupted data)
			this.logger.error(
				`[Worker media.upload-image] Invalid job data structure for job ${job.id} in queue ${job.queueName}: ${parsedImage.error.message}`,
			);
			throw new UnrecoverableError(
				`Invalid image data structure for job ${job.id} in queue ${job.queueName}: ${parsedImage.error.message}`,
			);
		}

		const image = parsedImage.data.data.data;

		try {
			// Retrieve the parent entity data associated with this image
			const entityOwnerData = await this.imagesService.getImageMetadata(
				image.uploadId,
				image.username,
			);
			// Load buffer
			const buffer = await this.imagesService.getImageBuffer(
				image.uploadId,
				image.objectKey,
			);
			// Validate image dimensions
			const { width, height } = await validateImageDimensions(buffer);
			// Generate three image variants from the original buffer (small, medium, large)
			this.logger.log(
				`[Worker media.upload-image] Image saved successfully with ID: ${image.uploadId}`,
			);
		} catch (error: unknown) {
			// If the DB raises a unique constraint error (e.g., Postgres code 23505)
			if ((error as { code?: string }).code === '23505') {
				this.logger.warn(
					`[Worker media.upload-image] Duplicate entry detected for image ${image.uploadId}. Job completed as duplicate.`,
				);
				throw new UnrecoverableError(
					`Duplicate entry detected for image ${image.uploadId}. Job completed as duplicate.`,
				);
			}
			if (error instanceof BadRequestError) {
				this.logger.warn(
					`[Worker media.upload-image] Bad request for image ${image.uploadId}: ${(error as { message: string }).message}`,
				);
				throw new UnrecoverableError(
					`Bad request for image ${image.uploadId}: ${(error as { message: string }).message}`,
				);
			}
			// For all other real errors (network, DB inaccessible), rethrow to trigger BullMQ retry
			throw new InternalError(
				`Unable to save image n° ${image.uploadId}: ${(error as { message: string }).message}`,
			);
		}
	}
}
