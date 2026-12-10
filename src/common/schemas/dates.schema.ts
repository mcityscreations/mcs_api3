import z from 'zod';

/**
 * @description Schema for filtering dates with a start date and an exclusive end date.
 */
export const DateFilterSchema = z.object({
	startDate: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/, "startDate must be in 'YYYY-MM-DD' format"),
	endExclusiveDate: z
		.string()
		.regex(
			/^\d{4}-\d{2}-\d{2}$/,
			"endExclusiveDate must be in 'YYYY-MM-DD' format",
		),
});

export type IDateFilter = z.infer<typeof DateFilterSchema>;

export const UtcDateSchema = z.coerce
	.date()
	.transform((date) => date.toISOString())
	.pipe(z.iso.datetime());
