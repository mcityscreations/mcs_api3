import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { MediaRepository } from '../../repository/media.repository.js';
import { InternalError } from '../../../../system/errors/internal.error.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
import {
	createJobDescriptorSchema,
	type IJobDescriptor,
} from '../../../../system/jobdispatcher/schemas/job.schema.js';
@Processor('media.upload-image', {})
export class ProcessImageUploadProcessor extends WorkerHost {
	constructor(
		private readonly mediaRepository: MediaRepository,
		private readonly logger: WinstonLoggerService,
	) {
		super();
	}
	async process(job: Job<IJobDescriptor<IUploadImage>>): Promise<void> {
		// 1. Validating job structure
		const zodSchema = createJobDescriptorSchema(UploadImageSchema);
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
		const imageItems = JSON.stringify(image.order_details);

		try {
			// 2. Atomic insertion (Duplicate handling managed directly in the DB via SQL)
			const invoiceID = await this.mediaRepository.saveInvoice(
				invoice,
				invoiceItems,
			);

			// If the DB query uses ON CONFLICT DO NOTHING and returns no ID
			if (!invoiceID) {
				this.logger.warn(
					`[Accounting Invoice Processor] Invoice reference ${invoice.reference} from ${invoice.source_system} already exists. Job skipped.`,
				);
				return; // Do not throw an error otherwise BullMQ will retry this task (idempotence)
			}

			this.logger.log(
				`[Accounting Invoice Processor] Invoice ${invoice.reference} (${invoice.source_system}) saved successfully with ID: ${invoiceID}`,
			);
		} catch (error: unknown) {
			// If the DB raises a unique constraint error (e.g., Postgres code 23505)
			if ((error as { code?: string }).code === '23505') {
				this.logger.warn(
					`[Accounting Invoice Processor] Duplicate entry detected for invoice ${invoice.reference}. Job completed as duplicate.`,
				);
				throw new UnrecoverableError(
					`Duplicate entry detected for invoice ${invoice.reference}. Job completed as duplicate.`,
				);
			} else {
				// For all other real errors (network, DB inaccessible), rethrow to trigger BullMQ retry
				throw new InternalError(
					`Unable to save invoice n° ${invoice.id_technical} from ${invoice.source_system}: ${(error as { message: string }).message}`,
				);
			}
		}
	}
}
