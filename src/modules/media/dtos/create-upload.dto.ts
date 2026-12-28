import { createZodDto } from 'nestjs-zod';
import { CreateUploadSchema } from '../schemas/create-upload.schema.js';

export class CreateUploadDto extends createZodDto(CreateUploadSchema) {}
