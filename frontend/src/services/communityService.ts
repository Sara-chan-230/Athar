import { MOCK_COMMUNITY_POSTS } from "../data/mockCommunityPosts";
import { getAuthUser } from "./authService";
import { publicStorageUrl } from "./apiClient";
import {
  COMMUNITY_PAGE_SIZE,
  type CommunityFilters,
  type CommunityLikeState,
  type CommunityPost,
  type CommunityPostsPage,
} from "../types/community";

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ??
  "http://localhost:8000";

const LIKE_STORAGE_KEY = "athar.community.likes";

export class CommunityRequestError extends Error {
  code: "unauthenticated" | "not_found" | "network";

  constructor(message: string, code: CommunityRequestError["code"]) {
    super(message);
    this.name = "CommunityRequestError";
    this.code = code;
  }
}

/**
 * Public community journal.
 *
 * Mock mode (no VITE_API_URL) reads src/data/mockCommunityPosts.ts and
 * stores likes for the signed-in email in sessionStorage.
 *
 * When Laravel is ready, set VITE_API_URL. These functions call:
 *   GET    /api/community/posts?category=&search=&page=&per_page=
 *   GET    /api/community/posts/:id
 *   POST   /api/community/posts/:id/like
 *   DELETE /api/community/posts/:id/like
 *   GET    /api/community/posts/:id/likes
 * Paginated responses are expected as { data: CommunityPost[], meta }.
 * Like responses may be a post, { data: post }, or { likes_count, is_liked }.
 * Cookie sessions should include the Sanctum XSRF token when it is present.
 */

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function xsrfHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
  if (!match?.[1]) return {};
  return { "X-XSRF-TOKEN": decodeURIComponent(match[1]) };
}

function currentEmail(): string | null {
  const email = getAuthUser()?.email?.trim().toLowerCase();
  return email || null;
}

let likeIndexCache: Record<string, string[]> | null = null;

function readLikeIndex(): Record<string, string[]> {
  if (likeIndexCache) return likeIndexCache;
  if (typeof sessionStorage === "undefined") {
    likeIndexCache = {};
    return likeIndexCache;
  }
  try {
    const parsed = JSON.parse(sessionStorage.getItem(LIKE_STORAGE_KEY) || "{}") as Record<
      string,
      string[]
    >;
    likeIndexCache = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    likeIndexCache = {};
  }
  return likeIndexCache;
}

function writeLikeIndex(next: Record<string, string[]>) {
  likeIndexCache = next;
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(LIKE_STORAGE_KEY, JSON.stringify(next));
  }
}

function withLocalLikes(post: CommunityPost): CommunityPost {
  const email = currentEmail();
  const likers = readLikeIndex()[post.id] ?? [];
  return {
    ...post,
    likesCount: post.likesCount + likers.length,
    isLikedByCurrentUser: email ? likers.includes(email) : false,
  };
}

function likeStateFrom(post: CommunityPost): CommunityLikeState {
  return {
    postId: post.id,
    likesCount: post.likesCount,
    isLikedByCurrentUser: post.isLikedByCurrentUser,
  };
}

function assertPost(value: unknown): CommunityPost {
  if (!value || typeof value !== "object") {
    throw new CommunityRequestError("The community feed returned an unexpected post.", "network");
  }
  const post = value as Partial<CommunityPost>;
  if (!post.id || !post.title || !post.mediaType || !post.category) {
    throw new CommunityRequestError("The community feed returned an unexpected post.", "network");
  }
  return {
    id: String(post.id),
    title: String(post.title),
    content: String(post.content ?? ""),
    category: post.category,
    mediaType: post.mediaType,
    media: Array.isArray(post.media) ? post.media.map(String) : [],
    mediaAlts: Array.isArray(post.mediaAlts) ? post.mediaAlts.map(String) : [],
    videoPoster: post.videoPoster ? String(post.videoPoster) : null,
    author: {
      name: post.author?.name || "Athar Team",
      role: post.author?.role || "Official desk",
      avatar: post.author?.avatar ? publicStorageUrl(String(post.author.avatar)) : undefined,
    },
    publishedAt: String(post.publishedAt ?? new Date().toISOString()),
    likesCount: Number(post.likesCount ?? 0),
    isLikedByCurrentUser: Boolean(post.isLikedByCurrentUser),
    status: post.status === "draft" ? "draft" : "published",
    comments: Array.isArray((post as { comments?: unknown[] }).comments)
      ? (post as { comments: Array<{ id: string | number; author?: string; avatar?: string | null; content?: string; createdAt?: string }> }).comments.map((c) => ({
          id: String(c.id),
          author: String(c.author ?? "Community member"),
          avatar: c.avatar ? publicStorageUrl(c.avatar) : undefined,
          content: String(c.content ?? ""),
          createdAt: c.createdAt,
        }))
      : [],
  };
}

function parsePage(body: unknown): CommunityPostsPage {
  if (!body || typeof body !== "object") {
    throw new CommunityRequestError("The community feed could not be read.", "network");
  }
  const record = body as {
    data?: unknown;
    meta?: {
      current_page?: number;
      per_page?: number;
      total?: number;
      last_page?: number;
    };
  };
  const rows = Array.isArray(record.data) ? record.data : [];
  const posts = rows.map(assertPost).filter((post) => post.status === "published");
  const page = record.meta?.current_page ?? 1;
  const pageSize = record.meta?.per_page ?? COMMUNITY_PAGE_SIZE;
  const total = record.meta?.total ?? posts.length;
  const lastPage = record.meta?.last_page ?? page;
  return {
    posts,
    page,
    pageSize,
    total,
    hasMore: page < lastPage,
  };
}

function parseLikeState(body: unknown, postId: string): CommunityLikeState {
  const payload =
    body && typeof body === "object" && "data" in body && !Array.isArray((body as { data: unknown }).data)
      ? (body as { data: unknown }).data
      : body;

  if (payload && typeof payload === "object") {
    const record = payload as Partial<CommunityPost> & {
      likes_count?: number;
      is_liked?: boolean;
      post_id?: string;
    };
    if (record.title && record.mediaType) {
      const post = assertPost(record);
      return likeStateFrom(post);
    }
    if ("likes_count" in record || "likesCount" in record) {
      return {
        postId: String(record.post_id ?? record.id ?? postId),
        likesCount: Number(record.likes_count ?? record.likesCount ?? 0),
        isLikedByCurrentUser: Boolean(record.is_liked ?? record.isLikedByCurrentUser),
      };
    }
  }

  throw new CommunityRequestError("The like response could not be read.", "network");
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  if (init?.method && init.method !== "GET" && API_BASE_URL) {
    await fetch(`${API_BASE_URL}/sanctum/csrf-cookie`, { credentials: "include" }).catch(() => {});
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      ...init,
      headers: {
        Accept: "application/json",
        ...xsrfHeaders(),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new CommunityRequestError("The community feed is unavailable right now.", "network");
  }

  if (response.status === 401 || response.status === 419) {
    throw new CommunityRequestError("Sign in to participate in community updates.", "unauthenticated");
  }
  if (response.status === 404) {
    throw new CommunityRequestError("This update could not be found.", "not_found");
  }
  if (!response.ok) {
    throw new CommunityRequestError("The community feed could not be loaded.", "network");
  }
  return response.json().catch(() => ({}));
}

function publishedMockPosts(filters: CommunityFilters): CommunityPost[] {
  const category = filters.category ?? "all";
  const query = filters.search?.trim().toLowerCase() ?? "";

  return MOCK_COMMUNITY_POSTS.filter((post) => post.status === "published")
    .filter((post) => category === "all" || post.category === category)
    .filter((post) => {
      if (!query) return true;
      return (
        post.title.toLowerCase().includes(query) || post.content.toLowerCase().includes(query)
      );
    })
    .sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    );
}

function requireMockPost(postId: string): CommunityPost {
  const post = MOCK_COMMUNITY_POSTS.find(
    (item) => item.id === postId && item.status === "published",
  );
  if (!post) {
    throw new CommunityRequestError("This update could not be found.", "not_found");
  }
  return post;
}

export async function getPosts(
  filters: CommunityFilters = {},
  page = 1,
): Promise<CommunityPostsPage> {
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;

  if (API_BASE_URL) {
    const params = new URLSearchParams();
    if (filters.category && filters.category !== "all") params.set("category", filters.category);
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    params.set("page", String(safePage));
    params.set("per_page", String(COMMUNITY_PAGE_SIZE));
    const body = await request(`/api/community/posts?${params.toString()}`);
    return parsePage(body);
  }

  await wait(280);
  const matched = publishedMockPosts(filters);
  const start = (safePage - 1) * COMMUNITY_PAGE_SIZE;
  const slice = matched.slice(start, start + COMMUNITY_PAGE_SIZE).map(withLocalLikes);
  return {
    posts: slice,
    page: safePage,
    pageSize: COMMUNITY_PAGE_SIZE,
    total: matched.length,
    hasMore: start + COMMUNITY_PAGE_SIZE < matched.length,
  };
}

export async function getPostById(id: string): Promise<CommunityPost> {
  if (API_BASE_URL) {
    const body = await request(`/api/community/posts/${encodeURIComponent(id)}`);
    const payload =
      body && typeof body === "object" && "data" in body
        ? (body as { data: unknown }).data
        : body;
    const post = assertPost(payload);
    if (post.status !== "published") {
      throw new CommunityRequestError("This update could not be found.", "not_found");
    }
    return post;
  }

  await wait(160);
  return withLocalLikes(requireMockPost(id));
}

export async function likePost(postId: string): Promise<CommunityLikeState> {
  if (API_BASE_URL) {
    const body = await request(`/api/community/posts/${encodeURIComponent(postId)}/like`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    return parseLikeState(body, postId);
  }

  await wait(160);
  const email = currentEmail();
  if (!email) {
    throw new CommunityRequestError("Sign in to like an update.", "unauthenticated");
  }
  const post = requireMockPost(postId);
  const index = { ...readLikeIndex() };
  const likers = new Set(index[postId] ?? []);
  likers.add(email);
  index[postId] = [...likers];
  writeLikeIndex(index);
  return likeStateFrom(withLocalLikes(post));
}

export async function unlikePost(postId: string): Promise<CommunityLikeState> {
  if (API_BASE_URL) {
    const body = await request(`/api/community/posts/${encodeURIComponent(postId)}/like`, {
      method: "DELETE",
    });
    return parseLikeState(body, postId);
  }

  await wait(160);
  const email = currentEmail();
  if (!email) {
    throw new CommunityRequestError("Sign in to like an update.", "unauthenticated");
  }
  const post = requireMockPost(postId);
  const index = { ...readLikeIndex() };
  index[postId] = (index[postId] ?? []).filter((item) => item !== email);
  writeLikeIndex(index);
  return likeStateFrom(withLocalLikes(post));
}

export async function getPostLikes(postId: string): Promise<CommunityLikeState> {
  if (API_BASE_URL) {
    const body = await request(`/api/community/posts/${encodeURIComponent(postId)}/likes`);
    return parseLikeState(body, postId);
  }

  await wait(120);
  return likeStateFrom(withLocalLikes(requireMockPost(postId)));
}

export async function commentOnPost(
  postId: string,
  content: string,
): Promise<{ id: string; author: string; avatar?: string; content: string; createdAt: string }> {
  const user = getAuthUser();
  if (!user) {
    throw new CommunityRequestError("Sign in to post a comment.", "unauthenticated");
  }
  const body = (await request(`/api/community/posts/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  })) as { comment?: { id?: number | string; content?: string; created_at?: string } };
  return {
    id: String(body.comment?.id ?? Date.now()),
    author: user.full_name,
    avatar: publicStorageUrl(user.avatar_path),
    content: body.comment?.content ?? content,
    createdAt: body.comment?.created_at ?? new Date().toISOString(),
  };
}

export async function reportCommunityPost(postId: string, reason: string): Promise<void> {
  if (!getAuthUser()) {
    throw new CommunityRequestError("Sign in to submit a moderation report.", "unauthenticated");
  }
  await request(`/api/community/posts/${encodeURIComponent(postId)}/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
}
