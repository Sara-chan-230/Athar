import { useState, type FormEvent } from "react";
import { Flag, MessageSquare, Send } from "lucide-react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import type { CommunityPost as CommunityPostData } from "../../types/community";
import PostActions from "./PostActions";
import PostHeader from "./PostHeader";
import PostMedia from "./PostMedia";

interface CommunityPostProps {
  post: CommunityPostData;
  index: number;
  pending: boolean;
  onToggleLike: (post: CommunityPostData) => void;
  onComment?: (post: CommunityPostData, content: string) => Promise<void>;
  onReport?: (post: CommunityPostData, reason: string) => Promise<void>;
}

export default function CommunityPost({
  post,
  index,
  pending,
  onToggleLike,
  onComment,
  onReport,
}: CommunityPostProps) {
  const titleId = `post-title-${post.id}`;
  const imageLeads = index % 2 === 0;
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!onComment || !commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onComment(post, commentText.trim());
      setCommentText("");
    } finally {
      setSubmittingComment(false);
    }
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!onReport || !reportReason.trim() || submittingReport) return;
    setSubmittingReport(true);
    try {
      await onReport(post, reportReason.trim());
      setReportReason("");
      setReportOpen(false);
    } finally {
      setSubmittingReport(false);
    }
  };

  const commentsList = post.comments ?? [];

  const actions = (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <PostActions
          liked={post.isLikedByCurrentUser}
          count={post.likesCount}
          pending={pending}
          onToggle={() => onToggleLike(post)}
        />
        <button
          type="button"
          onClick={() => setCommentsOpen((v) => !v)}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#12102B]/12 bg-white px-4 py-2 text-sm font-medium text-[#12102B] transition hover:border-[#5B4BDB] hover:text-[#5B4BDB]"
        >
          <MessageSquare size={15} aria-hidden="true" />
          <span>Comments ({commentsList.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setReportOpen((v) => !v)}
          className="mt-6 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#12102B]/12 bg-white px-3.5 py-2 text-xs font-medium text-[#5d5780] transition hover:border-[#FF6B4A] hover:text-[#c2412d]"
        >
          <Flag size={13} aria-hidden="true" />
          <span>Report</span>
        </button>
      </div>

      {reportOpen && (
        <form
          onSubmit={submitReport}
          className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#FF6B4A]/30 bg-[#FF6B4A]/5 p-3"
        >
          <input
            type="text"
            required
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Reason for reporting this update..."
            className="min-w-[200px] flex-1 rounded-xl border border-[#12102B]/12 bg-white px-3 py-2 text-xs text-[#12102B] outline-none focus:border-[#FF6B4A]"
          />
          <button
            type="submit"
            disabled={submittingReport}
            aria-label={submittingReport ? "Submitting report" : undefined}
            className="cursor-pointer rounded-full bg-[#FF6B4A] px-4 py-2 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105 disabled:opacity-60"
          >
            {submittingReport ? <LoadingSpinner label="Submitting report" size="sm" /> : "Submit Report"}
          </button>
        </form>
      )}

      {commentsOpen && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[#12102B]/10 bg-[#f7f7fc] p-4">
          {commentsList.length === 0 ? (
            <p className="text-xs text-[#5d5780]">No comments yet. Share an encouraging note.</p>
          ) : (
            <div className="space-y-2.5">
              {commentsList.map((c) => (
                <div key={c.id} className="rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-xs">
                  <div className="font-semibold text-[#12102B]">{c.author}</div>
                  <p className="mt-1 leading-relaxed text-[#3c3566]">{c.content}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={submitComment} className="flex gap-2">
            <input
              type="text"
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 rounded-xl border border-[#12102B]/14 bg-white px-3.5 py-2 text-xs text-[#12102B] outline-none focus:border-[#5B4BDB]"
            />
            <button
              type="submit"
              disabled={submittingComment}
              aria-label={submittingComment ? "Posting comment" : undefined}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#5B4BDB] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {submittingComment ? <LoadingSpinner label="Posting comment" size="sm" /> : <><Send size={12} aria-hidden="true" /><span>Post</span></>}
            </button>
          </form>
        </div>
      )}
    </div>
  );

  if (post.mediaType === "text") {
    return (
      <article
        data-post-id={post.id}
        aria-labelledby={titleId}
        className="border-b border-[#12102B]/10 py-10 sm:py-12"
      >
        <div className="max-w-3xl border-l-2 border-[#5B4BDB] pl-5 sm:pl-7">
          <PostHeader post={post} titleId={titleId} display />
          <p className="mt-5 text-lg leading-[1.7] text-[#3c3566] sm:text-xl">{post.content}</p>
          {actions}
        </div>
      </article>
    );
  }

  if (post.mediaType === "image") {
    return (
      <article
        data-post-id={post.id}
        aria-labelledby={titleId}
        className="border-b border-[#12102B]/10 py-10 sm:py-12"
      >
        <div className="grid items-center gap-7 md:grid-cols-12 md:gap-10">
          <div className={imageLeads ? "md:col-span-5" : "md:order-2 md:col-span-5"}>
            <PostMedia post={post} />
          </div>
          <div className={imageLeads ? "md:col-span-7" : "md:order-1 md:col-span-7"}>
            <PostHeader post={post} titleId={titleId} />
            <p className="mt-4 text-base leading-[1.7] text-[#3c3566] sm:text-[17px]">
              {post.content}
            </p>
            {actions}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-post-id={post.id}
      aria-labelledby={titleId}
      className="border-b border-[#12102B]/10 py-10 sm:py-12"
    >
      <PostHeader post={post} titleId={titleId} />
      <p className="mt-4 max-w-3xl text-base leading-[1.7] text-[#3c3566] sm:text-[17px]">
        {post.content}
      </p>
      <div className="mt-6">
        <PostMedia post={post} />
      </div>
      {actions}
    </article>
  );
}
