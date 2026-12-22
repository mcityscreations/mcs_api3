import { z } from 'zod';

export const WeatherSchema = z.object({
	date: z.string(),
	pressure: z.number(),
	humidity: z.number(),
	temperature: z.number(),
	weather_score: z.number().optional(),
});

export type IWeatherData = z.infer<typeof WeatherSchema>;
