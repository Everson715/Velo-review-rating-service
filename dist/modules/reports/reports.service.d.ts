import { Repository, DataSource } from 'typeorm';
import { Report } from './entities/report.entity';
import { CreateReportDto } from './dto/create-report.dto';
export declare class ReportsService {
    private readonly reportRepository;
    private readonly dataSource;
    private readonly logger;
    constructor(reportRepository: Repository<Report>, dataSource: DataSource);
    createReport(reviewId: string, reporterId: string, createReportDto: CreateReportDto): Promise<Report>;
}
