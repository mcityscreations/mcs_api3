import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../../system/http/dtos/error-response.dto.js';

interface GetErrorResponse {
	status: number;
	description: string;
	code: string;
	message: string;
	correlationId: string;
}

const commonErrors: GetErrorResponse[] = [
	{
		status: 429,
		description: 'Too many requests',
		code: 'TOO_MANY_REQUESTS',
		message: 'Too many requests',
		correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
	},
	{
		status: 500,
		description: 'An unexpected server error occurred',
		code: 'INTERNAL_SERVER_ERROR',
		message: 'An unexpected server error occurred',
		correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
	},
];

export function ApiGetErrorResponses(
	path: string,
	additionalErrors: GetErrorResponse[] = [],
) {
	return applyDecorators(
		...[...additionalErrors, ...commonErrors].map(
			({ status, description, code, message, correlationId }) =>
				ApiResponse({
					status,
					description,
					type: ErrorResponseDto.Output,
					example: {
						success: false,
						statusCode: status,
						code,
						message,
						correlationId,
						path,
						method: 'GET',
						timestamp: '2026-12-21T11:19:11.501Z',
						version: 'v3',
					},
				}),
		),
	);
}
