import {
	Body,
	Controller,
	Post,
	Get,
	Query,
	UseGuards,
	UseInterceptors,
	Param,
} from '@nestjs/common';
import {
	ApiOperation,
	ApiOkResponse,
	ApiBadRequestResponse,
	ApiUnauthorizedResponse,
	ApiNotFoundResponse,
	ApiTooManyRequestsResponse,
	ApiInternalServerErrorResponse,
	ApiCreatedResponse,
	ApiBearerAuth,
	ApiCookieAuth,
	ApiForbiddenResponse,
} from '@nestjs/swagger';
import { InternalError } from '../../../../system/errors/index.js';
import { ErrorResponseDto } from '../../../../system/http/dtos/error-response.dto.js';
import { MandatoryAuthGuard } from '../../../../modules/security/guards/mandatory-auth/mandatory-auth.guard.js';
import { ThrottlerInterceptor } from '../../../../modules/security/interceptors/throttler/throttler.interceptor.js';
import { GetUser } from '../../../../common/decorators/get-user.decorator.js';
import { ArtworksService } from '../services/artworks.service.js';
// DTOs
import { SearchParamsDto } from '../../../../common/dtos/search-params.dto.js';
import { FindAllArtworksResponseDto } from '../dtos/find-all-response.dto.js';
import { FindOneArtworkResponseDto } from '../dtos/find-one-response.dto.js';
import { CreateOneArtworkDto } from '../dtos/create-one.dto.js';
import { LanguageQueryDto } from '../../../../common/dtos/language.dto.js';
import { FindOneArtworkRequestDto } from '../dtos/find-one-request.dto.js';

@Controller('artworks')
export class ArtworksController {
	constructor(private readonly artworksService: ArtworksService) {}

	/**
	 * Adds an artwork
	 */
	@ApiOperation({ summary: 'Create a new artwork' })
	@ApiCreatedResponse({
		description:
			'When an artwork is successfully created, the response contains its reference (the business ID) and public ID',
		schema: {
			properties: {
				reference: {
					type: 'string',
					description: 'The business ID of the artwork',
				},
				idPublic: {
					type: 'string',
					description:
						'The public ID of the artwork used to communicate with external systems',
				},
			},
		},
	})
	@ApiBadRequestResponse({
		description: 'The artwork payload or referenced data is invalid',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 400,
			code: 'BAD_REQUEST',
			message: 'Invalid request',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks',
			method: 'POST',
			timestamp: '2026-12-21T11:01:51.876Z',
			version: 'v3',
		},
	})
	@ApiForbiddenResponse({
		description: 'The user does not have permission to perform this action',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 403,
			code: 'FORBIDDEN',
			message: 'You do not have permission to perform this action',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks',
			method: 'POST',
			timestamp: '2026-12-21T11:01:51.876Z',
			version: 'v3',
		},
	})
	@ApiUnauthorizedResponse({
		description: 'A valid authentication token is required',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 401,
			code: 'UNAUTHORIZED',
			message: 'A valid authentication token is required',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks',
			method: 'POST',
			timestamp: '2026-12-21T11:01:51.876Z',
			version: 'v3',
		},
	})
	@ApiNotFoundResponse({
		description:
			'A referenced artwork, category, technique, language, or keyword was not found',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 404,
			code: 'NOT_FOUND',
			message: 'The requested resource was not found',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks',
			method: 'POST',
			timestamp: '2026-12-21T11:01:51.876Z',
			version: 'v3',
		},
	})
	@ApiTooManyRequestsResponse({
		description: 'The request was throttled',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 429,
			code: 'TOO_MANY_REQUESTS',
			message: 'The request was throttled',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks',
			method: 'POST',
			timestamp: '2026-12-21T11:01:51.876Z',
			version: 'v3',
		},
	})
	@ApiInternalServerErrorResponse({
		description: 'An unexpected server error occurred',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 500,
			code: 'INTERNAL_SERVER_ERROR',
			message: 'An unexpected server error occurred',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks',
			method: 'POST',
			timestamp: '2026-12-21T11:01:51.876Z',
			version: 'v3',
		},
	})
	@ApiBearerAuth('bearer')
	@ApiCookieAuth('auth_token')
	@UseGuards(MandatoryAuthGuard)
	@UseInterceptors(ThrottlerInterceptor)
	@Post()
	async addArtwork(
		@GetUser('username') username: string,
		@Body() artworkPayload: CreateOneArtworkDto,
	) {
		const result = await this.artworksService.addArtwork(
			username,
			artworkPayload,
		);
		if (!result)
			throw new InternalError('[ Artworks Controller ] Failed to add artwork');
		return {
			reference: result.reference,
			idPublic: result.idPublic,
		};
	}

	/**
	 * Retrieves all artworks based on the provided search parameters
	 */
	@ApiOperation({
		summary: 'Get all artworks and filter them by search parameters',
	})
	@ApiOkResponse({
		description:
			'Returns a list of all artworks filtered by the search parameters',
		type: FindAllArtworksResponseDto.Output,
	})
	@ApiBadRequestResponse({
		description: 'Bad request due to invalid query parameters',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 400,
			code: 'BAD_REQUEST',
			message: 'Validation failed',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks?category=test',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiNotFoundResponse({
		description: 'The requested resource was not found',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 404,
			code: 'NOT_FOUND',
			message: '[ Artwork Service ] No artworks found',
			correlationId: '07086165-19bd-453c-8a45-286243741bbe',
			path: '/artworks?category=test',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiTooManyRequestsResponse({
		description: 'Too many requests',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 429,
			code: 'TOO_MANY_REQUESTS',
			message: 'Too many requests',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks?category=test',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiInternalServerErrorResponse({
		description: 'An unexpected server error occurred',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 500,
			code: 'INTERNAL_SERVER_ERROR',
			message: 'An unexpected server error occurred',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks?category=test',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@Get()
	getAllArtworks(@Query() params: SearchParamsDto) {
		return this.artworksService.findAll(params);
	}

	/**
	 * Get a single artwork by its ID
	 */
	@ApiOperation({ summary: 'Get a single artwork by ID' })
	@ApiOkResponse({
		description:
			'Returns the complete artwork details for the specified artwork ID',
		type: FindOneArtworkResponseDto.Output,
	})
	@ApiBadRequestResponse({
		description: 'Bad request due to invalid query parameters',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 400,
			code: 'BAD_REQUEST',
			message: 'Validation failed',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks/019b6bfc-b315-7537-8b9b-e558f3016f9e',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiNotFoundResponse({
		description: 'The requested resource was not found',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 404,
			code: 'NOT_FOUND',
			message: '[ Artwork Service ] No artworks found',
			correlationId: '07086165-19bd-453c-8a45-286243741bbe',
			path: '/artworks/019b6bfc-b315-7537-8b9b-e558f3016f9e',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiTooManyRequestsResponse({
		description: 'Too many requests',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 429,
			code: 'TOO_MANY_REQUESTS',
			message: 'Too many requests',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks/019b6bfc-b315-7537-8b9b-e558f3016f9e',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@ApiInternalServerErrorResponse({
		description: 'An unexpected server error occurred',
		type: ErrorResponseDto.Output,
		example: {
			success: false,
			statusCode: 500,
			code: 'INTERNAL_SERVER_ERROR',
			message: 'An unexpected server error occurred',
			correlationId: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
			path: '/artworks/019b6bfc-b315-7537-8b9b-e558f3016f9e',
			method: 'GET',
			timestamp: '2026-12-21T11:19:11.501Z',
			version: 'v3',
		},
	})
	@Get(':id')
	getArtwork(
		@Query() query: LanguageQueryDto,
		@Param() params: FindOneArtworkRequestDto,
	) {
		return this.artworksService.findOne(params.id, query.lang);
	}
}
