import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  create(@Body() createReviewDto: CreateReviewDto, @CurrentUser() user: any) {
    return this.reviewsService.createReview(createReviewDto, user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reviewsService.getReviewById(id);
  }

  @Get('drivers/:driver_id/rating')
  getDriverRating(@Param('driver_id') driverId: string) {
    return this.reviewsService.getRating(driverId);
  }

  @Get('passengers/:passenger_id/rating')
  getPassengerRating(@Param('passenger_id') passengerId: string) {
    return this.reviewsService.getRating(passengerId);
  }

  @Get('stats/drivers/:driver_id')
  getDriverStats(@Param('driver_id') driverId: string) {
    return this.reviewsService.getStats(driverId);
  }
}
