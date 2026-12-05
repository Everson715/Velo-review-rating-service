import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Review } from '../modules/reviews/entities/review.entity';
import { Report } from '../modules/reports/entities/report.entity';

export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'velo-postgres-reviews',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'velo_reviews_user',
  password: process.env.DB_PASSWORD || 'velo_reviews_pass',
  database: process.env.DB_NAME || process.env.DB_DATABASE || 'velo_reviews',
  entities: [Review, Report],
  synchronize: true,
};
