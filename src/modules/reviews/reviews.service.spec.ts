import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ReviewsService } from './reviews.service';
import { Review } from './entities/review.entity';

describe('ReviewsService', () => {
  let service: ReviewsService;
  const mockRepo = {
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ id: 'rev-1', ...x })),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const mockCache = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: getRepositoryToken(Review), useValue: mockRepo },
        { provide: CACHE_MANAGER, useValue: mockCache },
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
  });

  it('prevents users from rating themselves (RN-001/RN-002)', async () => {
    await expect(
      service.createReview(
        { trip_id: 't1', rated_id: 'user-1', rating: 5 },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates a review and invalidates rated user cache', async () => {
    const res = await service.createReview(
      { trip_id: 't1', rated_id: 'driver-1', rating: 5, comment: 'Top!' },
      'passenger-1',
    );
    expect(res.id).toBe('rev-1');
    expect(mockCache.del).toHaveBeenCalledWith('rating_driver-1');
  });
});
