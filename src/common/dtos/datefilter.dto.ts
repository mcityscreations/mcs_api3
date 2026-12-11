import { createZodDto } from 'nestjs-zod';
import { DateRangeFilterSchema } from '../schemas/dates.schema.js';

export class DateFilterDto extends createZodDto(DateRangeFilterSchema) {}
