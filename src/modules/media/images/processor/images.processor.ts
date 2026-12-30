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
// Content services
import { MediaService } from '../../services/media.service.js';
import { ImagesService } from '../services/images.service.js';
import { createImageXmp } from '../../helpers/create-xmp.helper.js';

// Validators
import { validateImageDimensions } from '../../validators/image-dimensions.validator.js';

@Processor('media.upload-image', {})
export class ProcessImageUploadProcessor extends WorkerHost {
	constructor(
		private readonly mediaService: MediaService,
		private readonly logger: WinstonLoggerService,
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
			// Get upload data from the repository
			const uploadData = await this.mediaService.getUploadData(
				image.uploadId,
				image.username,
			);
			// Retrieve the parent entity data associated with this image
			const entityOwnerData = await this.imagesService.getImageMetadata(
				image.uploadId,
				image.username,
			);
			if (!entityOwnerData) {
				throw new BadRequestError(
					`Unable to retrieve metadata for image ${image.uploadId}`,
				);
			}
			// Load buffer
			const buffer = await this.imagesService.getImageBuffer(
				image.uploadId,
				image.objectKey,
				image.username,
			);
			if (!buffer) {
				throw new BadRequestError(
					`Unable to retrieve buffer for image ${image.uploadId}`,
				);
			}
			// Validate image dimensions
			await validateImageDimensions(buffer);

			// Create XMP metadata for the image
			const xmpMetadata = createImageXmp(entityOwnerData);
			// Generate three image variants from the original buffer (small, medium, large)
			const imageVariants = await this.imagesService.resizeImage(
				buffer,
				xmpMetadata,
			);
			// Save the image variants to the appropriate storage
			for (const currentVariant of imageVariants) {
				await this.imagesService.saveImage(
					currentVariant.buffer,
					currentVariant.imageSize,
					uploadData,
				);
			}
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
