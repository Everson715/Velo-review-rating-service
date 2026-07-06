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
var ReviewsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const review_entity_1 = require("./entities/review.entity");
const cache_manager_1 = require("@nestjs/cache-manager");
let ReviewsService = ReviewsService_1 = class ReviewsService {
    reviewRepository;
    cacheManager;
    logger = new common_1.Logger(ReviewsService_1.name);
    constructor(reviewRepository, cacheManager) {
        this.reviewRepository = reviewRepository;
        this.cacheManager = cacheManager;
    }
    async createReview(createReviewDto, raterId) {
        if (createReviewDto.rated_id === raterId) {
            throw new common_1.BadRequestException('Users cannot rate themselves (RN-001/RN-002)');
        }
        const review = this.reviewRepository.create({
            ...createReviewDto,
            rater_id: raterId,
        });
        const savedReview = await this.reviewRepository.save(review);
        await this.cacheManager.del(`rating_${createReviewDto.rated_id}`);
        this.logger.log(`Review created: ${savedReview.id} by rater: ${raterId} for rated: ${createReviewDto.rated_id}`);
        return savedReview;
    }
    async getReviewById(id) {
        const review = await this.reviewRepository.findOne({ where: { id } });
        if (!review) {
            throw new common_1.NotFoundException(`Review with ID ${id} not found`);
        }
        return review;
    }
    async getRating(userId) {
        const cacheKey = `rating_${userId}`;
        const cachedData = await this.cacheManager.get(cacheKey);
        if (cachedData) {
            return cachedData;
        }
        const { avg, count } = await this.reviewRepository
            .createQueryBuilder('review')
            .select('AVG(review.rating)', 'avg')
            .addSelect('COUNT(review.id)', 'count')
            .where('review.rated_id = :userId', { userId })
            .andWhere('review.status = :status', { status: review_entity_1.ReviewStatus.VISIBLE })
            .getRawOne();
        const result = {
            average_rating: avg ? parseFloat(Number(avg).toFixed(2)) : 0,
            total_reviews: count ? parseInt(count, 10) : 0,
        };
        await this.cacheManager.set(cacheKey, result);
        return result;
    }
    async getStats(userId) {
        const stats = await this.reviewRepository
            .createQueryBuilder('review')
            .select('review.rating', 'rating')
            .addSelect('COUNT(review.id)', 'count')
            .where('review.rated_id = :userId', { userId })
            .andWhere('review.status = :status', { status: review_entity_1.ReviewStatus.VISIBLE })
            .groupBy('review.rating')
            .getRawMany();
        const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        stats.forEach(stat => {
            distribution[stat.rating] = parseInt(stat.count, 10);
        });
        return distribution;
    }
};
exports.ReviewsService = ReviewsService;
exports.ReviewsService = ReviewsService = ReviewsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(review_entity_1.Review)),
    __param(1, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository, Object])
], ReviewsService);
//# sourceMappingURL=reviews.service.js.map