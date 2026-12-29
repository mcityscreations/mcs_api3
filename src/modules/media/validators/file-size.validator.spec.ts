import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { validateFileSize } from './file-size.validator.js';

describe('validateFileSize', () => {
	it.each([1, 1_499_999, 1_500_000])('accepts %i bytes', (size) => {
		expect(() => validateFileSize(size)).not.toThrow();
	});

	it('rejects files larger than 1.5 MB', () => {
		expect(() => validateFileSize(1_500_001)).toThrow(PayloadTooLargeException);
	});

	it.each([0, -1, 1.5, NaN, Infinity])('rejects invalid size %s', (size) => {
		expect(() => validateFileSize(size)).toThrow(BadRequestException);
	});
});
