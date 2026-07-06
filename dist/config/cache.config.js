"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheConfig = void 0;
const cache_manager_redis_yet_1 = require("cache-manager-redis-yet");
exports.cacheConfig = {
    isGlobal: true,
    useFactory: async () => ({
        store: await (0, cache_manager_redis_yet_1.redisStore)({
            socket: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT || '6379', 10),
            },
            ttl: 60000,
        }),
    }),
};
//# sourceMappingURL=cache.config.js.map