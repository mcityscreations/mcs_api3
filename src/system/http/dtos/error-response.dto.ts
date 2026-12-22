import { createZodDto } from 'nestjs-zod';
import { ErrorResponseSchema } from '../schemas/error-response.schema.js';

export class ErrorResponseDto extends createZodDto(ErrorResponseSchema) {}
