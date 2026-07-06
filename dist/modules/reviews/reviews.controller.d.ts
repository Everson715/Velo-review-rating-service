import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
export declare class ReviewsController {
    private readonly reviewsService;
    constructor(reviewsService: ReviewsService);
    create(createReviewDto: CreateReviewDto, user: any): Promise<import("./entities/review.entity").Review>;
    findOne(id: string): Promise<import("./entities/review.entity").Review>;
    getDriverRating(driverId: string): Promise<{
        average_rating: number;
        total_reviews: number;
    }>;
    getPassengerRating(passengerId: string): Promise<{
        average_rating: number;
        total_reviews: number;
    }>;
    getDriverStats(driverId: string): Promise<any>;
}
