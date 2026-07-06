import { Controller, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post(':review_id/report')
  createReport(
    @Param('review_id') reviewId: string,
    @Body() createReportDto: CreateReportDto,
    @CurrentUser() user: any,
  ) {
    return this.reportsService.createReport(reviewId, user.id, createReportDto);
  }
}
