import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { catchError, Observable, map } from 'rxjs';

export interface IResponse<T> {
	success: boolean;
	statusCode: number;
	path: string;
	method: string;
	data: T;
	metaData?: Record<string, unknown> | null;
	timestamp: string;
	version: string;
}

@Injectable()
export class SuccessInterceptor implements NestInterceptor {
	intercept<T = any>(
		context: ExecutionContext,
		next: CallHandler<T>,
	): Observable<IResponse<T>> {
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
							? (((data as { metaData?: unknown }).metaData ?? null) as Record<
									string,
									unknown
								> | null)
							: null,
					timestamp: new Date().toISOString(),
					version: 'v3',
				};
			}),
		);
	}
}
