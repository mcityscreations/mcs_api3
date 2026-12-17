import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { BackfillSeoSlugsService } from '../migrations-data/backfill-seo-slugs.service.js';

async function bootstrap() {
	const args = process.argv.slice(2);
	const dryRun = args.includes('--dry-run');
	const command = args.find((arg) => !arg.startsWith('--'));

	const app = await NestFactory.createApplicationContext(AppModule, {
		logger: ['log', 'warn', 'error'],
		abortOnError: false,
	});

	try {
		switch (command) {
			case 'backfill-seo-slugs': {
				const service = app.get(BackfillSeoSlugsService);
				await service.run({ dryRun, batchSize: 500 });
				break;
			}
			default:
				throw new Error(
					`Commande inconnue : "${command ?? ''}". Usage : migrate:data <nom-script> [--dry-run]`,
				);
		}

		await app.close();
		process.exit(0);
	} catch (error) {
		console.error('Échec de la migration de données :', error);
		await app.close();
		process.exit(1);
	}
}

bootstrap();
