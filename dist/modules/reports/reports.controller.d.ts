import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    createReport(reviewId: string, createReportDto: CreateReportDto, user: any): Promise<import("./entities/report.entity").Report>;
}
