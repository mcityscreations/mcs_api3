import { Test, TestingModule } from '@nestjs/testing';
import { winstonLoggerFactory } from './winston-logger.factory.js';

describe('winstonLoggerFactory', () => {
	let service: ReturnType<typeof winstonLoggerFactory.useFactory>;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [winstonLoggerFactory],
		}).compile();

		service = module.get<ReturnType<typeof winstonLoggerFactory.useFactory>>(
			winstonLoggerFactory.provide,
		);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});
});
