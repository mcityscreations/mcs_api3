// src/system/errors/too-many-requests.error.ts
import { DomainError } from './domain.error.js';

export class TooManyRequestsError extends DomainError {
	readonly code = 'TOO_MANY_REQUESTS';
	constructor(message: string) {
		super(message);
	}
}
