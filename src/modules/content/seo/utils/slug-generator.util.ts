import { ValidationError } from '../../../../system/errors/index.js';
export function slugGenerator(input: string): string {
	if (!input || typeof input !== 'string') {
		throw new ValidationError(
			'Invalid input: Input must be a non-empty string.',
		);
	}
	input = input.trim();
	input = input.replaceAll('-', ' ');
	input = input.replaceAll(' ', '-');
	input = input.replaceAll(',', '');
	input = input.replaceAll('(', '');
	input = input.replaceAll(')', '');
	input = input.replaceAll('.', '');
	input = input.replaceAll("'", '-');
	input = input.replaceAll('"', '-');
	input = input.replaceAll('&eacute;', 'e');
	input = input.replaceAll('&Eacute;', 'e');
	input = input.replaceAll('&egrave;', 'e');
	input = input.replaceAll('&Egrave;', 'e');
	input = input.replaceAll('&euml;', 'e');
	input = input.replaceAll('&ecirc;', 'e');
	input = input.replaceAll('&Ecirc;', 'e');
	input = input.replaceAll('&ocirc;', 'o');
	input = input.replaceAll('&ucirc;', 'u');
	input = input.replaceAll('&icirc;', 'i');
	input = input.replaceAll('&Icirc;', 'i');
	input = input.replaceAll('&agrave;', 'a');
	input = input.replaceAll('&Agrave;', 'a');
	input = input.replaceAll('&acirc;', 'a');
	input = input.replaceAll('&Acirc;', 'a');
	input = input.replaceAll('&uuml;', 'u');
	input = input.replaceAll('&ccedil;', 'c');
	input = input.replaceAll('&Ccedil;', 'c');
	input = input.replaceAll('&iuml;', 'i');
	input = input.replaceAll('&Iuml;', 'i');
	input = input.replaceAll('&#039;', '-');
	input = input.replaceAll('&comma;', '');
	input = input.replaceAll('&apos;', '-');
	input = input.replaceAll('&atilde;', 'a');
	input = input.replaceAll('&ntilde;', 'n');
	input = input.replaceAll('é', 'e');
	input = input.replaceAll('è', 'e');
	input = input.replaceAll('ê', 'e');
	input = input.replaceAll('ë', 'e');
	input = input.replaceAll('a', 'a');
	input = input.replaceAll('ã', 'a');
	input = input.replaceAll('à', 'a');
	input = input.replaceAll('â', 'a');
	input = input.replaceAll('ä', 'a');
	input = input.replaceAll('o', 'o');
	input = input.replaceAll('ô', 'o');
	input = input.replaceAll('ö', 'o');
	input = input.replaceAll('ü', 'u');
	input = input.replaceAll('ï', 'i');
	input = input.replaceAll('î', 'i');
	input = input.replaceAll('ñ', 'n');
	input = input.replaceAll('ç', 'c');
	input = input.replaceAll('ß', 'ss');
	input = input.replaceAll('ÿ', 'y');
	input = input.replaceAll('Â', 'a');
	input = input.replaceAll('Ä', 'a');
	input = input.replaceAll('À', 'a');
	input = input.replaceAll('Ã', 'a');
	input = input.replaceAll('Å', 'a');
	input = input.replaceAll('Æ', 'ae');
	input = input.replaceAll('Ç', 'c');
	input = input.replaceAll('É', 'e');
	input = input.replaceAll('È', 'e');
	input = input.replaceAll('Ê', 'e');
	input = input.replaceAll('Ë', 'e');

	input = input.toLowerCase();
	return input;
}
