import { Test, TestingModule } from '@nestjs/testing';
import { SeoRepository } from './seo.repository.js';

describe('SeoRepository', () => {
	let service: SeoRepository;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [SeoRepository],
		}).compile();

		service = module.get<SeoRepository>(SeoRepository);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});
});
