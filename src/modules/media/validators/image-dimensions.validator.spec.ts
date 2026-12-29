import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
import { validateImageDimensions } from './image-dimensions.validator.js';

describe('validateImageDimensions', () => {
	const source = () =>
		sharp({
			create: {
				width: 8,
				height: 5,
				channels: 3,
				background: '#aabbcc',
			},
		});

	it.each(['jpeg', 'png'] as const)(
		'returns the dimensions of a valid %s image',
		async (format) => {
			const buffer = await source().toFormat(format).toBuffer();
			await expect(validateImageDimensions(buffer)).resolves.toEqual({
				width: 8,
				height: 5,
			});
		},
	);

	it('rejects non-image data', async () => {
		await expect(
			validateImageDimensions(Buffer.from('not an image')),
		).rejects.toThrow();
	});

	it('rejects an unsupported image format', async () => {
		const gif = await source().gif().toBuffer();
		await expect(validateImageDimensions(gif)).rejects.toBeInstanceOf(
			BadRequestException,
		);
	});

	it('rejects an image with a readable header but truncated pixel data', async () => {
		const png = await source().png().toBuffer();
		const imageData = png.indexOf(Buffer.from('IDAT'));
		expect(imageData).toBeGreaterThan(0);
		const truncated = png.subarray(0, imageData + 4);
		await expect(sharp(truncated).metadata()).resolves.toMatchObject({
			width: 8,
			height: 5,
		});
		await expect(validateImageDimensions(truncated)).rejects.toThrow();
	});
});
