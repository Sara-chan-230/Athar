import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Flag, MessageSquare, Send, X } from "lucide-react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import {
  COMMUNITY_CATEGORY_LABELS,
  type CommunityPost as CommunityPostData,
} from "../../types/community";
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
  const [commentError, setCommentError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  useEffect(() => {
    if (!commentsOpen && !reportOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCommentsOpen(false);
        setReportOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [commentsOpen, reportOpen]);

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!onComment || !commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    setCommentError(null);
    try {
      await onComment(post, commentText.trim());
      setCommentText("");
    } catch (error) {
      setCommentError(
        error instanceof Error ? error.message : "The comment could not be posted.",
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!onReport || !reportReason.trim() || submittingReport) return;
    setSubmittingReport(true);
    setReportError(null);
    try {
      await onReport(post, reportReason.trim());
      setReportReason("");
      setReportSubmitted(true);
    } catch (error) {
      setReportError(
        error instanceof Error ? error.message : "The report could not be submitted.",
      );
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
          onClick={() => {
            setCommentsOpen(true);
            setReportOpen(false);
            setCommentError(null);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#12102B]/12 bg-white px-4 py-2 text-sm font-medium text-[#12102B] transition hover:border-[#5B4BDB] hover:text-[#5B4BDB]"
        >
          <MessageSquare size={15} aria-hidden="true" />
          <span>Comments ({commentsList.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setReportOpen(true);
            setCommentsOpen(false);
            setReportError(null);
            setReportSubmitted(false);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#12102B]/12 bg-white px-3.5 py-2 text-xs font-medium text-[#5d5780] transition hover:border-[#FF6B4A] hover:text-[#c2412d]"
        >
          <Flag size={13} aria-hidden="true" />
          <span>Report</span>
        </button>
      </div>
    </div>
  );

  const dialogs =
    typeof document === "undefined"
      ? null
      : (
          <>
            {commentsOpen &&
              createPortal(
                <div
                  className="fixed inset-0 z-[120] flex items-center justify-center bg-[#12102B]/75 p-0 backdrop-blur-sm sm:p-5"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setCommentsOpen(false);
                  }}
                >
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={`${titleId}-comments`}
                    className="grid h-full max-h-[90vh] w-full max-w-5xl grid-cols-1 overflow-hidden bg-white text-[#12102B] shadow-2xl sm:rounded-2xl md:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]"
                  >
                    <div className="hidden min-h-0 items-center justify-center overflow-hidden bg-[#12102B] md:flex">
                      {post.mediaType === "text" ? (
                        <div className="p-10 text-white">
                          <p className="text-xs font-semibold tracking-[0.16em] text-[#c4bbff] uppercase">
                            {COMMUNITY_CATEGORY_LABELS[post.category]}
                          </p>
                          <h3 className="mt-4 text-3xl font-semibold leading-tight">
                            {post.title}
                          </h3>
                          <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-white/75">
                            {post.content}
                          </p>
                        </div>
                      ) : (
                        <div className="w-full [&_figure]:rounded-none [&_img]:max-h-[90vh] [&_img]:object-contain">
                          <PostMedia post={post} />
                        </div>
                      )}
                    </div>

                    <div className="flex min-h-0 flex-col">
                      <header className="flex shrink-0 items-center gap-3 border-b border-[#12102B]/10 px-4 py-3">
                        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#f3f0ff] ring-1 ring-[#5B4BDB]/15">
                          {post.author.avatar ? <img src={post.author.avatar} alt="" className="size-full object-cover" /> : <span className="text-sm font-semibold text-[#5B4BDB]">{post.author.name.slice(0, 1).toUpperCase()}</span>}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{post.author.name}</p>
                          <p className="text-xs text-[#5d5780]">{post.author.role}</p>
                        </div>
                        <button
                          type="button"
                          aria-label="Close comments"
                          onClick={() => setCommentsOpen(false)}
                          className="grid size-9 cursor-pointer place-items-center rounded-full text-[#5d5780] transition hover:bg-[#f7f7fc] hover:text-[#12102B]"
                        >
                          <X size={19} aria-hidden="true" />
                        </button>
                      </header>

                      {post.mediaType !== "text" && (
                        <div className="shrink-0 border-b border-[#12102B]/10 bg-black md:hidden">
                          <PostMedia post={post} />
                        </div>
                      )}

                      <div className="min-h-0 flex-1 overflow-y-auto">
                        <div className="border-b border-[#12102B]/10 px-4 py-4">
                          <h2
                            id={`${titleId}-comments`}
                            className="text-base font-semibold leading-snug"
                          >
                            {post.title}
                          </h2>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#3c3566]">
                            {post.content}
                          </p>
                          <p className="mt-3 text-[11px] font-semibold tracking-wider text-[#5B4BDB] uppercase">
                            {COMMUNITY_CATEGORY_LABELS[post.category]}
                          </p>
                        </div>

                        <div className="space-y-4 px-4 py-4">
                          {commentsList.length === 0 ? (
                            <p className="py-8 text-center text-sm text-[#5d5780]">
                              No comments yet. Start the conversation.
                            </p>
                          ) : (
                            commentsList.map((comment) => (
                              <article key={comment.id} className="flex gap-3">
                                <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[#f3f0ff] text-xs font-semibold text-[#5B4BDB]">
                                  {comment.avatar ? <img src={comment.avatar} alt="" className="size-full object-cover" /> : comment.author.slice(0, 1).toUpperCase()}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-sm leading-relaxed text-[#3c3566]">
                                    <span className="mr-2 font-semibold text-[#12102B]">
                                      {comment.author}
                                    </span>
                                    {comment.content}
                                  </p>
                                  {comment.createdAt && (
                                    <time className="mt-1 block text-[11px] text-[#8a849e]">
                                      {new Date(comment.createdAt).toLocaleString()}
                                    </time>
                                  )}
                                </div>
                              </article>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 border-t border-[#12102B]/10 px-4 py-3">
                        <p className="mb-3 text-xs font-medium text-[#5d5780]">
                          {post.likesCount} {post.likesCount === 1 ? "like" : "likes"}
                        </p>
                        {commentError && (
                          <p className="mb-2 text-xs text-[#b93822]" role="alert">
                            {commentError}
                          </p>
                        )}
                        <form onSubmit={submitComment} className="flex items-center gap-2">
                          <input
                            type="text"
                            required
                            maxLength={2000}
                            value={commentText}
                            onChange={(event) => setCommentText(event.target.value)}
                            placeholder="Add a comment..."
                            aria-label="Write a comment"
                            className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-[#12102B] outline-none placeholder:text-[#8a849e]"
                          />
                          <button
                            type="submit"
                            disabled={submittingComment || !commentText.trim()}
                            aria-label={submittingComment ? "Posting comment" : "Post comment"}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#5B4BDB] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {submittingComment ? (
                              <LoadingSpinner label="Posting comment" size="sm" />
                            ) : (
                              <>
                                <Send size={12} aria-hidden="true" />
                                <span>Post</span>
                              </>
                            )}
                          </button>
                        </form>
                      </div>
                    </div>
                  </section>
                </div>,
                document.body,
              )}

            {reportOpen &&
              createPortal(
                <div
                  className="fixed inset-0 z-[130] flex items-center justify-center bg-[#12102B]/70 p-4 backdrop-blur-sm"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setReportOpen(false);
                  }}
                >
                  <section
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={`${titleId}-report`}
                    className="w-full max-w-md rounded-3xl bg-white p-6 text-[#12102B] shadow-2xl sm:p-7"
                  >
                    <header className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#FF6B4A]/10 text-[#c2412d]">
                        <Flag size={18} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 id={`${titleId}-report`} className="text-lg font-semibold">
                          Report this update
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[#5d5780]">
                          Tell our moderators why this post should be reviewed.
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Close report dialog"
                        onClick={() => setReportOpen(false)}
                        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#5d5780] transition hover:bg-[#f7f7fc] hover:text-[#12102B]"
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </header>

                    <p className="mt-5 line-clamp-2 rounded-xl bg-[#f7f7fc] px-3.5 py-3 text-xs font-medium text-[#3c3566]">
                      {post.title}
                    </p>
                    {reportSubmitted ? (
                      <div className="py-7 text-center" role="status" aria-live="polite">
                        <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                          <CheckCircle2 size={30} aria-hidden="true" />
                        </span>
                        <h3 className="mt-4 text-lg font-semibold">Thank you for letting us know</h3>
                        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#5d5780]">
                          Your report has been received. Our moderators will review this post.
                        </p>
                        <button
                          type="button"
                          onClick={() => setReportOpen(false)}
                          className="mt-6 cursor-pointer rounded-full bg-[#12102B] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B4BDB]"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={submitReport} className="mt-4 space-y-4">
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-medium text-[#5d5780]">
                            Reason for reporting
                          </span>
                          <textarea
                            required
                            maxLength={2000}
                            rows={4}
                            value={reportReason}
                            onChange={(event) => setReportReason(event.target.value)}
                            placeholder="Describe the issue..."
                            className="w-full resize-y rounded-xl border border-[#12102B]/14 bg-white px-3.5 py-3 text-sm text-[#12102B] outline-none focus:border-[#FF6B4A]"
                          />
                        </label>
                        {reportError && (
                          <p className="text-xs text-[#b93822]" role="alert">
                            {reportError}
                          </p>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReportOpen(false)}
                            className="cursor-pointer rounded-full border border-[#12102B]/15 px-4 py-2.5 text-xs font-semibold text-[#5d5780] transition hover:bg-[#f7f7fc]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={submittingReport || !reportReason.trim()}
                            aria-label={submittingReport ? "Submitting report" : "Submit report"}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF6B4A] px-5 py-2.5 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {submittingReport ? (
                              <LoadingSpinner label="Submitting report" size="sm" />
                            ) : (
                              "Submit report"
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </section>
                </div>,
                document.body,
              )}
          </>
        );

  if (post.mediaType === "text") {
    return (
      <>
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
      {dialogs}
      </>
    );
  }

  if (post.mediaType === "image") {
    return (
      <>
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
      {dialogs}
      </>
    );
  }

  return (
    <>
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
    {dialogs}
    </>
  );
}
