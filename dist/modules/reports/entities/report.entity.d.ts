import { Review } from '../../reviews/entities/review.entity';
export declare enum ReportStatus {
    PENDING = "PENDING",
    RESOLVED = "RESOLVED"
}
export declare class Report {
    id: string;
    review_id: string;
    reporter_id: string;
    reason: string;
    status: ReportStatus;
    moderator_note: string;
    created_at: Date;
    review: Review;
}
