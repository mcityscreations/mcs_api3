import { BadRequestError } from '../../../system/errors/index.js';
import sharp from 'sharp';

export async function validateImageDimensions(
	buffer: Buffer,
): Promise<{ width: number; height: number }> {
	const image = sharp(buffer, { failOn: 'warning' });
	const { format, width, height } = await image.metadata();

	if (format !== 'jpeg' && format !== 'png') {
		throw new BadRequestError('Only JPEG and PNG images are supported.');
	}
	if (
		width === undefined ||
		height === undefined ||
		!Number.isSafeInteger(width) ||
		!Number.isSafeInteger(height) ||
		width < 1 ||
		height < 1
	) {
		throw new BadRequestError('Image dimensions must be positive.');
	}

	await image.stats();
	return { width, height };
}
