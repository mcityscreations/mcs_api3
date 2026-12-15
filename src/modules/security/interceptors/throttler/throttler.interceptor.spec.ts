import { ThrottlerInterceptor } from './throttler.interceptor.js';
import { RedisService } from '../../../../system/database/redis/redis.service.js';

describe('ThrottlerInterceptor', () => {
	const redisService = Object.create(RedisService.prototype) as RedisService;
	it('should be defined', () => {
		expect(new ThrottlerInterceptor(redisService)).toBeDefined();
	});
});
