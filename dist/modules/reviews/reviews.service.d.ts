import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import type { Cache } from 'cache-manager';
export declare class ReviewsService {
    private readonly reviewRepository;
    private cacheManager;
    private readonly logger;
    constructor(reviewRepository: Repository<Review>, cacheManager: Cache);
    createReview(createReviewDto: CreateReviewDto, raterId: string): Promise<Review>;
    getReviewById(id: string): Promise<Review>;
    getRating(userId: string): Promise<{
        average_rating: number;
        total_reviews: number;
    }>;
    getStats(userId: string): Promise<any>;
}
