// src/system/errors/unauthorized.error.ts
import { DomainError } from './domain.error.js';

export class UnauthorizedError extends DomainError {
	readonly code = 'UNAUTHORIZED';
	constructor(message: string) {
		super(message);
	}
}
