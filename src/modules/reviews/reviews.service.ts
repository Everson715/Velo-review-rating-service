import { Injectable, BadRequestException, NotFoundException, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review, ReviewStatus } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async createReview(createReviewDto: CreateReviewDto, raterId: string): Promise<Review> {
    if (createReviewDto.rated_id === raterId) {
      throw new BadRequestException('Users cannot rate themselves (RN-001/RN-002)');
    }

    // In a real microservice architecture, we would validate if the trip is completed
    // and if the rater and rated users were actually part of this trip by calling the trip service.
    // For this implementation, we proceed to save the review.

    const review = this.reviewRepository.create({
      ...createReviewDto,
      rater_id: raterId,
    });

    const savedReview = await this.reviewRepository.save(review);
    
    // Invalidate caches
    await this.cacheManager.del(`rating_${createReviewDto.rated_id}`);
    
    this.logger.log(`Review created: ${savedReview.id} by rater: ${raterId} for rated: ${createReviewDto.rated_id}`);
    return savedReview;
  }

  async getReviewById(id: string): Promise<Review> {
    const review = await this.reviewRepository.findOne({ where: { id } });
    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }
    return review;
  }

  async getRating(userId: string): Promise<{ average_rating: number; total_reviews: number }> {
    const cacheKey = `rating_${userId}`;
    const cachedData = await this.cacheManager.get<{ average_rating: number; total_reviews: number }>(cacheKey);

    if (cachedData) {
      return cachedData;
    }

    const { avg, count } = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avg')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.rated_id = :userId', { userId })
      .andWhere('review.status = :status', { status: ReviewStatus.VISIBLE })
      .getRawOne();

    const result = {
      average_rating: avg ? parseFloat(Number(avg).toFixed(2)) : 0,
      total_reviews: count ? parseInt(count, 10) : 0,
    };

    // Cache with short TTL (configured in CacheModule)
    await this.cacheManager.set(cacheKey, result);

    return result;
  }

  async getStats(userId: string): Promise<any> {
    const stats = await this.reviewRepository
      .createQueryBuilder('review')
      .select('review.rating', 'rating')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.rated_id = :userId', { userId })
      .andWhere('review.status = :status', { status: ReviewStatus.VISIBLE })
      .groupBy('review.rating')
      .getRawMany();

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    stats.forEach(stat => {
      distribution[stat.rating] = parseInt(stat.count, 10);
    });

    return distribution;
  }
}
