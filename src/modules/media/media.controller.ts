import {
	Body,
	Controller,
	ForbiddenException,
	Header,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Post,
	UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiCreatedResponse } from '@nestjs/swagger';
import { MandatoryAuthGuard } from '../security/guards/mandatory-auth/mandatory-auth.guard.js';
import { GetUser } from '../../common/decorators/get-user.decorator.js';
import type { UserRole } from '../identity/roles/interfaces/roles.interface.js';
import { CreateUploadDto } from './dtos/create-upload.dto.js';
import { CreateUploadResponseDto } from './dtos/create-upload-response.dto.js';
import { MediaService } from './services/media.service.js';

@Controller('media')
export class MediaController {
	constructor(private readonly mediaService: MediaService) {}

	@ApiOperation({
		summary: 'Delivers a pre-signed upload URL for media files',
	})
	@ApiCreatedResponse({
		description: 'Delivers a pre-signed upload URL for media files',
		type: CreateUploadResponseDto,
		example: {
			uploadId: 'internal-id',
			uploadUrl: 'https://...url-presigned...',
			method: 'PUT',
			headers: {
				'Content-Type': 'image/jpeg',
			},
			expiresIn: 300,
		},
	})
	@Post('uploads')
	@UseGuards(MandatoryAuthGuard)
	@Header('Cache-Control', 'no-store')
	createUpload(
		@Body() dto: CreateUploadDto,
		@GetUser('username') username: string,
		@GetUser('role') role: UserRole,
	) {
		if (role !== 'ADMIN' && role !== 'ARTIST') {
			throw new ForbiddenException('You are not allowed to upload media.');
		}
		return this.mediaService.createUpload(dto, username);
	}

	@ApiOperation({
		summary:
			'Webhook to be called when the client completes the upload on the remote server',
	})
	@Post('uploads/:uploadId/complete')
	@UseGuards(MandatoryAuthGuard)
	@HttpCode(202)
	completeUpload(
		@Param('uploadId', ParseUUIDPipe) uploadId: string,
		@GetUser('username') username: string,
		@GetUser('role') role: UserRole,
	) {
		if (role !== 'ADMIN' && role !== 'ARTIST') {
			throw new ForbiddenException('You are not allowed to upload media.');
		}
		return this.mediaService.completeUpload(uploadId, username);
	}
}
