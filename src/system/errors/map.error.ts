// src/system/errors/map.error.ts
import { HttpStatus } from '@nestjs/common';
import { DomainError } from './domain.error.js';
import {
	NotFoundError,
	ValidationError,
	InternalError,
	BadRequestError,
	ConflictError,
	ServiceUnavailableError,
	ForbiddenError,
	UnauthorizedError,
	TooManyRequestsError,
} from './index.js';

export const DOMAIN_ERROR_HTTP_MAP = new Map<
	new (...args: any[]) => DomainError,
	number
>([
	[BadRequestError, HttpStatus.BAD_REQUEST],
	[ConflictError, HttpStatus.CONFLICT],
	[NotFoundError, HttpStatus.NOT_FOUND],
	[ValidationError, HttpStatus.BAD_REQUEST],
	[InternalError, HttpStatus.INTERNAL_SERVER_ERROR],
	[ServiceUnavailableError, HttpStatus.SERVICE_UNAVAILABLE],
	[ForbiddenError, HttpStatus.FORBIDDEN],
	[UnauthorizedError, HttpStatus.UNAUTHORIZED],
	[TooManyRequestsError, HttpStatus.TOO_MANY_REQUESTS],
]);
