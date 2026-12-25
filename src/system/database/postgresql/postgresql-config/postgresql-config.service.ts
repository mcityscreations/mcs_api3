// src/database/postgresql/postgresql-config/postgresql-config.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ISQLDatabaseConfig } from '../../database.interfaces.js';

@Injectable()
export class PostgresqlConfigService {
	constructor(private readonly configService: ConfigService) {}

	public getStandardConfig(): ISQLDatabaseConfig {
		return this.getConfig('POSTGRES_STANDARD');
	}

	public getSecurityConfig(): ISQLDatabaseConfig {
		return this.getConfig('POSTGRES_SECURITY');
	}

	private getConfig(
		prefix: 'POSTGRES_STANDARD' | 'POSTGRES_SECURITY',
	): ISQLDatabaseConfig {
		const host = this.configService.get<string>(`${prefix}_HOST`);
		const rawPort = this.configService.get<string>(`${prefix}_PORT`, '5432');
		const user = this.configService.get<string>(`${prefix}_USER`);
		const password = this.configService.get<string>(`${prefix}_PASSWORD`);
		const database = this.configService.get<string>(`${prefix}_DATABASE`);

		const port = Number.parseInt(rawPort, 10);

		if (!host || !user || !password || !database || Number.isNaN(port)) {
			throw new InternalServerErrorException(
				`Configuration Error: Missing critical Postgresql credentials. Check your .env file.`,
			);
		}

		return { host, port, user, password, database };
	}
}
