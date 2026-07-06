"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeOrmConfig = void 0;
const review_entity_1 = require("../modules/reviews/entities/review.entity");
const report_entity_1 = require("../modules/reports/entities/report.entity");
exports.typeOrmConfig = {
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'velo_user',
    password: process.env.DB_PASSWORD || 'velo_pass',
    database: process.env.DB_NAME || 'velo_reviews',
    entities: [review_entity_1.Review, report_entity_1.Report],
    synchronize: true,
};
//# sourceMappingURL=typeorm.config.js.map