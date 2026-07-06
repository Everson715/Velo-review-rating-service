export declare enum ReviewStatus {
    VISIBLE = "VISIBLE",
    HIDDEN = "HIDDEN",
    UNDER_REVIEW = "UNDER_REVIEW"
}
export declare class Review {
    id: string;
    trip_id: string;
    rater_id: string;
    rated_id: string;
    rating: number;
    comment: string;
    status: ReviewStatus;
    created_at: Date;
}
