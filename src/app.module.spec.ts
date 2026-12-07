import { INestApplication } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { BullBoardModule } from '@bull-board/nestjs';
import { Server } from 'node:http';
import request from 'supertest';
import { bullBoardOptions } from './app.module.js';

describe('Bull Board environment gate', () => {
	let app: INestApplication | undefined;

	afterEach(async () => {
		await app?.close();
		app = undefined;
	});

	async function startApp(nodeEnv: string | undefined) {
		const module = await Test.createTestingModule({
			imports: [
				BullBoardModule.forRootAsync({
					imports: [ConfigModule],
					inject: [ConfigService],
					useFactory: bullBoardOptions,
				}),
			],
		})
			.overrideProvider(ConfigService)
			.useValue({ get: () => nodeEnv })
			.compile();
		app = module.createNestApplication();
		await app.init();
		return app.getHttpServer() as Server;
	}

	it('exposes the dashboard and API in development', async () => {
		const server = await startApp('development');

		await request(server).get('/queues/').expect(200);
		await request(server).get('/queues/api/queues').expect(200);
	});

	it.each(['production', 'test', undefined])(
		'hides the dashboard and API when NODE_ENV is %s',
		async (nodeEnv) => {
			const server = await startApp(nodeEnv);

			await request(server).get('/queues').expect(404);
			await request(server).get('/queues/').expect(404);
			await request(server).get('/queues/api/queues').expect(404);
			await request(server).post('/queues/api/queues').expect(404);
		},
	);
});
