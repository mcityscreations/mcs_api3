import { InternalError } from '../../system/errors/index.js';
import { DateTime } from 'luxon';
import { z } from 'zod';
import { IDateRangeFilter } from '../schemas/dates.schema.js';

/**
 *
 * @param date
 * @returns Returns date in the following format "15-10-2025 10:00:00"
 */
export function standardDateFormater(date: Date) {
	// Checking that "date" param has the correct type
	if (!isJSDate(date)) {
		throw new InternalError(
			`Wrong type for param "date". Expecting "JS Date", ${typeof date} given.`,
		);
	}

	// 1. Retrieving date components
	const day = date.getDate();
	const month = date.getMonth() + 1; // January is 0
	const year = date.getFullYear();
	const hour = date.getHours();
	const minute = date.getMinutes();

	// 2. Adding a zero in order to always have a value with two digits (padding)
	// (ex: 5 becomes 05)
	const pad = (nombre: any) => String(nombre).padStart(2, '0');

	// 3. Assembling date components in the following format : "JJ.MM.AAAA HH.MM"
	const formattedDate = `${pad(day)}.${pad(month)}.${year} ${pad(hour)}.${pad(minute)}`;

	return formattedDate;
}

/**
 * @description Returns a date in the following format
 * YYYY-MM-DD HH:MM:SS
 * */
export function dateTimeFormatter(date: Date) {
	if (!isJSDate(date)) {
		throw new InternalError(
			`Wrong type for param "date". Expecting "JS Date", ${typeof date} given.`,
		);
	}
	const day = String(date.getDate()).padStart(2, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const year = date.getFullYear();
	const hour = String(date.getHours()).padStart(2, '0');
	const minute = String(date.getMinutes()).padStart(2, '0');
	const seconds = String(date.getSeconds()).padStart(2, '0');

	// YYYY-MM-DD HH:MM:SS
	return `${year}-${month}-${day} ${hour}:${minute}:${seconds}`;
}

/**
 * @description Returns a date in the following format
 * YYYY-MM-DD
 */
export function dateOnlyFormatter(date: Date) {
	if (!isJSDate(date)) {
		throw new InternalError(
			`Wrong type for param "date". Expecting "JS Date", ${typeof date} given.`,
		);
	}
	const day = String(date.getDate()).padStart(2, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const year = date.getFullYear();

	return `${year}-${month}-${day}`;
}

export function isJSDate(date: unknown): boolean {
	const isDate = z.date().safeParse(date);
	return isDate.success;
}

/**
 * @description Converts a date string in "YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS" format into a JS Date object.
 * The timezone is set to UTC.
 * @param date The date string in "YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS" format.
 * @param fromZone The timezone of the input date string. Defaults to 'UTC'.
 * @returns A date object representing the given date and time in UTC.
 * @throws InternalError if the date string is not in the correct format or if the date is invalid.
 */
export function stringDateToUtcDate(
	date: string,
	fromZone: string = 'UTC',
): Date {
	// 1. Checking the correctness of the date format
	const trimmedDate = date.trim();
	const datePattern = /^\d{4}-\d{2}-\d{2}$/;
	const dateTimePattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
	const parsedStructure = z
		.string()
		.refine((val) => datePattern.test(val) || dateTimePattern.test(val))
		.safeParse(trimmedDate);

	if (!parsedStructure.success) {
		throw new InternalError(
			`Wrong format for param "date". Expecting "YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS", "${date}" given.`,
		);
	}

	// 2. If this is a date-only string (ex: "2025-10-15"), we add a default time to it (00:00:00) in order to be able to process it
	const finalizedDateString = datePattern.test(trimmedDate)
		? `${trimmedDate} 00:00:00`
		: trimmedDate;

	// 3. Converting the date string into a Luxon DateTime instance, with the provided timezone (ex: "Europe/Paris")
	const localDateTime = DateTime.fromFormat(
		finalizedDateString,
		'yyyy-MM-dd HH:mm:ss',
		{
			zone: fromZone,
		},
	);

	// 4. Checking that the date makes logical sense (ex: no 30th of February)
	// OR that the provided timezone actually exists
	if (!localDateTime.isValid) {
		throw new InternalError(
			`Invalid date or timezone. Date: "${date}", Zone: "${fromZone}". Reason: ${localDateTime.invalidReason}`,
		);
	}

	// 5. Converting the date to UTC timezone
	const utcDateTime = localDateTime.setZone('UTC');

	// 6. Extracting the JavaScript Date object for PostgreSQL
	return utcDateTime.toJSDate();
}

export function addDaysUtc(date: Date, days: number): Date {
	return new Date(
		Date.UTC(
			date.getUTCFullYear(),
			date.getUTCMonth(),
			date.getUTCDate() + days,
		),
	);
}

function toUtcDate(year: number, month: number, day: number): Date | null {
	if (month < 1 || month > 12 || day < 1 || day > 31) return null;
	const date = new Date(Date.UTC(year, month - 1, day));
	if (
		date.getUTCFullYear() !== year ||
		date.getUTCMonth() !== month - 1 ||
		date.getUTCDate() !== day
	) {
		return null;
	}
	return date;
}

function formatIsoDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function parseDateToken(
	token: string,
): { start: Date; endExclusive: Date } | null {
	const SINGLE_DATE_REGEX = /^(\d{4})(?:-(\d{2})-(\d{2}))?$/;
	const match = SINGLE_DATE_REGEX.exec(token.trim());
	if (!match) return null;

	const year = Number(match[1]);
	if (year < 1000 || year > 9999) return null;

	// Format YYYY -> whole year [YYYY-01-01, (YYYY+1)-01-01[
	if (!match[2] && !match[3]) {
		const start = toUtcDate(year, 1, 1);
		const endExclusive = toUtcDate(year + 1, 1, 1);
		if (!start || !endExclusive) return null;
		return { start, endExclusive };
	}

	// Format YYYY-MM-DD -> whole day [YYYY-MM-DD, (YYYY-MM-DD + 1j)[
	const month = Number(match[2]);
	const day = Number(match[3]);
	const start = toUtcDate(year, month, day);
	if (!start) return null;

	return {
		start,
		endExclusive: addDaysUtc(start, 1),
	};
}

/**
 * @description Parses a date range input string into an IDateRangeFilter object.
 * Supports single dates (YYYY or YYYY-MM-DD) and ranges (YYYY..YYYY or YYYY-MM-DD..YYYY-MM-DD).
 * Returns null if the input is invalid.
 */
export function parseDateRangeInput(input: string): IDateRangeFilter | null {
	const trimmed = input.trim();
	if (!trimmed) return null;

	const parts = trimmed.split('..');
	if (parts.length > 2) return null;

	// Case 1 : single date or year or unique year (ex. "2025" or "2025-06-15")
	if (parts.length === 1) {
		const parsed = parseDateToken(parts[0]);
		if (!parsed) return null;
		return {
			startDate: formatIsoDate(parsed.start),
			endExclusiveDate: formatIsoDate(parsed.endExclusive),
		};
	}

	// Case 2 : range "start..end" (ex. "2023..2025" or "2024-01-01..2024-06-30")
	const [rawStart, rawEnd] = parts;
	if (!rawStart.trim() || !rawEnd.trim()) return null;

	const startParsed = parseDateToken(rawStart);
	const endParsed = parseDateToken(rawEnd);
	if (!startParsed || !endParsed) return null;

	// Vérifie que la borne de fin n'est pas antérieure à la borne de début
	if (endParsed.endExclusive.getTime() <= startParsed.start.getTime()) {
		return null;
	}

	return {
		startDate: formatIsoDate(startParsed.start),
		endExclusiveDate: formatIsoDate(endParsed.endExclusive),
	};
}
