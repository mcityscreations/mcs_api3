import { descriptionGenerator } from './description-generator.util.js';

describe('descriptionGenerator', () => {
	it('returns the input text if it is shorter than or equal to 250 characters', () => {
		const text = 'Short text';
		expect(descriptionGenerator(text)).toBe(text);
	});

	it('truncates the text and adds ellipsis if it is longer than 250 characters', () => {
		const text = 'a'.repeat(251);
		expect(descriptionGenerator(text)).toBe('a'.repeat(247) + '...');
	});

	it('returns an empty string if the input is empty', () => {
		expect(descriptionGenerator('')).toBe('');
	});
});
