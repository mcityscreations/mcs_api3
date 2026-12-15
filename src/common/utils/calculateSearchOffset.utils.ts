export function calculateSearchOffset(page: number, limit: number) {
	return (page - 1) * limit;
}
