import z from 'zod';

/**
 * @description Schema for filtering dates with a start date and an exclusive end date.
 */
export const DateRangeFilterSchema = z.object({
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

export type IDateRangeFilter = z.infer<typeof DateRangeFilterSchema>;

export const UtcDateSchema = z.coerce
	.date()
	.transform((date) => date.toISOString())
	.pipe(z.iso.datetime());

export const DateToISOStringSchema = z
	.date()
	.transform((date) => date.toISOString())
	.pipe(z.iso.datetime());
