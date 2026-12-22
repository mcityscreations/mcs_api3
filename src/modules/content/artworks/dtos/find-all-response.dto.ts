import { createZodDto } from 'nestjs-zod';
import { SuccessResponseSchema } from '../../../../system/http/schemas/success.schema.js';
import { SearchResultArraySchema } from '../../../../common/schemas/search-result.schema.js';

export class FindAllArtworksResponseDto extends createZodDto(
	SuccessResponseSchema(SearchResultArraySchema),
) {}
