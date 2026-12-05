import { Controller, Post, Get, Body, Param, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/user.decorator';

@Controller('reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @Roles('PASSENGER', 'DRIVER')
  create(@Body() createReviewDto: CreateReviewDto, @CurrentUser() user: any) {
    return this.reviewsService.createReview(createReviewDto, user.id);
  }

  @Get('drivers/:driver_id/rating')
  getDriverRating(@Param('driver_id', new ParseUUIDPipe()) driverId: string) {
    return this.reviewsService.getRating(driverId);
  }

  @Get('passengers/:passenger_id/rating')
  getPassengerRating(@Param('passenger_id', new ParseUUIDPipe()) passengerId: string) {
    return this.reviewsService.getRating(passengerId);
  }

  @Get('stats/drivers/:driver_id')
  getDriverStats(@Param('driver_id', new ParseUUIDPipe()) driverId: string) {
    return this.reviewsService.getStats(driverId);
  }

  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.reviewsService.getReviewById(id);
  }
}
