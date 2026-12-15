// src/system/system.module.ts
import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

// Asynchronous Local Storage
import { AlsService } from './als/als.service.js';
// Logs
import { LoggerConfigService } from './logger/logger-config/logger-config.service.js';
import {
	winstonLoggerFactory,
	WINSTON_LOGGER,
} from './logger/logger-factory/winston-logger.factory.js';
import { LoggingInterceptor } from './logger/logging-interceptor/logging.interceptor.js';
import { WinstonLoggerService } from './logger/logger-service/winston-logger.service.js';
// Metrics
import { MetricsController } from './metrics/metrics.controller.js';
// Database
import { DatabaseModule } from './database/database.module.js';
// HTTP formatters
import { GlobalExceptionFilter } from './http/filters/global-exception/global-exception.filter.js';
import { SuccessInterceptor } from './http/interceptors/success/success.interceptor.js';
// Event Bus
import { EventBusModule } from './eventbus/eventbus.module.js';
// Job Dispatcher
import { JobDispatcherModule } from './jobdispatcher/jobdispatcher.module.js';
// URLs
import { UrlsService } from './urls/urls.service.js';

@Global()
@Module({
	imports: [
		ConfigModule,
		ScheduleModule,
		DatabaseModule,
		EventBusModule,
		JobDispatcherModule,
	],
	providers: [
		// Logging
		LoggerConfigService,
		winstonLoggerFactory,
		WinstonLoggerService,
		LoggingInterceptor,
		// Asynchronous Local Storage
		AlsService,
		// Http responses
		{
			provide: APP_FILTER,
			useClass: GlobalExceptionFilter,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: SuccessInterceptor,
		},
		UrlsService,
	],
	controllers: [MetricsController],
	exports: [
		WINSTON_LOGGER,
		AlsService,
		WinstonLoggerService,
		DatabaseModule,
		EventBusModule,
		JobDispatcherModule,
		UrlsService,
	],
})
export class SystemModule {}
