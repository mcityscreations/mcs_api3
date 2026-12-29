import { Test, TestingModule } from '@nestjs/testing';
import { MediaRepository } from './media.repository.js';
import { PostgreSQLService } from '../../../system/database/postgresql/postgresql.service.js';

describe('MediaRepository', () => {
	let service: MediaRepository;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				MediaRepository,
				{ provide: PostgreSQLService, useValue: {} },
			],
		}).compile();

		service = module.get<MediaRepository>(MediaRepository);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});
});
