import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';
import { Report } from './entities/report.entity';
import { ReviewsModule } from '../reviews/reviews.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Report]),
    ReviewsModule, // To access Review entity if needed or just use TypeORM
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
