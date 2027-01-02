import { Inject, Injectable } from '@nestjs/common';

// S3 client
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { S3_CLIENT, S3Client } from '../../s3-client/s3-client.service.js';
// Dependencies
import sharp from 'sharp';
// System errors and utilities
import {
	BadRequestError,
	NotFoundError,
	InternalError,
} from '../../../../system/errors/index.js';
import { getErrorMessage } from '../../../../common/utils/error.utils.js';
import { WinstonLoggerService } from '../../../../system/logger/logger-service/winston-logger.service.js';
// Repository and content services
import { MediaRepository } from '../../repository/media.repository.js';
import { ArtworksService } from '../../../content/artworks/services/artworks.service.js';
import type { ImageMetadata } from '../../schemas/image-metadata.schema.js';
// Types
import type { IUploadRecord } from '../../schemas/upload-record.schema.js';

@Injectable()
export class ImagesService {
	constructor(
		private readonly mediaRepository: MediaRepository,
		private readonly artworksService: ArtworksService,
		private readonly logger: WinstonLoggerService,
		@Inject(S3_CLIENT) private readonly s3Client: S3Client,
	) {}
	public async resizeImage(
		file: Buffer,
		xmpData: string,
	): Promise<
		Array<
			| { imageSize: 'sm'; buffer: Buffer<ArrayBuffer> }
			| { imageSize: 'md'; buffer: Buffer<ArrayBuffer> }
			| { imageSize: 'lg'; buffer: Buffer<ArrayBuffer> }
		>
	> {
		if (!file || !xmpData) {
			throw new BadRequestError('Invalid image file, dimensions, or XMP data.');
		}
		const lgVariant = await sharp(file)
			.resize({
				width: 1200,
				height: 1200,
				fit: 'inside',
				withoutEnlargement: true,
			})
			.withXmp(xmpData)
			.toBuffer();
		const mdVariant = await sharp(file)
			.resize({
				width: 800,
				height: 800,
				fit: 'inside',
				withoutEnlargement: true,
			})
			.withXmp(xmpData)
			.toBuffer();
		const smVariant = await sharp(file)
			.resize({
				width: 400,
				height: 400,
				fit: 'inside',
				withoutEnlargement: true,
			})
			.withXmp(xmpData)
			.toBuffer();

		return [
			{ imageSize: 'sm', buffer: smVariant },
			{ imageSize: 'md', buffer: mdVariant },
			{ imageSize: 'lg', buffer: lgVariant },
		];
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
		const entityOwnerData: ImageMetadata = {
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
		username: string,
	): Promise<Buffer | null> {
		const { client, bucket } = this.s3Client.initialize();
		const uploadData = await this.mediaRepository.findUpload(
			uploadId,
			username,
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

	public async saveImage(
		file: Buffer,
		imageSize: 'sm' | 'md' | 'lg',
		uploadData: IUploadRecord,
	): Promise<string> {
		const pathKey = `${uploadData.request.fileType}/${uploadData.request.ownerType}/${uploadData.request.reference}/${uploadData.uploadId}-${imageSize}.webp`;
		const fileWebP = await sharp(file).keepXmp().webp().toBuffer();
		const { client, bucket } = this.s3Client.initialize();
		try {
			const result = await client.send(
				new PutObjectCommand({
					Bucket: bucket,
					Key: pathKey,
					Body: fileWebP,
					ContentType: 'image/webp',
				}),
			);
			this.logger.log(
				`Successfully uploaded image ${pathKey} to S3: ${JSON.stringify(result)}`,
			);
		} catch (error: unknown) {
			this.logger.error(
				`Failed to upload image ${pathKey} to S3: ${getErrorMessage(error)}, ${error instanceof Error ? JSON.stringify(error.stack) : ''}`,
			);
			throw new InternalError(`Failed to upload image ${pathKey} to S3.`);
		}
		return pathKey;
	}
}
