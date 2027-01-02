import { Injectable } from '@nestjs/common';
import { PostgreSQLService } from '../../../system/database/postgresql/postgresql.service.js';
import type { ICreateUpload } from '../schemas/create-upload.schema.js';
import type { IUploadRecord } from '../schemas/upload-record.schema.js';
import type { ISaveImage } from '../schemas/save-image.schema.js';

@Injectable()
export class MediaRepository {
	constructor(private readonly db: PostgreSQLService) {}

	async createUpload(
		uploadId: string,
		username: string,
		request: ICreateUpload,
	): Promise<void> {
		await this.db.execute(
			`INSERT INTO media.upload (upload_id, username, request)
			 VALUES ($1, $2, $3::jsonb)`,
			[uploadId, username, JSON.stringify(request)],
		);
	}

	async findUpload(
		uploadId: string,
		username: string,
	): Promise<IUploadRecord | undefined> {
		const rows = await this.db.execute<IUploadRecord>(
			`SELECT upload_id AS "uploadId", username, request,
			        snapshot_key AS "snapshotKey", status
			   FROM media.upload WHERE upload_id = $1 AND username = $2`,
			[uploadId, username],
		);
		return rows[0];
	}

	async setSnapshot(uploadId: string, snapshotKey: string): Promise<void> {
		await this.db.execute(
			`UPDATE media.upload SET snapshot_key = $2
			  WHERE upload_id = $1 AND snapshot_key IS NULL`,
			[uploadId, snapshotKey],
		);
	}

	async markQueued(uploadId: string): Promise<void> {
		await this.db.execute(
			`UPDATE media.upload SET status = 'queued' WHERE upload_id = $1`,
			[uploadId],
		);
	}

	async saveImage(payload: ISaveImage): Promise<void> {
		const query = `
		WITH new_media AS (
			INSERT INTO media.asset (id_public, id_media_type, mime_type, owner_type, reference, version)
			VALUES ($1, (SELECT mt.id_media_type FROM media.type mt WHERE mt.title = $2), $3, $4, $5, $6)
			RETURNING id_media
		),
		inserted_captions AS (
			INSERT INTO media.asset_caption (id_media, id_language, caption)
			SELECT
				nm.id_media,
				l.id_language,
				captions.value
			FROM new_media nm
			CROSS JOIN jsonb_to_recordset(COALESCE($7::jsonb, '[]'::jsonb)) AS captions(
				"idLanguage" varchar(2),
				value text
			)
			JOIN taxonomy.language l
				ON l.slug = captions."idLanguage"
			RETURNING id_media
		),
		inserted_variants AS (
			INSERT INTO media.image_variant (id_media, id_image_size, width, height, file_size, storage_key)
			SELECT
				nm.id_media,
				isize.id_image_size,
				iv.width,
				iv.height,
				iv.fileSize,
				iv.storageKey
			FROM new_media nm
			CROSS JOIN jsonb_to_recordset(COALESCE($8::jsonb, '[]'::jsonb)) AS iv(
				"imageSizeCode" varchar(36),
				width int,
				height int,
				fileSize int,
				storageKey text
			)
			JOIN media.image_size isize
				ON isize.code = iv."imageSizeCode"::text
			RETURNING id_media
		)
		SELECT 1;
		`;

		await this.db.execute(query, [
			payload.idMedia,
			payload.mediaType,
			payload.mimeType,
			payload.ownerType,
			payload.reference,
			payload.version,
			JSON.stringify(payload.captions ?? []),
			JSON.stringify(payload.variants ?? []),
		]);
	}
}
