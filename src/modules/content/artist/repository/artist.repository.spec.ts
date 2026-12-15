import { Test, TestingModule } from '@nestjs/testing';
import { ArtistRepository } from './artist.repository.js';

describe('ArtistRepositoryService', () => {
	let service: ArtistRepository;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [ArtistRepository],
		}).compile();

		service = module.get<ArtistRepository>(ArtistRepository);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});
});
