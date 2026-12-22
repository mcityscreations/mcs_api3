import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { DateToISOStringSchema } from '../../../../common/schemas/dates.schema.js';
import { ImageSchema } from '../../../../common/schemas/image.schema.js';
import { VideoSchema } from '../../../../common/schemas/video.schema.js';
import { SuccessResponseSchema } from '../../../../system/http/schemas/success.schema.js';
import { ReadArtworkSchema } from '../schemas/read-artwork.schema.js';

const MediaResponseSchema = z.discriminatedUnion('type', [
	ImageSchema.extend({
		createdAt: DateToISOStringSchema,
		updatedAt: DateToISOStringSchema,
	}),
	VideoSchema.extend({
		createdAt: DateToISOStringSchema,
		updatedAt: DateToISOStringSchema,
	}),
]);

const ReadArtworkResponseSchema = ReadArtworkSchema.extend({
	createdAt: DateToISOStringSchema,
	updatedAt: DateToISOStringSchema,
	medias: z.array(MediaResponseSchema).nullable().optional(),
});

export class FindOneArtworkResponseDto extends createZodDto(
	SuccessResponseSchema(ReadArtworkResponseSchema),
) {}
