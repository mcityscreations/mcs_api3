import { describe, expect, it, jest } from '@jest/globals';

describe('migration CLI', () => {
	it('reports application startup failures and exits with an error', async () => {
		const startupError = new Error('Application startup failed');
		const exitError = new Error('process.exit called');
		const log = jest.spyOn(console, 'error').mockImplementation(() => {});
		const exit = jest.spyOn(process, 'exit').mockImplementation(() => {
			throw exitError;
		});

		jest.unstable_mockModule('@nestjs/core', () => ({
			NestFactory: {
				createApplicationContext: jest
					.fn<() => Promise<never>>()
					.mockRejectedValue(startupError),
			},
		}));
		jest.unstable_mockModule('../app.module.js', () => ({
			AppModule: class AppModule {},
		}));
		jest.unstable_mockModule(
			'../migrations-data/backfill-seo-slugs.service.js',
			() => ({
				BackfillSeoArtworkService: class BackfillSeoArtworkService {},
			}),
		);

		try {
			await expect(import('./migrate-data.js')).rejects.toBe(exitError);
			expect(log).toHaveBeenCalledWith(
				'Échec de la migration de données :',
				startupError,
			);
			expect(exit).toHaveBeenCalledWith(1);
		} finally {
			log.mockRestore();
			exit.mockRestore();
		}
	});
});
