<?php

namespace App\Http\Controllers;

use App\Models\CommunityComment;
use App\Models\CommunityCommentReport;
use App\Models\CommunityPost;
use App\Models\CommunityPostReport;
use App\Services\CommunityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommunityController extends Controller
{
    public function __construct(private readonly CommunityService $communityService) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min((int) $request->integer('per_page', 4), 50);
        $posts = $this->communityService->paginate([
            'category' => $request->string('category')->toString() ?: null,
            'search' => $request->string('search')->toString() ?: null,
        ], $perPage);

        $data = $posts->getCollection()->map(
            fn (CommunityPost $post): array => $this->communityService->postPayload($post, $request->user()),
        );

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $posts->currentPage(),
                'per_page' => $posts->perPage(),
                'total' => $posts->total(),
                'last_page' => $posts->lastPage(),
            ],
        ]);
    }

    public function show(CommunityPost $post, Request $request): JsonResponse
    {
        $post = $this->communityService->publishedPost($post);

        return response()->json([
            'data' => $this->communityService->postPayload($post, $request->user()),
        ]);
    }

    public function like(CommunityPost $post, Request $request): JsonResponse
    {
        return response()->json(
            $this->communityService->like($post, $request->user()),
        );
    }

    public function unlike(CommunityPost $post, Request $request): JsonResponse
    {
        return response()->json(
            $this->communityService->unlike($post, $request->user()),
        );
    }

    public function likes(CommunityPost $post, Request $request): JsonResponse
    {
        return response()->json(
            $this->communityService->likePayload($post, $request->user()),
        );
    }

    public function comment(CommunityPost $post, Request $request): JsonResponse
    {
        $data = $request->validate([
            'content' => ['required', 'string', 'max:2000'],
            'parent_id' => ['sometimes', 'nullable', 'integer', 'exists:community_comments,id'],
        ]);
        $comment = CommunityComment::create([
            'post_id' => $post->id,
            'author_id' => $request->user()->id,
            'parent_id' => $data['parent_id'] ?? null,
            'content' => $data['content'],
            'status' => 'published',
        ]);

        return response()->json(['comment' => $comment], 201);
    }

    public function reportPost(CommunityPost $post, Request $request): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:2000']]);
        $report = CommunityPostReport::create([
            'post_id' => $post->id,
            'reported_by' => $request->user()->id,
            'reason' => $data['reason'],
            'status' => 'open',
        ]);

        return response()->json(['report' => $report], 201);
    }

    public function reportComment(CommunityComment $comment, Request $request): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:2000']]);
        $report = CommunityCommentReport::create([
            'comment_id' => $comment->id,
            'reported_by' => $request->user()->id,
            'reason' => $data['reason'],
            'status' => 'open',
        ]);

        return response()->json(['report' => $report], 201);
    }
}
