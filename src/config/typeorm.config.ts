import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Review } from '../modules/reviews/entities/review.entity';
import { Report } from '../modules/reports/entities/report.entity';

export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'velo_user',
  password: process.env.DB_PASSWORD || 'velo_pass',
  database: process.env.DB_NAME || 'velo_reviews',
  entities: [Review, Report],
  synchronize: true, // For development only, use migrations in production
};
