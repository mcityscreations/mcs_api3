import {
	Module,
	NestModule,
	MiddlewareConsumer,
	RequestMethod,
} from '@nestjs/common';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import type { NextFunction, Request, Response } from 'express';

// Middlewares
import { CorrelationIdMiddleware } from './system/middlewares/correlation-id.middleware.js';

// Application modules
import { SystemModule } from './system/system.module.js';
import { CommonModule } from './common/common.module.js';
import { ContentModule } from './modules/content/content.module.js';
import { StoresModule } from './modules/stores/stores.module.js';
import { AccountingModule } from './modules/accounting/accounting.module.js';
import { MediaModule } from './modules/media/media.module.js';

const envFile = process.env.NODE_ENV === 'production' ? '.env.prod' : '.env';

export function bullBoardOptions(configService: ConfigService) {
	return {
		route: '/queues',
		adapter: ExpressAdapter,
		middleware: (_req: Request, res: Response, next: NextFunction) => {
			if (configService.get<string>('NODE_ENV') !== 'development') {
				res.sendStatus(404);
				return;
			}
			next();
		},
	};
}

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: envFile,
		}),
		ScheduleModule.forRoot(),
		ThrottlerModule.forRoot([
			{
				ttl: 60000, // Durée de la fenêtre en millisecondes (ex: 60 secondes)
				limit: 10, // Nombre maximum de requêtes par fenêtre
			},
		]),
		SystemModule,
		CommonModule,
		ContentModule,
		StoresModule,
		AccountingModule,
		BullBoardModule.forRootAsync({
			inject: [ConfigService],
			useFactory: bullBoardOptions,
		}),
		MediaModule,
	],
	controllers: [AppController],
	providers: [
		AppService,
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard, // Activates global rate limiting on all routes
		},
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer
			.apply(CorrelationIdMiddleware)
			.forRoutes({ path: '*', method: RequestMethod.ALL });
	}
}
