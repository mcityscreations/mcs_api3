import z from 'zod';

export const ZodStringToFloat = z.preprocess((val) => {
	const parsed = Number.parseFloat(val as string);
	return Number.isNaN(parsed) ? null : parsed;
}, z.number().nullable().optional());
