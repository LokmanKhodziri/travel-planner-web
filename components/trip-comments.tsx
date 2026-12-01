"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Loader2,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { ApiTripComment } from "@/types/api";

function initials(name: string | null, username: string) {
  const source = name?.trim() || username || "?";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function timeAgo(value: string) {
  const seconds = Math.max(
    1,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-GB");
}

export default function TripComments({
  mode,
  tripId,
  username,
}: {
  mode: "trip" | "follower";
  tripId: string;
  username?: string;
}) {
  const [comments, setComments] = useState<ApiTripComment[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result =
        mode === "trip"
          ? await api.getTripComments(tripId)
          : await api.getFollowerTripComments(username ?? "", tripId);
      setComments(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load comments");
    } finally {
      setLoading(false);
    }
  }, [mode, tripId, username]);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(comment: ApiTripComment) {
    setEditingId(comment.id);
    setEditBody(comment.body);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditBody("");
  }

  async function saveEdit(comment: ApiTripComment) {
    const trimmed = editBody.trim();
    if (!trimmed || busyId) return;
    setBusyId(comment.id);
    setError(null);
    try {
      const updated =
        mode === "trip"
          ? await api.updateTripComment(tripId, comment.id, trimmed)
          : await api.updateFollowerTripComment(
              username ?? "",
              tripId,
              comment.id,
              trimmed,
            );
      setComments((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      cancelEdit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update comment");
    } finally {
      setBusyId(null);
    }
  }

  async function removeComment(comment: ApiTripComment) {
    if (!window.confirm("Delete this comment?")) return;
    setBusyId(comment.id);
    setError(null);
    try {
      if (mode === "trip") {
        await api.deleteTripComment(tripId, comment.id);
      } else {
        await api.deleteFollowerTripComment(
          username ?? "",
          tripId,
          comment.id,
        );
      }
      setComments((previous) =>
        previous.filter((item) => item.id !== comment.id),
      );
      if (editingId === comment.id) cancelEdit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete comment");
    } finally {
      setBusyId(null);
    }
  }

  function startReply(comment: ApiTripComment) {
    setReplyingTo(comment.id);
    setReplyBody("");
  }

  function cancelReply() {
    setReplyingTo(null);
    setReplyBody("");
  }

  async function submitReply(
    event: React.FormEvent,
    parentId: string,
  ) {
    event.preventDefault();
    const trimmed = replyBody.trim();
    if (!trimmed || replySubmitting) return;
    setReplySubmitting(true);
    setError(null);
    try {
      const created =
        mode === "trip"
          ? await api.createTripComment(tripId, trimmed, parentId)
          : await api.createFollowerTripComment(
              username ?? "",
              tripId,
              trimmed,
              parentId,
            );
      setComments((previous) => [...previous, created]);
      setReplyBody("");
      setReplyingTo(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not post reply");
    } finally {
      setReplySubmitting(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const created =
        mode === "trip"
          ? await api.createTripComment(tripId, trimmed)
          : await api.createFollowerTripComment(
              username ?? "",
              tripId,
              trimmed,
            );
      setComments((previous) => [...previous, created]);
      setBody("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not post comment");
    } finally {
      setSubmitting(false);
    }
  }

  const topLevel = comments.filter((comment) => !comment.parentId);
  const repliesFor = (parentId: string) =>
    comments.filter((comment) => comment.parentId === parentId);

  return (
    <section
      id='trip-comments'
      className='rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5'
    >
      <div className='flex items-start gap-3'>
        <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
          <MessageSquare className='h-4 w-4' />
        </span>
        <div>
          <h2 className='font-display text-xl font-semibold text-foreground'>
            Questions &amp; comments
          </h2>
          <p className='mt-0.5 text-sm text-muted-foreground'>
            Ask about the plan or leave a note for the traveler.
          </p>
        </div>
      </div>

      {error && (
        <p className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700' role='alert'>
          {error}
        </p>
      )}

      {loading ? (
        <p className='mt-4 flex items-center gap-2 text-sm text-muted-foreground'>
          <Loader2 className='h-4 w-4 animate-spin' />
          Loading comments…
        </p>
      ) : topLevel.length === 0 ? (
        <p className='mt-4 rounded-xl border border-dashed border-border bg-background/60 p-3 text-sm text-muted-foreground'>
          No comments yet. Start the conversation.
        </p>
      ) : (
        <ul className='mt-4 space-y-3'>
          {topLevel.map((comment) => (
            <li
              key={comment.id}
              className='flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3'
            >
              {comment.author.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={comment.author.image}
                  alt=''
                  className='h-9 w-9 shrink-0 rounded-full object-cover'
                />
              ) : (
                <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-[11px] font-bold text-white'>
                  {initials(comment.author.name, comment.author.username)}
                </span>
              )}
              <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-baseline gap-x-2 gap-y-0.5'>
                  <Link
                    href={`/u/${comment.author.username}`}
                    className='text-sm font-semibold text-foreground hover:text-primary hover:underline'
                  >
                    {comment.author.name ?? `@${comment.author.username}`}
                  </Link>
                  <span className='text-[11px] text-muted-foreground'>
                    @{comment.author.username} · {timeAgo(comment.createAt)}
                  </span>
                </div>
                {editingId === comment.id ? (
                  <div className='mt-1 space-y-2'>
                    <textarea
                      value={editBody}
                      onChange={(event) => setEditBody(event.target.value)}
                      maxLength={1000}
                      rows={3}
                      aria-label='Edit comment'
                      className='field min-h-20 resize-y'
                    />
                    <div className='flex gap-2'>
                      <button
                        type='button'
                        onClick={() => void saveEdit(comment)}
                        disabled={busyId === comment.id || !editBody.trim()}
                        className='inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60'
                      >
                        <Check className='h-3.5 w-3.5' />
                        {busyId === comment.id ? "Saving…" : "Save"}
                      </button>
                      <button
                        type='button'
                        onClick={cancelEdit}
                        className='inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground'
                      >
                        <X className='h-3.5 w-3.5' />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className='mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90'>
                      {comment.body}
                    </p>
                    <div className='mt-1 flex flex-wrap gap-2'>
                      {comment.canEdit && (
                        <button
                          type='button'
                          onClick={() => startEdit(comment)}
                          className='inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground'
                        >
                          <Pencil className='h-3 w-3' />
                          Edit
                        </button>
                      )}
                      {comment.canDelete && (
                        <button
                          type='button'
                          onClick={() => void removeComment(comment)}
                          disabled={busyId === comment.id}
                          className='inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-60'
                        >
                          <Trash2 className='h-3 w-3' />
                          Delete
                        </button>
                      )}
                      <button
                        type='button'
                        onClick={() => startReply(comment)}
                        className='inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground'
                      >
                        <MessageSquare className='h-3 w-3' />
                        Reply
                      </button>
                    </div>
                  </>
                )}

                {replyingTo === comment.id && (
                  <form
                    onSubmit={(event) => void submitReply(event, comment.id)}
                    className='mt-2 space-y-2 rounded-lg border border-border bg-card p-2.5'
                  >
                    <label
                      className='sr-only'
                      htmlFor={`reply-${comment.id}`}
                    >
                      Write a reply
                    </label>
                    <textarea
                      id={`reply-${comment.id}`}
                      value={replyBody}
                      onChange={(event) => setReplyBody(event.target.value)}
                      maxLength={1000}
                      rows={2}
                      aria-label='Write a reply'
                      className='field min-h-16 resize-y'
                      placeholder='Write a reply…'
                    />
                    <div className='flex justify-end gap-2'>
                      <button
                        type='button'
                        onClick={cancelReply}
                        className='rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground'
                      >
                        Cancel
                      </button>
                      <button
                        type='submit'
                        disabled={replySubmitting || !replyBody.trim()}
                        className='inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60'
                      >
                        {replySubmitting ? "Posting…" : "Post reply"}
                      </button>
                    </div>
                  </form>
                )}

                {repliesFor(comment.id).length > 0 && (
                  <ul className='mt-2 space-y-2 border-l-2 border-border pl-3'>
                    {repliesFor(comment.id).map((reply) => (
                      <li
                        key={reply.id}
                        className='rounded-lg border border-border bg-card p-2.5'
                      >
                        <div className='flex items-start gap-2'>
                          {reply.author.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={reply.author.image}
                              alt=''
                              className='h-7 w-7 shrink-0 rounded-full object-cover'
                            />
                          ) : (
                            <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-[10px] font-bold text-white'>
                              {initials(
                                reply.author.name,
                                reply.author.username,
                              )}
                            </span>
                          )}
                          <div className='min-w-0 flex-1'>
                            <div className='flex flex-wrap items-baseline gap-x-2 gap-y-0.5'>
                              <Link
                                href={`/u/${reply.author.username}`}
                                className='text-xs font-semibold text-foreground hover:text-primary hover:underline'
                              >
                                {reply.author.name ??
                                  `@${reply.author.username}`}
                              </Link>
                              <span className='text-[10px] text-muted-foreground'>
                                {timeAgo(reply.createAt)}
                              </span>
                            </div>
                            {editingId === reply.id ? (
                              <div className='mt-1 space-y-2'>
                                <textarea
                                  value={editBody}
                                  onChange={(event) =>
                                    setEditBody(event.target.value)
                                  }
                                  maxLength={1000}
                                  rows={2}
                                  aria-label='Edit comment'
                                  className='field min-h-16 resize-y'
                                />
                                <div className='flex gap-2'>
                                  <button
                                    type='button'
                                    onClick={() => void saveEdit(reply)}
                                    disabled={
                                      busyId === reply.id ||
                                      !editBody.trim()
                                    }
                                    className='inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground disabled:opacity-60'
                                  >
                                    <Check className='h-3 w-3' />
                                    Save
                                  </button>
                                  <button
                                    type='button'
                                    onClick={cancelEdit}
                                    className='rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-foreground'
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className='mt-0.5 whitespace-pre-wrap break-words text-sm leading-5 text-foreground/90'>
                                  {reply.body}
                                </p>
                                {(reply.canEdit || reply.canDelete) && (
                                  <div className='mt-1 flex gap-2'>
                                    {reply.canEdit && (
                                      <button
                                        type='button'
                                        onClick={() => startEdit(reply)}
                                        className='inline-flex items-center gap-1 rounded-lg px-1 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground'
                                      >
                                        <Pencil className='h-3 w-3' />
                                        Edit
                                      </button>
                                    )}
                                    {reply.canDelete && (
                                      <button
                                        type='button'
                                        onClick={() => void removeComment(reply)}
                                        disabled={busyId === reply.id}
                                        className='inline-flex items-center gap-1 rounded-lg px-1 py-0.5 text-[10px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-60'
                                      >
                                        <Trash2 className='h-3 w-3' />
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className='mt-4 space-y-2'>
        <label className='sr-only' htmlFor={`trip-comment-${tripId}`}>
          Add a comment
        </label>
        <textarea
          id={`trip-comment-${tripId}`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={1000}
          rows={3}
          className='field min-h-20 resize-y'
          placeholder='Ask a question or share a tip…'
        />
        <div className='flex items-center justify-between gap-2'>
          <span className='text-[11px] text-muted-foreground'>
            {body.length}/1000
          </span>
          <button
            type='submit'
            disabled={submitting || !body.trim()}
            className='inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
          >
            {submitting ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Send className='h-3.5 w-3.5' />
            )}
            {submitting ? "Posting…" : "Post comment"}
          </button>
        </div>
      </form>
    </section>
  );
}
