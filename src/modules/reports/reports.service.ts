import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Report } from './entities/report.entity';
import { CreateReportDto } from './dto/create-report.dto';
import { Review, ReviewStatus } from '../reviews/entities/review.entity';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectRepository(Report)
    private readonly reportRepository: Repository<Report>,
    private readonly dataSource: DataSource,
  ) {}

  async createReport(reviewId: string, reporterId: string, createReportDto: CreateReportDto): Promise<Report> {
    const queryRunner = this.dataSource.createQueryRunner();
    
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const review = await queryRunner.manager.findOne(Review, { where: { id: reviewId } });
      
      if (!review) {
        throw new NotFoundException(`Review with ID ${reviewId} not found`);
      }

      if (review.rated_id !== reporterId) {
        throw new BadRequestException('Only the rated user can report a review');
      }

      if (review.status === ReviewStatus.UNDER_REVIEW) {
        throw new BadRequestException('Review is already under review');
      }

      // Update review status
      review.status = ReviewStatus.UNDER_REVIEW;
      await queryRunner.manager.save(review);

      // Create report
      const report = this.reportRepository.create({
        review_id: reviewId,
        reporter_id: reporterId,
        reason: createReportDto.reason,
      });

      const savedReport = await queryRunner.manager.save(report);

      await queryRunner.commitTransaction();
      
      this.logger.log(`Report created: ${savedReport.id} for review: ${reviewId} by user: ${reporterId}`);
      
      // Cache invalidation would also happen here if needed, 
      // but getRating already filters out UNDER_REVIEW, 
      // so if we delete the cache key the next request will calculate without it.
      // Easiest is to emit an event or inject CacheManager here, but for simplicity, 
      // in a real app we'd use event emitters.
      
      return savedReport;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }
}
