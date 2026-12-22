import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
} from '@nestjs/common';
import type { ISuccessResponse } from '../../schemas/success.schema.js';
import { Request, Response } from 'express';
import { catchError, Observable, map } from 'rxjs';
import type { IMetadata } from '../../schemas/metadata.schema.js';

@Injectable()
export class SuccessInterceptor implements NestInterceptor {
	intercept<T = any>(
		context: ExecutionContext,
		next: CallHandler<T>,
	): Observable<ISuccessResponse<T>> {
		const request: Request = context.switchToHttp().getRequest();
		const response: Response = context.switchToHttp().getResponse();

		return next.handle().pipe(
			catchError((err) => {
				throw err;
			}),
			map((data: T) => {
				let parsedData = 'N/A' as unknown as T;
				if (data) {
					parsedData = data;
				}
				if (
					data &&
					typeof data === 'object' &&
					'results' in data &&
					(data as { results?: unknown }).results
				) {
					parsedData = (data as { results: unknown }).results as T;
				}
				return {
					success: true,
					statusCode: response.statusCode,
					path: request.url,
					method: request.method,
					data: parsedData,
					metaData:
						data && typeof data === 'object' && 'metaData' in data
							? (((data as { metaData?: unknown }).metaData ??
									null) as IMetadata | null)
							: null,
					timestamp: new Date().toISOString(),
					version: 'v3',
				};
			}),
		);
	}
}
