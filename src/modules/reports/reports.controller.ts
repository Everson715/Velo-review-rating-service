import { Controller, Post, Patch, Param, Body, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { ResolveReportDto } from './dto/resolve-report.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/user.decorator';

@Controller('reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post(':review_id/report')
  @Roles('PASSENGER', 'DRIVER')
  createReport(
    @Param('review_id', new ParseUUIDPipe()) reviewId: string,
    @Body() createReportDto: CreateReportDto,
    @CurrentUser() user: any,
  ) {
    return this.reportsService.createReport(reviewId, user.id, createReportDto);
  }

  @Patch('reports/:report_id/resolve')
  @Roles('ADMIN')
  resolveReport(
    @Param('report_id', new ParseUUIDPipe()) reportId: string,
    @Body() dto: ResolveReportDto,
  ) {
    return this.reportsService.resolveReport(reportId, dto.moderator_note, dto.hide_review);
  }
}
