export type Platform = "instagram" | "tiktok" | "youtube";

interface ProfileReference {
  id: string | null;
  platformId: string | null;
  profileHandle: string;
}

export interface OrianeMedia {
  type: "image" | "video";
  duration: number | null;
  caption: string | null;
  onScreenText: string[] | null;
  transcript: string | null;
  transcriptSentimentPolarity: number | null;
  transcriptSentimentPolarityConfidence: number | null;
  tags: (ProfileReference & { positionX: number; positionY: number })[];
}

export interface OrianeContent {
  id: string;
  platformId: string;
  platform: Platform;
  profileId: string | null;
  profileHandle: string;
  profileDisplayName: string | null;
  profilePlatformId: string;
  profilePictureUrl: string | null;
  profileFollowersCount: number;
  profileBio: string | null;
  profileVerified: boolean;
  matchedQueries: string[];
  format: "image" | "video" | "carousel" | null;
  platformType: "image" | "carousel_album" | "reel" | "photo" | "video" | "short" | "live" | "post" | null;
  title: string | null;
  caption: string | null;
  thumbnailMediaId: string | null;
  thumbnailMediaUrl: string | null;
  publishedAt: string;
  viewsCount: number | null;
  likesCount: number | null;
  sharesCount: number | null;
  commentsCount: number;
  interactionsCount: number;
  engagementRatePerViews: number | null;
  engagementRatePerFollowers: number | null;
  viewsRatePerFollowers: number | null;
  mediaCount: number;
  media: OrianeMedia[];
  hashtags: string[];
  mentions: ProfileReference[];
  coAuthors: ProfileReference[];
  locationName: string | null;
  locationCity: string | null;
  locationCountry: string | null;
  locationCountryCode: string | null;
}

export interface OrianeSearchResponse {
  data: {
    results: OrianeContent[];
    aggregations: {
      totalViewsCount: number | null;
      averageViewsCount: number | null;
      totalLikesCount: number | null;
      averageLikesCount: number | null;
      totalInteractionsCount: number | null;
      averageInteractionsCount: number | null;
      averageEngagementRatePerViews: number | null;
      averageEngagementRatePerFollowers: number | null;
      averageViewsRatePerFollowers: number | null;
    };
  };
  metadata: {
    requestId: string;
    executionTime: number;
    timestamp: number;
    creditsConsumed?: number;
    pagination?: {
      offset: number;
      limit: number;
      totalCount: number;
      aiSearchAnchor?: string | null;
    };
  };
}

export interface NichePlan {
  productTerms: string[];
  nicheTerms: string[];
  nicheHashtags: string[];
  visualDescription: string;
}

export interface SearchPlan {
  niche?: NichePlan;
  category: string;
  audience: string;
  tone: string;
  spokenKeywords: string[];
  hashtags: string[];
  visualDescription: string;
  followerRange: { min: number; max: number };
}

export interface SearchFixture {
  storyline: string;
  plan: SearchPlan;
  search: OrianeSearchResponse;
}
