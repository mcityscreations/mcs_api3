import { Inject, Injectable, NotImplementedException } from '@nestjs/common';
// S3 client
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { S3_CLIENT, S3Client } from '../../s3-client/s3-client.service.js';
// System errors and utilities
import {
	BadRequestError,
	NotFoundError,
} from '../../../../system/errors/index.js';
import { createImageXmp } from '../../helpers/create-xmp.helper.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
// Repository and content services
import { MediaRepository } from '../../repository/media.repository.js';
import { ArtworksService } from '../../../content/artworks/services/artworks.service.js';

export interface ImageMetadata {
	title: string;
	author: string;
	copyright: string;
}

@Injectable()
export class ImagesService {
	constructor(
		private readonly mediaRepository: MediaRepository,
		private readonly artworksService: ArtworksService,
		private readonly logger: WinstonLoggerService,
		@Inject(S3_CLIENT) private readonly s3Client: S3Client,
	) {}
	public resizeImage(file: Buffer, metadata: ImageMetadata): Promise<Buffer> {
		const xmp = createImageXmp(metadata);
	}

	public async getImageMetadata(
		reference: string,
		username: string,
	): Promise<ImageMetadata | null> {
		// Retrieve the parent entity data associated with this image
		const uploadData = await this.mediaRepository.findUpload(
			reference,
			username,
		);
		// Initialize entity owner data with default values
		const entityOwnerData = {
			title: '',
			author: '',
			copyright: `© ${new Date().getFullYear()} All rights reserved.`,
		};
		// If the upload is associated with an artwork, fetch its details to populate entity owner data
		if (uploadData?.request.ownerType == 'artwork') {
			const artwork = await this.artworksService.findOne(
				uploadData?.request.reference,
				'en',
			);
			if (!artwork) {
				this.logger.error(
					`[Worker media.upload-image] Artwork with ID ${uploadData?.request.reference} not found for reference ${reference}.`,
				);
				// Do not retry this job as the artwork does not exist
				throw new NotFoundError(
					`Artwork with ID ${uploadData?.request.reference} not found.`,
				);
			}
			entityOwnerData.title = artwork.title ?? '';
			entityOwnerData.author = artwork.artist.name ?? '';
		}
		return entityOwnerData;
	}

	public async getImageBuffer(
		uploadId: string,
		objectKey: string,
	): Promise<Buffer | null> {
		const { client, bucket } = this.s3Client.initialize();
		const uploadData = await this.mediaRepository.findUpload(
			uploadId,
			objectKey,
		);
		if (!uploadData) {
			throw new NotFoundError(`Upload data with ID ${uploadId} not found.`);
		}
		const object = await client.send(
			new GetObjectCommand({ Bucket: bucket, Key: objectKey }),
		);

		if (!object.Body) {
			throw new Error('The uploaded image has no body.');
		}

		const buffer = Buffer.from(await object.Body.transformToByteArray());
		return buffer;
	}
}
