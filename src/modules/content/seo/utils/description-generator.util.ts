/**
 * @description Generates a description from the input text with a maximum length of 250 characters.
 * @param text The input text to generate a description from.
 * @returns The description with a length of max 250 characters.
 */
export function descriptionGenerator(text: string): string {
	if (!text) return '';
	const maxLength = 250;
	if (text.length <= maxLength) return text;
	return text.slice(0, maxLength - 3) + '...';
}
