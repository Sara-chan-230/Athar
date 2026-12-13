export type CommunityCategory =
  | "announcements"
  | "campaign_updates"
  | "volunteer_activities"
  | "success_stories"
  | "events";

export type CommunityMediaType = "text" | "image" | "gallery" | "video";

export type CommunityPostStatus = "published" | "draft";

export interface CommunityAuthor {
  name: string;
  role: string;
  avatar?: string;
}

export interface CommunityCommentItem {
  id: string;
  author: string;
  avatar?: string;
  content: string;
  createdAt?: string;
}

export interface CommunityPost {
  id: string;
  title: string;
  content: string;
  category: CommunityCategory;
  mediaType: CommunityMediaType;
  media: string[];
  mediaAlts: string[];
  videoPoster: string | null;
  author: CommunityAuthor;
  publishedAt: string;
  likesCount: number;
  isLikedByCurrentUser: boolean;
  status: CommunityPostStatus;
  comments?: CommunityCommentItem[];
}

export interface CommunityFilters {
  category?: CommunityCategory | "all";
  search?: string;
}

export interface CommunityPostsPage {
  posts: CommunityPost[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

export interface CommunityLikeState {
  postId: string;
  likesCount: number;
  isLikedByCurrentUser: boolean;
}

export const COMMUNITY_CATEGORY_LABELS: Record<CommunityCategory, string> = {
  announcements: "Announcements",
  campaign_updates: "Campaign Updates",
  volunteer_activities: "Volunteer Activities",
  success_stories: "Success Stories",
  events: "Events",
};

export const COMMUNITY_PAGE_SIZE = 4;
