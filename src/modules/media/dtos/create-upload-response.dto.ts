import { createZodDto } from 'nestjs-zod';
import { CreateUploadResponseSchema } from '../schemas/create-upload-response.schema.js';

export class CreateUploadResponseDto extends createZodDto(
	CreateUploadResponseSchema,
) {}
