import { Injectable, Logger } from '@nestjs/common';
import { ICreateSeoEntity } from '../modules/content/seo/schemas/seo-create-entity.schema.js';
import { PostgreSQLService } from '../system/database/postgresql/postgresql.service.js'; // ou votre client/service DB
import { SeoService } from '../modules/content/seo/services/seo.service.js';
import { decodeHTML } from 'entities';

@Injectable()
export class BackfillSeoArtworkService {
	private readonly logger = new Logger(BackfillSeoArtworkService.name);

	constructor(
		private readonly dataSource: PostgreSQLService,
		private readonly seoService: SeoService,
	) {}

	/**
	 * 
	 * @tutorial
	 *  # 1. Simulation without writing (recommended before actual execution)
		npm run migrate:data -- backfill-seo --dry-run

		# 2. Real execution
		npm run migrate:data -- backfill-seo
	 */
	async run(
		options: { dryRun?: boolean; batchSize?: number } = {},
	): Promise<void> {
		const dryRun = options.dryRun ?? false;
		const batchSize = options.batchSize ?? 500;

		this.logger.log(
			`Démarrage migration (dryRun=${dryRun}, batchSize=${batchSize})`,
		);

		let lastArtworkId = 0;
		let totalUpdated = 0;

		while (true) {
			const rows: Array<{
				idArtwork: number;
				idPublic: string;
				idLanguage: string;
				title: string;
				description: string;
			}> = await this.dataSource.execute(
				`
					SELECT
						cai18n.id_language AS "idLanguage",
						cai18n.title AS "title",
						cai18n.description AS "description",
						ca.id_artwork AS "idArtwork",
						ca.id_public AS "idPublic"
					FROM content.artwork_i18n cai18n
					LEFT JOIN content.artwork ca ON ca.id_artwork = cai18n.id_artwork
					WHERE cai18n.id_artwork > $1 AND cai18n.id_language = $2
					ORDER BY cai18n.id_artwork
					LIMIT $3
          		`,
				[lastArtworkId, 'fr', batchSize],
				'standard',
			);

			if (rows.length === 0) {
				break;
			}

			if (!dryRun) {
				for (const row of rows) {
					const payload: ICreateSeoEntity = {
						idEntity: row.idPublic,
						entityType: 'artwork',
						idLanguage: row.idLanguage,
						title: decodeHTML(row.title),
						description: decodeHTML(row.description),
					};
					await this.seoService.addSeoEntity(payload);
				}
			}

			totalUpdated += rows.length;
			lastArtworkId = Number(rows[rows.length - 1].idArtwork);
			this.logger.log(
				`Traité ${totalUpdated} lignes (dernier id_artwork=${lastArtworkId})`,
			);
		}

		this.logger.log(`Terminé : ${totalUpdated} lignes concernées.`);
	}
}
