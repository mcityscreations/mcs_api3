/**
 * @param val The value to normalize to a string array.
 * - "huile" -> ["huile"]
 * - ["huile", "aquarelle"] -> ["huile", "aquarelle"]
 * - "huile,aquarelle" -> ["huile", "aquarelle"]
 * @description Normalizes a value to a unique array of strings.
 */
export function normalizeToStringArray(val: unknown): unknown {
	if (Array.isArray(val)) {
		const normalized = val
			.map((item: unknown) => (typeof item === 'string' ? item.trim() : item))
			.filter((item) => item !== '');
		return [...new Set(normalized)];
	}
	if (typeof val === 'string') {
		const trimmed = val.trim();
		if (trimmed === '') return [];
		const normalized = trimmed
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
		return [...new Set(normalized)];
	}
	const uniqueArray = [...new Set(Array.isArray(val) ? val : [val])];
	return uniqueArray;
}
