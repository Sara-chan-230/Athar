<?php

namespace App\Services;

use App\Models\CommunityLike;
use App\Models\CommunityPost;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class CommunityService
{
    public function paginate(array $filters, int $perPage = 4): LengthAwarePaginator
    {
        $query = CommunityPost::query()
            ->with(['category', 'media', 'author', 'comments.author'])
            ->where('status', 'published');

        if (! empty($filters['category'])) {
            $query->whereHas('category', fn ($categories) => $categories->where('slug', $filters['category']));
        }
        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($posts) use ($search): void {
                $posts->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        return $query->latest('published_at')->paginate(min($perPage, 50));
    }

    public function publishedPost(CommunityPost $post): CommunityPost
    {
        if ($post->status !== 'published') {
            abort(404);
        }

        return $post->load(['category', 'media', 'author', 'comments.author']);
    }

    public function like(CommunityPost $post, User $user): array
    {
        CommunityLike::firstOrCreate([
            'post_id' => $post->id,
            'user_id' => $user->id,
        ]);

        return $this->likePayload($post, $user);
    }

    public function unlike(CommunityPost $post, User $user): array
    {
        CommunityLike::where('post_id', $post->id)
            ->where('user_id', $user->id)
            ->delete();

        return $this->likePayload($post, $user);
    }

    public function likePayload(CommunityPost $post, ?User $user = null): array
    {
        return [
            'likes_count' => $post->likes()->count(),
            'is_liked' => $user
                ? $post->likes()->where('user_id', $user->id)->exists()
                : false,
            'post_id' => (string) $post->id,
        ];
    }

    public function postPayload(CommunityPost $post, ?User $user = null): array
    {
        $media = $post->media->sortBy('sort_order')->values();

        return [
            'id' => (string) $post->id,
            'title' => $post->title,
            'content' => $post->content,
            'category' => $post->category?->slug ?? 'announcements',
            'mediaType' => $media->count() > 1 ? 'gallery' : ($media->first()?->type ?? 'text'),
            'media' => $media->pluck('stored_path')->all(),
            'mediaAlts' => $media->pluck('alt_text')->all(),
            'videoPoster' => $media->first()?->poster_path,
            'author' => [
                'name' => $post->author?->name ?? 'Athar Team',
                'role' => 'Official desk',
                'avatar' => $post->author?->avatar_path,
            ],
            'publishedAt' => $post->published_at?->toIso8601String(),
            'likesCount' => $post->likes()->count(),
            'isLikedByCurrentUser' => $user
                ? $post->likes()->where('user_id', $user->id)->exists()
                : false,
            'status' => $post->status,
            'comments' => $post->comments
                ->where('status', 'published')
                ->values()
                ->map(fn ($c): array => [
                    'id' => (string) $c->id,
                    'author' => $c->author?->name ?? 'Community member',
                    'avatar' => $c->author?->avatar_path,
                    'content' => $c->content,
                    'createdAt' => $c->created_at?->toIso8601String(),
                ])
                ->all(),
        ];
    }
}
