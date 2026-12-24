import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const FindOneArtworkRequestSchema = z.object({
	id: z.union([z.uuidv7(), z.string().regex(/^A[0-9]{4,6}$/)]),
});

export class FindOneArtworkRequestDto extends createZodDto(
	FindOneArtworkRequestSchema,
) {}
