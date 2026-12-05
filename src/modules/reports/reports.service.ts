import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Report, ReportStatus } from './entities/report.entity';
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

  async createReport(
    reviewId: string,
    reporterId: string,
    createReportDto: CreateReportDto,
  ): Promise<Report> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const review = await queryRunner.manager.findOne(Review, { where: { id: reviewId } });

      if (!review) {
        throw new NotFoundException(`Review with ID ${reviewId} not found`);
      }

      if (review.rated_id !== reporterId) {
        throw new ForbiddenException('IDOR: Only the rated user can report a review');
      }

      if (review.status === ReviewStatus.UNDER_REVIEW) {
        throw new BadRequestException('Review is already under review');
      }

      review.status = ReviewStatus.UNDER_REVIEW;
      await queryRunner.manager.save(review);

      const report = this.reportRepository.create({
        review_id: reviewId,
        reporter_id: reporterId,
        reason: createReportDto.reason,
      });

      const savedReport = await queryRunner.manager.save(report);

      await queryRunner.commitTransaction();

      this.logger.log(
        `Report created: ${savedReport.id} for review: ${reviewId} by user: ${reporterId}`,
      );

      return savedReport;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async resolveReport(
    reportId: string,
    moderatorNote?: string,
    hideReview = true,
  ): Promise<Report> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const report = await queryRunner.manager.findOne(Report, { where: { id: reportId } });
      if (!report) {
        throw new NotFoundException(`Report with ID ${reportId} not found`);
      }

      report.status = ReportStatus.RESOLVED;
      if (moderatorNote) {
        report.moderator_note = moderatorNote;
      }
      await queryRunner.manager.save(report);

      const review = await queryRunner.manager.findOne(Review, {
        where: { id: report.review_id },
      });
      if (review) {
        review.status = hideReview ? ReviewStatus.HIDDEN : ReviewStatus.VISIBLE;
        await queryRunner.manager.save(review);
      }

      await queryRunner.commitTransaction();
      return report;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }
}
