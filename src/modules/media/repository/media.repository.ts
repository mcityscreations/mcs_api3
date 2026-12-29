import { Injectable } from '@nestjs/common';
import { PostgreSQLService } from '../../../system/database/postgresql/postgresql.service.js';
import type { ICreateUpload } from '../schemas/create-upload.schema.js';

export interface UploadRecord {
	uploadId: string;
	username: string;
	request: ICreateUpload;
	snapshotKey: string | null;
	status: 'pending' | 'queued';
}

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
	): Promise<UploadRecord | undefined> {
		const rows = await this.db.execute<UploadRecord>(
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
}
