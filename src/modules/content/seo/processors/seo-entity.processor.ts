import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { SeoService } from '../services/seo.service.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
@Processor('seo.process-entity', {})
export class SeoEntityProcessor extends WorkerHost {
	constructor(
		private readonly seoService: SeoService,
		private readonly logger: WinstonLoggerService,
	) {
		super();
	}
	async process(job: Job<IJobDescriptor<ICreateMcitysPayment>>): Promise<void> {
		// 1. Validating job structure
		const zodSchema = createJobDescriptorSchema(McitysCreatePaymentSchema);
		const parsedPayment = zodSchema.safeParse(job);

		if (!parsedPayment.success) {
			// An invalid schema should not be retried by BullMQ (corrupted data)
			this.logger.error(
				`[Worker accounting.process-payment] Invalid job data structure for job ${job.id} in queue ${job.queueName}: ${parsedPayment.error.message}`,
			);
			throw new UnrecoverableError(
				`Invalid payment data structure for job ${job.id} in queue ${job.queueName}: ${parsedPayment.error.message}`,
			);
		}

		const payment = parsedPayment.data.data.data;

		try {
			// 2. Atomic insertion (Duplicate handling managed directly in the DB via SQL)
			const paymentID = await this.paymentService.addPayment(payment);

			// If the DB query uses ON CONFLICT DO NOTHING and returns no ID
			if (!paymentID) {
				this.logger.warn(
					`[Payment Processor] Payment reference ${payment.id_payment_source} from ${payment.system_source} already exists. Job skipped.`,
				);
				return; // Do not throw an error otherwise BullMQ will retry this task (idempotence)
			}

			this.logger.log(
				`[Payment Processor] Payment ${payment.id_payment_source} (${payment.system_source}) saved successfully with ID: ${paymentID}`,
			);
		} catch (error: unknown) {
			// If the DB raises a unique constraint error (e.g., Postgres code 23505)
			if ((error as { code?: string }).code === '23505') {
				this.logger.warn(
					`[Payment Processor] Duplicate entry detected for payment ${payment.id_payment_source}. Job completed as duplicate.`,
				);
				throw new UnrecoverableError(
					`Duplicate entry detected for payment ${payment.id_payment_source}. Job completed as duplicate.`,
				);
			}
			// For all other real errors (network, DB inaccessible), rethrow to trigger BullMQ retry
			throw new InternalError(
				`Unable to save payment n° ${payment.id_payment_source} from ${payment.system_source}: ${(error as { message: string }).message}`,
			);
		}
	}
}
