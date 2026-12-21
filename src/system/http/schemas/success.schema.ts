import { z } from 'zod';
import { MetadataSchema, type IMetadata } from './metadata.schema.js';

export const SuccessResponseSchema = <T extends z.ZodType>(payloadSchema: T) =>
	z.object({
		success: z.boolean(),
		statusCode: z.number(),
		path: z.string(),
		method: z.string(),
		data: payloadSchema,
		metaData: MetadataSchema,
		timestamp: z.iso.datetime(),
		version: z.literal('v3'),
	});
export type ISuccessResponse<T> = {
	success: boolean;
	statusCode: number;
	path: string;
	method: string;
	data: T;
	metaData?: IMetadata;
	timestamp: string;
	version: 'v3';
};
