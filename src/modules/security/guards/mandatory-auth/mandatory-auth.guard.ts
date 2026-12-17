// src/modules/security/guards/mandatory-auth/mandatory-auth.guard.ts

import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
	InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '../../jwt/jwt.service.js';
import { Request } from 'express';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';

@Injectable()
export class MandatoryAuthGuard implements CanActivate {
	constructor(
		private readonly jwtService: JwtService,
		private readonly logger: WinstonLoggerService,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request: Request = context.switchToHttp().getRequest();
		// Try to extract token from cookies first  header first, then fallback to Authorization header
		const token =
			this.extractTokenFromCookie(request) ||
			this.extractTokenFromHeader(request);

		if (!token) {
			// Token missing
			this.logger.warn('Authentication token missing in request.');
			throw new UnauthorizedException('Authentication token missing.');
		}

		// 1. Verifying token
		const payload = await this.jwtService.verifyToken(token);

		// 2. Attaching the decoded payload to the request
		if (!payload) {
			this.logger.error('Payload is undefined after token verification.');
			throw new InternalServerErrorException(
				'Payload is undefined after token verification.',
			);
		}
		request.user = payload;

		return true;
	}

	private extractTokenFromHeader(request: Request): string | undefined {
		const [type, token] = request.headers.authorization?.split(' ') ?? [];
		return type === 'Bearer' ? token : undefined;
	}

	private extractTokenFromCookie(request: Request): string | undefined {
		const token: unknown = request.cookies?.['auth_token'];
		return typeof token === 'string' ? token : undefined;
	}
}
