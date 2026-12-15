export function calculateNbPages(totalItems: number, limit: number): number {
	return Math.ceil(totalItems / limit);
}
