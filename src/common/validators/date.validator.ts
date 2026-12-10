export function dateOnlyValidator(date: string): boolean {
	const datePattern = /^\d{4}-\d{2}-\d{2}$/;
	return datePattern.test(date.trim());
}

export function yearValidator(year: string): boolean {
	const yearPattern = /^\d{4}$/;
	return yearPattern.test(year.trim());
}
