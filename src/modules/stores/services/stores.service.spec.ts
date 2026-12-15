import { InternalServerErrorException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { validate, version } from 'uuid';
import { AlsService } from '../../../system/als/als.service.js';
import { JobDispatcher } from '../../../system/jobdispatcher/interfaces/jobdispatcher.interface.js';
import { WinstonLoggerService } from '../../../system/logger/logger-service/winston-logger.service.js';
import { PaymentService } from '../../accounting/payment/services/payment.service.js';
import type { IMcitysPayment } from '../../accounting/payment/schemas/mcitys/payment.schema.js';
import { PrestashopAdapter } from '../prestashop/adapters/prestashop.adapter.js';
import type { IPrestashopPayment } from '../prestashop/schemas/payment.schema.js';
import { StoresRepository } from '../repository/stores.repository.js';
import { StoresService } from './stores.service.js';

describe('StoresService', () => {
	const invoices = [
		{ id: '101', source_system: 'prestashop' },
		{ id: '102', source_system: 'prestashop' },
	];
	const payments: IPrestashopPayment[] = [
		{
			id: '201',
			order_reference: 'ORDER-1',
			id_currency: 1,
			amount: 1000,
			payment_method: 'Card',
			conversion_rate: 1,
		},
		{
			id: '202',
			order_reference: 'ORDER-2',
			id_currency: 1,
			amount: 1500,
			payment_method: 'Card',
			conversion_rate: 1,
		},
	];
	const lastPayment: IMcitysPayment = {
		id_payment: '019b902e-d7e5-75d5-92a7-8d257c91c375',
		id_invoice: '019b902e-d7e5-75d5-92a7-8d257c91c376',
		system_source: 'prestashop',
		id_payment_source: '200',
		payment_method: {
			id: '019b902e-d7e5-75d5-92a7-8d257c91c377',
			label: 'Card',
		},
		amount: 1000,
		currency: 'EUR',
		paid_at: '2024-01-01T00:00:00.000Z',
	};

	let service: StoresService;
	let prestashop: {
		getLastInvoices: jest.Mock<PrestashopAdapter['getLastInvoices']>;
		getLastPayments: jest.Mock<PrestashopAdapter['getLastPayments']>;
	};
	let paymentService: {
		getLastPayment: jest.Mock<PaymentService['getLastPayment']>;
	};
	let dispatcher: { dispatchBulk: jest.Mock<JobDispatcher['dispatchBulk']> };
	let logger: { log: jest.Mock };

	beforeEach(async () => {
		prestashop = {
			getLastInvoices: jest
				.fn<PrestashopAdapter['getLastInvoices']>()
				.mockResolvedValue(invoices),
			getLastPayments: jest
				.fn<PrestashopAdapter['getLastPayments']>()
				.mockResolvedValue(payments),
		};
		paymentService = {
			getLastPayment: jest
				.fn<PaymentService['getLastPayment']>()
				.mockResolvedValue(lastPayment),
		};
		dispatcher = {
			dispatchBulk: jest
				.fn<JobDispatcher['dispatchBulk']>()
				.mockResolvedValue(undefined),
		};
		logger = { log: jest.fn() };

		const module = await Test.createTestingModule({
			providers: [
				StoresService,
				{ provide: 'PRESTASHOP_STORE', useValue: prestashop },
				{ provide: StoresRepository, useValue: {} },
				{ provide: PaymentService, useValue: paymentService },
				{ provide: WinstonLoggerService, useValue: logger },
				{ provide: JobDispatcher, useValue: dispatcher },
			],
		}).compile();
		service = module.get(StoresService);
	});

	function expectDispatchedJobs(
		pattern: string,
		payloads: unknown[],
		correlationId?: string,
	) {
		expect(dispatcher.dispatchBulk).toHaveBeenCalledTimes(1);
		const [queue, jobs] = dispatcher.dispatchBulk.mock.calls[0];
		expect(queue).toBe(pattern);
		expect(jobs).toHaveLength(payloads.length);
		const batchCorrelationId = jobs[0]?.data.correlationId;
		if (correlationId) {
			expect(batchCorrelationId).toBe(correlationId);
		} else if (jobs.length > 0) {
			expect(validate(batchCorrelationId)).toBe(true);
			expect(version(batchCorrelationId)).toBe(7);
		}
		expect(new Set(jobs.map((job) => job.data.id)).size).toBe(jobs.length);
		jobs.forEach((job, index) => {
			expect(validate(job.data.id)).toBe(true);
			expect(version(job.data.id)).toBe(7);
			expect(new Date(job.data.timestamp).toISOString()).toBe(
				job.data.timestamp,
			);
			expect(job).toEqual({
				name: 'fetch-detail',
				data: {
					id: job.data.id,
					pattern,
					timestamp: job.data.timestamp,
					version: '1.0.0',
					correlationId: batchCorrelationId,
					data: payloads[index],
				},
				opts: {
					attempts: 3,
					backoff: { type: 'exponential', delay: 5000 },
				},
			});
		});
	}

	function withCorrelation<T>(callback: () => Promise<T>): Promise<T> {
		return new Promise((resolve, reject) => {
			AlsService.run(
				{
					correlationId: 'request-correlation-id',
					ipAddress: '127.0.0.1',
					source: 'http',
				},
				() => {
					void callback().then(resolve, reject);
				},
			);
		});
	}

	describe('getLastInvoices', () => {
		it('returns an empty array without dispatching when no invoices are found', async () => {
			prestashop.getLastInvoices.mockResolvedValue([]);

			await expect(service.getLastInvoices()).resolves.toEqual([]);
			expect(dispatcher.dispatchBulk).not.toHaveBeenCalled();
			expect(logger.log).toHaveBeenCalledWith(
				'No new invoices found in PrestaShop.',
			);
		});

		it('dispatches each invoice with a generated batch correlation ID', async () => {
			await expect(service.getLastInvoices()).resolves.toBeUndefined();

			expect(prestashop.getLastInvoices).toHaveBeenCalledTimes(1);
			expectDispatchedJobs('store.fetch-invoice-detail', invoices);
			expect(logger.log).toHaveBeenCalledWith(
				'Successfully dispatched 2 invoice IDs to the queue.',
			);
		});

		it('propagates the current correlation ID to invoice jobs', async () => {
			await withCorrelation(() => service.getLastInvoices());

			expectDispatchedJobs(
				'store.fetch-invoice-detail',
				invoices,
				'request-correlation-id',
			);
		});

		it('wraps adapter errors without dispatching', async () => {
			prestashop.getLastInvoices.mockRejectedValue(new Error('adapter failed'));

			await expect(service.getLastInvoices()).rejects.toThrow(
				new InternalServerErrorException(
					'Failed to download last invoices: Error: adapter failed',
				),
			);
			expect(dispatcher.dispatchBulk).not.toHaveBeenCalled();
		});

		it('wraps dispatch errors without logging success', async () => {
			dispatcher.dispatchBulk.mockRejectedValue(new Error('queue failed'));

			await expect(service.getLastInvoices()).rejects.toThrow(
				new InternalServerErrorException(
					'Failed to download last invoices: Error: queue failed',
				),
			);
			expect(logger.log).not.toHaveBeenCalled();
		});
	});

	describe('getLastPayments', () => {
		it('uses the last stored payment ID and dispatches payment IDs', async () => {
			await expect(service.getLastPayments()).resolves.toBeUndefined();

			expect(paymentService.getLastPayment).toHaveBeenCalledWith('prestashop');
			expect(prestashop.getLastPayments).toHaveBeenCalledWith(200);
			expectDispatchedJobs('store.fetch-payment-detail', [
				{ id: '201', source_system: 'prestashop' },
				{ id: '202', source_system: 'prestashop' },
			]);
			expect(logger.log).toHaveBeenCalledWith(
				'Successfully dispatched 2 payment IDs to the queue.',
			);
		});

		it('starts from ID 1 when no payment was previously stored', async () => {
			paymentService.getLastPayment.mockResolvedValue(null);
			prestashop.getLastPayments.mockResolvedValue(null);

			await expect(service.getLastPayments()).resolves.toBeUndefined();
			expect(prestashop.getLastPayments).toHaveBeenCalledWith(1);
			expect(dispatcher.dispatchBulk).not.toHaveBeenCalled();
			expect(logger.log).toHaveBeenCalledWith(
				'[Stores Service] No payment detected on Prestashop.',
			);
		});

		it('propagates the current correlation ID to payment jobs', async () => {
			await withCorrelation(() => service.getLastPayments());

			expectDispatchedJobs(
				'store.fetch-payment-detail',
				[
					{ id: '201', source_system: 'prestashop' },
					{ id: '202', source_system: 'prestashop' },
				],
				'request-correlation-id',
			);
		});

		it('dispatches an empty batch when the adapter returns an empty array', async () => {
			prestashop.getLastPayments.mockResolvedValue([]);

			await service.getLastPayments();
			expectDispatchedJobs('store.fetch-payment-detail', []);
			expect(logger.log).toHaveBeenCalledWith(
				'Successfully dispatched 0 payment IDs to the queue.',
			);
		});

		it.each(['last payment lookup', 'adapter', 'dispatch'])(
			'wraps a failure from %s',
			async (failurePoint) => {
				const error = new Error(`${failurePoint} failed`);
				if (failurePoint === 'last payment lookup') {
					paymentService.getLastPayment.mockRejectedValue(error);
				} else if (failurePoint === 'adapter') {
					prestashop.getLastPayments.mockRejectedValue(error);
				} else {
					dispatcher.dispatchBulk.mockRejectedValue(error);
				}

				const result = service.getLastPayments();
				await expect(result).rejects.toBeInstanceOf(
					InternalServerErrorException,
				);
				await expect(result).rejects.toMatchObject({
					response: {
						statusCode: 500,
						message: JSON.stringify(error.stack),
						error: `[Stores Service] Failed to download last payments. Error: ${failurePoint} failed`,
					},
				});
				if (failurePoint !== 'dispatch') {
					expect(dispatcher.dispatchBulk).not.toHaveBeenCalled();
				}
				expect(logger.log).not.toHaveBeenCalled();
			},
		);
	});
});
