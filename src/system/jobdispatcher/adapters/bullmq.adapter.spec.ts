import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { WinstonLoggerService } from '../../logger/logger-service/winston-logger.service.js';
import { BullMqAdapter } from './bullmq.adapter.js';

describe('BullMqAdapter', () => {
	it('passes the requested job ID to BullMQ', async () => {
		const add = jest
			.fn<(...args: unknown[]) => Promise<void>>()
			.mockResolvedValue();
		const module = await Test.createTestingModule({
			providers: [
				BullMqAdapter,
				{ provide: getQueueToken('media.upload-image'), useValue: { add } },
				{ provide: WinstonLoggerService, useValue: { log: jest.fn() } },
			],
		}).compile();
		const envelope = {
			id: 'event-id',
			pattern: 'media.upload-image',
			timestamp: new Date().toISOString(),
			version: '1.0.0',
			correlationId: 'correlation-id',
			data: { uploadId: 'upload-id' },
		};
		await module
			.get(BullMqAdapter)
			.dispatch('media.upload-image', 'complete-upload', envelope, {
				jobId: 'upload-id',
			});
		expect(add).toHaveBeenCalledWith(
			'complete-upload',
			envelope,
			expect.objectContaining({ jobId: 'upload-id' }),
		);
		await module.close();
	});
});
