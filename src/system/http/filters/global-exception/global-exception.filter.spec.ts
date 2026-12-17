import { ArgumentsHost, HttpException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { createLogger } from 'winston';
import { WinstonLoggerService } from '../../../logger/logger-service/winston-logger.service.js';
import { GlobalExceptionFilter } from './global-exception.filter.js';

describe('GlobalExceptionFilter', () => {
	it.each([
		['plain message', 'plain message'],
		[{ message: 'object message' }, 'object message'],
		[{ message: ['first', 'second'] }, ['first', 'second']],
		[{ message: { detail: 'invalid' } }, '{"message":{"detail":"invalid"}}'],
		[{ detail: 'missing message' }, 'Internal Server Error'],
	])(
		'preserves the message for HTTP exception response %o',
		(body, message) => {
			const json = jest.fn();
			const status = jest.fn(() => ({ json }));
			const host = {
				switchToHttp: () => ({
					getRequest: () => ({
						headers: { 'x-correlation-id': 'test-id' },
						method: 'GET',
						url: '/test',
					}),
					getResponse: () => ({ status }),
				}),
			} as ArgumentsHost;
			const logger = new WinstonLoggerService(createLogger({ silent: true }));
			const filter = new GlobalExceptionFilter(logger);

			filter.catch(new HttpException(body, 400), host);

			expect(status).toHaveBeenCalledWith(400);
			expect(json).toHaveBeenCalledWith(
				expect.objectContaining({
					statusCode: 400,
					message,
					correlationId: 'test-id',
					path: '/test',
				}),
			);
		},
	);
});
