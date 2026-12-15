import { Test, TestingModule } from '@nestjs/testing';
import { StoresCronService } from './cron.service.js';

describe('StoresCronService', () => {
	let service: StoresCronService;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [StoresCronService],
		}).compile();

		service = module.get<StoresCronService>(StoresCronService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});
});
