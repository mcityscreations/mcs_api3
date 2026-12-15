import { Injectable } from '@nestjs/common';
import { PostgreSQLService } from '../../../../system/database/postgresql/postgresql.service.js';

@Injectable()
export class SeoRepository {
	constructor(private readonly postgreSQLService: PostgreSQLService) {}
	public async addArtwork() {
		// Implementation for adding artwork to the database
	}
}
