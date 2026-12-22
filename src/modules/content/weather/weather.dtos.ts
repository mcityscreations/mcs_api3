import { createZodDto } from 'nestjs-zod';
import { SuccessResponseSchema } from '../../../system/http/schemas/success.schema.js';
import { WeatherSchema } from './weather.schemas.js';

export class WeatherDto extends createZodDto(
	SuccessResponseSchema(WeatherSchema).omit({ metaData: true }),
) {}

export class WeatherArrayDto extends createZodDto(
	SuccessResponseSchema(WeatherSchema.array()).omit({ metaData: true }),
) {}
