import { Injectable, Logger } from '@nestjs/common';
import { PostgreSQLService } from '../system/database/postgresql/postgresql.service.js'; // ou votre client/service DB

@Injectable()
export class BackfillSeoArtworkService {
	private readonly logger = new Logger(BackfillSeoArtworkService.name);

	constructor(private readonly dataSource: PostgreSQLService

    ) {}

	async run(
		options: { dryRun?: boolean; batchSize?: number } = {},
	): Promise<void> {
		const dryRun = options.dryRun ?? false;
		const batchSize = options.batchSize ?? 500;

		this.logger.log(
			`Démarrage migration (dryRun=${dryRun}, batchSize=${batchSize})`,
		);

		let lastSubjectId = 0;
		let totalUpdated = 0;

		while (true) {
			const rows: Array<{
				id_subject: string;
				id_language: string;
				slug: string;
			}> = await this.dataSource.query(
				`
          SELECT id_subject, id_language, slug
          FROM seo.subject_metadata
          WHERE id_subject > $1
            AND relative_path = ''
          ORDER BY id_subject ASC
          LIMIT $2
          `,
				[lastSubjectId, batchSize],
			);

			if (rows.length === 0) {
				break;
			}

			if (!dryRun) {
				await this.dataSource.transaction(async (manager) => {
					for (const row of rows) {
						const normalizedPath = `/${row.id_language}/${row.slug.toLowerCase()}`;
						await manager.query(
							`
              UPDATE seo.subject_metadata
              SET relative_path = $1,
                  updated_at = now()
              WHERE id_subject = $2
                AND id_language = $3
              `,
							[normalizedPath, row.id_subject, row.id_language],
						);
					}
				});
			}

			totalUpdated += rows.length;
			lastSubjectId = Number(rows[rows.length - 1].id_subject);
			this.logger.log(
				`Traité ${totalUpdated} lignes (dernier id_subject=${lastSubjectId})`,
			);
		}

		this.logger.log(`Terminé : ${totalUpdated} lignes concernées.`);
	}
}
