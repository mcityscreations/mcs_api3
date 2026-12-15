import { normalizeToStringArray } from './stringToArray.utils.js';

describe('normalizeToStringArray', () => {
	it('removes duplicate array entries after trimming strings', () => {
		expect(
			normalizeToStringArray([' huile ', 'aquarelle', 'huile', '']),
		).toEqual(['huile', 'aquarelle']);
	});

	it('removes duplicate entries from comma-separated strings', () => {
		expect(normalizeToStringArray('huile, aquarelle, huile')).toEqual([
			'huile',
			'aquarelle',
		]);
	});

	it('returns an empty array for an empty string', () => {
		expect(normalizeToStringArray('  ')).toEqual([]);
	});
});
