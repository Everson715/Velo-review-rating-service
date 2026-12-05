import { CacheModuleAsyncOptions } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';

export const cacheConfig: CacheModuleAsyncOptions = {
  isGlobal: true,
  useFactory: async () => {
    if (process.env.REDIS_HOST) {
      return {
        store: await redisStore({
          socket: {
            host: process.env.REDIS_HOST,
            port: parseInt(process.env.REDIS_PORT || '6379', 10),
          },
          ttl: 60000,
        }),
      };
    }

    // Cache em memória isolado por serviço (sem compartilhar Redis de telemetria)
    return {
      ttl: 60000,
    };
  },
};
