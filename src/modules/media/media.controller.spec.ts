import { ForbiddenException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { MediaController } from './media.controller.js';
import { MediaService } from './services/media.service.js';
import { MandatoryAuthGuard } from '../security/guards/mandatory-auth/mandatory-auth.guard.js';
import type { CreateUploadDto } from './dtos/create-upload.dto.js';

const upload: CreateUploadDto = {
	fileType: 'image',
	reference: 'artwork-1',
	ownerType: 'artwork',
	filename: 'painting.jpg',
	mimeType: 'image/jpeg',
	size: 1024,
	caption: { idLanguage: 'fr', value: 'Painting' },
};

describe('MediaController', () => {
	const service = {
		createUpload: jest.fn(),
		completeUpload: jest.fn(),
	};
	let controller: MediaController;

	beforeEach(async () => {
		service.createUpload.mockReset();
		service.completeUpload.mockReset();
		const module = await Test.createTestingModule({
			controllers: [MediaController],
			providers: [{ provide: MediaService, useValue: service }],
		})
			.overrideGuard(MandatoryAuthGuard)
			.useValue({ canActivate: () => true })
			.compile();
		controller = module.get(MediaController);
	});

	it.each(['ADMIN', 'ARTIST'] as const)(
		'allows the %s role to request an upload',
		async (role) => {
			await controller.createUpload(upload, 'user', role);
			expect(service.createUpload).toHaveBeenCalledWith(upload, 'user');
		},
	);

	it.each(['VISITOR', 'PROVIDER'] as const)(
		'denies the %s role an upload URL',
		(role) => {
			expect(() => controller.createUpload(upload, 'user', role)).toThrow(
				ForbiddenException,
			);
			expect(service.createUpload).not.toHaveBeenCalled();
		},
	);

	it('passes the upload and authenticated user to completion', async () => {
		await controller.completeUpload('upload-id', 'user', 'ARTIST');
		expect(service.completeUpload).toHaveBeenCalledWith('upload-id', 'user');
	});

	it('denies completion for unauthorized roles', () => {
		expect(() =>
			controller.completeUpload('upload-id', 'user', 'VISITOR'),
		).toThrow(ForbiddenException);
		expect(service.completeUpload).not.toHaveBeenCalled();
	});
});
