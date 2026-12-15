import { createZodDto } from 'nestjs-zod';
import { SearchParamsSchema } from '../schemas/search-params.schema.js';

export class SearchParamsDto extends createZodDto(SearchParamsSchema) {}
