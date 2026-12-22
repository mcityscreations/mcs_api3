import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { corsFactory } from './modules/security/cors/cors.factory.js';
import { cleanupOpenApiDoc, ZodValidationPipe } from 'nestjs-zod';
import { WinstonLoggerService } from './system/logger/logger-service/winston-logger.service.js';

async function bootstrap() {
	// Starting application
	const app = await NestFactory.create(AppModule, {
		bufferLogs: true, // Keeps logs in buffer until a logger is set
	});

	const configService = app.get(ConfigService);

	// Generating CORS configuration from environment variables
	const corsConfig = corsFactory(configService);

	// Applying security middleware
	app.use(
		helmet({
			contentSecurityPolicy: {
				directives: {
					defaultSrc: ["'self'"],
					scriptSrc: ["'self'", "'unsafe-inline'"],
					styleSrc: ["'self'", "'unsafe-inline'"],
					imgSrc: ["'self'", 'data:', 'https:'],
					connectSrc: ["'self'", ...(corsConfig.origin as string[])],
				},
			},
		}),
	);
	// Middleware to parse cookies from incoming requests
	app.use(cookieParser());

	// Enabling CORS with custom configuration
	app.enableCors(corsConfig);

	// Retrieving Winston Logger instance
	const winstonLoggerService = app.get(WinstonLoggerService);

	// Replacing the default Logger with the custom Winston logger
	app.useLogger(winstonLoggerService);

	// Applying Zod validation pipe globally
	app.useGlobalPipes(new ZodValidationPipe());

	const swaggerConfig = new DocumentBuilder()
		.setTitle('McityS API')
		.setDescription('McityS API documentation')
		.setVersion('3.1.1')
		.addBearerAuth(
			{ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
			'bearer',
		)
		.addCookieAuth('auth_token', { type: 'apiKey', in: 'cookie' }, 'auth_token')
		.build();
	const openApiDocument = SwaggerModule.createDocument(app, swaggerConfig);
	SwaggerModule.setup('docs', app, cleanupOpenApiDoc(openApiDocument));

	await app.listen(process.env.PORT ?? 4000, '0.0.0.0');
}
try {
	await bootstrap();
} catch (error) {
	// Using the console logger as Winston may not be instantiated at this stage
	console.error(
		"Erreur irrécupérable lors du démarrage de l'application:",
		error,
	);
	// Exiting Node.js process
	process.exit(1);
}
