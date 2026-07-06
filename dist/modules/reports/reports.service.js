"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ReportsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const report_entity_1 = require("./entities/report.entity");
const review_entity_1 = require("../reviews/entities/review.entity");
let ReportsService = ReportsService_1 = class ReportsService {
    reportRepository;
    dataSource;
    logger = new common_1.Logger(ReportsService_1.name);
    constructor(reportRepository, dataSource) {
        this.reportRepository = reportRepository;
        this.dataSource = dataSource;
    }
    async createReport(reviewId, reporterId, createReportDto) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const review = await queryRunner.manager.findOne(review_entity_1.Review, { where: { id: reviewId } });
            if (!review) {
                throw new common_1.NotFoundException(`Review with ID ${reviewId} not found`);
            }
            if (review.rated_id !== reporterId) {
                throw new common_1.BadRequestException('Only the rated user can report a review');
            }
            if (review.status === review_entity_1.ReviewStatus.UNDER_REVIEW) {
                throw new common_1.BadRequestException('Review is already under review');
            }
            review.status = review_entity_1.ReviewStatus.UNDER_REVIEW;
            await queryRunner.manager.save(review);
            const report = this.reportRepository.create({
                review_id: reviewId,
                reporter_id: reporterId,
                reason: createReportDto.reason,
            });
            const savedReport = await queryRunner.manager.save(report);
            await queryRunner.commitTransaction();
            this.logger.log(`Report created: ${savedReport.id} for review: ${reviewId} by user: ${reporterId}`);
            return savedReport;
        }
        catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        }
        finally {
            await queryRunner.release();
        }
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = ReportsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(report_entity_1.Report)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.DataSource])
], ReportsService);
//# sourceMappingURL=reports.service.js.map