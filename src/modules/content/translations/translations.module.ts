import { Module } from '@nestjs/common';
import { TranslationsService } from './service/translations.service.js';
import { TranslationsRepository } from './repository/translations.repository.js';
import { TranslationsController } from './controller/translations.controller.js';

@Module({
	providers: [TranslationsService, TranslationsRepository],
	controllers: [TranslationsController],
})
export class TranslationsModule {}
