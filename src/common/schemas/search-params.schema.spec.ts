import { SearchParamsSchema } from './search-params.schema.js';

describe('SearchParamsSchema date', () => {
	it.each(['2024', '2024-02-29'])('accepts %s', (date) => {
		expect(SearchParamsSchema.safeParse({ date }).success).toBe(true);
	});

	it.each(['24', '0000', '2024-2-01', '2024-02-30', '2024-01-01T00:00:00'])(
		'rejects %s',
		(date) => {
			expect(SearchParamsSchema.safeParse({ date }).success).toBe(false);
		},
	);

	it('accepts a range containing year-only and full dates', () => {
		expect(
			SearchParamsSchema.safeParse({ from: '2023', to: '2024-02-29' }).success,
		).toBe(true);
	});

	it.each([
		['2024', '2024-01-01'],
		['2025', '2024'],
	])('rejects non-increasing range %s to %s', (from, to) => {
		const result = SearchParamsSchema.safeParse({ from, to });
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues.some((issue) => issue.path[0] === 'to')).toBe(
				true,
			);
		}
	});

	it('reports malformed range dates without throwing', () => {
		expect(() =>
			SearchParamsSchema.safeParse({ from: '2024-02-30', to: '2025' }),
		).not.toThrow();
		expect(
			SearchParamsSchema.safeParse({ from: '2024-02-30', to: '2025' }).success,
		).toBe(false);
	});
});
