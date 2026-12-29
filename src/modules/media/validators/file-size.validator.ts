import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';

const MAX_FILE_SIZE_BYTES = 1_500_000;

export function validateFileSize(size: number): void {
	if (!Number.isSafeInteger(size) || size < 1) {
		throw new BadRequestException(
			'File size must be a positive whole number of bytes.',
		);
	}
	if (size > MAX_FILE_SIZE_BYTES) {
		throw new PayloadTooLargeException(
			'File size must not exceed 1.5 MB (1,500,000 bytes).',
		);
	}
}
