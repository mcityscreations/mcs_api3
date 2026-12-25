import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { PostgresqlConfigService } from './postgresql-config.service.js';

describe('PostgresqlConfigService', () => {
	let service: PostgresqlConfigService;
	let values: Record<string, string | undefined>;

	beforeEach(async () => {
		values = {
			POSTGRES_STANDARD_HOST: 'standard-host',
			POSTGRES_STANDARD_PORT: '5433',
			POSTGRES_STANDARD_USER: 'standard-user',
			POSTGRES_STANDARD_PASSWORD: 'standard-password',
			POSTGRES_STANDARD_DATABASE: 'standard-db',
			POSTGRES_SECURITY_HOST: 'security-host',
			POSTGRES_SECURITY_PORT: '6543',
			POSTGRES_SECURITY_USER: 'security-user',
			POSTGRES_SECURITY_PASSWORD: 'security-password',
			POSTGRES_SECURITY_DATABASE: 'security-db',
		};
		const get = jest.fn(
			(key: string, fallback?: string) => values[key] ?? fallback,
		);
		const module = await Test.createTestingModule({
			providers: [
				PostgresqlConfigService,
				{ provide: ConfigService, useValue: { get } },
			],
		}).compile();
		service = module.get(PostgresqlConfigService);
	});

	it.each([
		['STANDARD', 'getStandardConfig', 'standard', 5433],
		['SECURITY', 'getSecurityConfig', 'security', 6543],
	] as const)(
		'loads the %s pool without mixing credentials',
		(_prefix, method, name, port) => {
			expect(service[method]()).toEqual({
				host: `${name}-host`,
				port,
				user: `${name}-user`,
				password: `${name}-password`,
				database: `${name}-db`,
			});
		},
	);

	it.each([
		['STANDARD', 'getStandardConfig'],
		['SECURITY', 'getSecurityConfig'],
	] as const)('defaults and parses the %s port', (prefix, method) => {
		delete values[`POSTGRES_${prefix}_PORT`];
		expect(service[method]().port).toBe(5432);
		values[`POSTGRES_${prefix}_PORT`] = '6543suffix';
		expect(service[method]().port).toBe(6543);
	});

	it.each([
		['STANDARD', 'getStandardConfig'],
		['SECURITY', 'getSecurityConfig'],
	] as const)('rejects invalid %s settings', (prefix, method) => {
		for (const field of ['HOST', 'USER', 'PASSWORD', 'DATABASE', 'PORT']) {
			const key = `POSTGRES_${prefix}_${field}`;
			const original = values[key];
			values[key] = field === 'PORT' ? 'invalid' : '';
			expect(() => service[method]()).toThrow(
				new InternalServerErrorException(
					'Configuration Error: Missing critical Postgresql credentials. Check your .env file.',
				),
			);
			values[key] = original;
		}
	});
});
