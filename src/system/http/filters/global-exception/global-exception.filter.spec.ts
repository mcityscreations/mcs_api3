import { ArgumentsHost, HttpException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { createLogger } from 'winston';
import { WinstonLoggerService } from '../../../logger/logger-service/winston-logger.service.js';
import {
	ConflictError,
	NotFoundError,
	ValidationError,
} from '../../../errors/index.js';
import { GlobalExceptionFilter } from './global-exception.filter.js';

describe('GlobalExceptionFilter', () => {
	function filterException(exception: unknown) {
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
		new GlobalExceptionFilter(logger).catch(exception, host);
		return { status, json };
	}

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

	it.each([
		[new NotFoundError('missing'), 404, 'NOT_FOUND'],
		[new ValidationError('invalid'), 400, 'VALIDATION_ERROR'],
		[new ConflictError('conflict'), 409, 'CONFLICT'],
	])('returns the domain error code for %s', (error, statusCode, code) => {
		const { status, json } = filterException(error);
		expect(status).toHaveBeenCalledWith(statusCode);
		expect(json).toHaveBeenCalledWith(
			expect.objectContaining({ statusCode, code, message: error.message }),
		);
	});

	it('preserves a code provided in an HTTP exception response', () => {
		const { json } = filterException(
			new HttpException({ message: 'invalid', code: 'INVALID_INPUT' }, 400),
		);
		expect(json).toHaveBeenCalledWith(
			expect.objectContaining({ statusCode: 400, code: 'INVALID_INPUT' }),
		);
	});

	it('uses the HTTP status code name when an HTTP exception has no code', () => {
		const { json } = filterException(new HttpException('missing', 404));
		expect(json).toHaveBeenCalledWith(
			expect.objectContaining({ statusCode: 404, code: 'NOT_FOUND' }),
		);
	});

	it('uses the status number when an HTTP status has no name', () => {
		const { json } = filterException(new HttpException('custom', 499));
		expect(json).toHaveBeenCalledWith(
			expect.objectContaining({ statusCode: 499, code: 'HTTP_499' }),
		);
	});

	it('retains the internal server error code for unexpected errors', () => {
		const { json } = filterException(new Error('unexpected'));
		expect(json).toHaveBeenCalledWith(
			expect.objectContaining({
				statusCode: 500,
				code: 'INTERNAL_SERVER_ERROR',
				message: 'Internal Server Error',
			}),
		);
	});
});
