"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  MessageSquare,
  MessageCircle,
  Lock,
  Unlock,
  Trash2,
  AlertTriangle,
  X,
  ChevronRight,
  User,
  ThumbsUp,
  Clock,
  CheckCircle2,
  Flag,
  RotateCcw,
  ShieldAlert,
  Send,
  Tag,
  ChevronDown,
  Check,
  Pin,
  Loader2,
  CornerDownRight,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  getForumPostWithReplies,
  setAdminForumPostLocked,
  setAdminForumPostPinned,
  deleteForumPost,
  deleteForumReply,
  getAdminForumCategories,
  AdminForumCategory,
  ForumPostReplyItem,
} from "@/lib/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ThreadReply {
  id: string;
  authorId: string;
  authorName: string;
  authorEmail: string;
  authorInitials: string;
  authorAvatarBg: string;
  authorAvatarText: string;
  content: string;
  createdAt: string;
  likesCount: number;
  status: "Active" | "Reported";
  replyToId?: string | null;
  replyToAuthorName?: string | null;
  replies?: ThreadReply[];
}

export interface ThreadDetail {
  id: string;
  title: string;
  category: string;
  categoryId?: string;
  status: "Active" | "Closed" | "Reported";
  isLocked: boolean;
  isPinned: boolean;
  authorId: string;
  authorName: string;
  authorEmail: string;
  authorInitials: string;
  authorAvatarBg: string;
  authorAvatarText: string;
  createdAt: string;
  lastActivity: string;
  likesCount: number;
  totalRepliesCount: number;
  openingContent: string;
  replies: ThreadReply[];
}

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "Recently";
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (isNaN(diffSec) || diffSec < 0) return "Recently";
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 172800) return "Yesterday";
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
}

export function countTotalReplies(replies: ThreadReply[] = []): number {
  let count = 0;
  for (const r of replies) {
    count++;
    if (Array.isArray(r.replies) && r.replies.length > 0) {
      count += countTotalReplies(r.replies);
    }
  }
  return count;
}

export function removeReplyFromTree(list: ThreadReply[], targetId: string): ThreadReply[] {
  return list
    .filter((r) => r.id !== targetId)
    .map((r) => ({
      ...r,
      replies: r.replies ? removeReplyFromTree(r.replies, targetId) : [],
    }));
}

export function buildReplyTree(rawReplies: any[] = [], mainPostId?: string): ThreadReply[] {
  if (!Array.isArray(rawReplies) || rawReplies.length === 0) return [];

  const allItems: any[] = [];
  const visited = new Set<string>();

  function collect(list: any[], parentHint?: string) {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item) continue;
      const id = String(item.id || item._id || Math.random().toString());
      if (visited.has(id)) continue;
      visited.add(id);

      const inferredParentId =
        item.replyToId ||
        item.parentId ||
        item.parentReplyId ||
        item.replyId ||
        parentHint ||
        null;

      allItems.push({ ...item, inferredParentId });

      if (Array.isArray(item.replies) && item.replies.length > 0) {
        collect(item.replies, id);
      }
    }
  }

  collect(rawReplies);

  const mappedList: ThreadReply[] = allItems.map((raw) => {
    const authorName =
      raw.author?.displayName ||
      raw.author?.name ||
      raw.author?.user?.name ||
      raw.author?.user?.displayName ||
      raw.user?.name ||
      raw.user?.displayName ||
      raw.parent?.displayName ||
      raw.parent?.name ||
      raw.parentProfile?.displayName ||
      raw.parentProfile?.name ||
      (raw.author?.user?.email ? raw.author.user.email.split("@")[0] : "Parent");

    const initials =
      authorName
        .split(" ")
        .map((w: string) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "P";

    const content = String(raw.content || raw.text || raw.replyText || raw.body || "").trim();
    const parentId =
      raw.inferredParentId && raw.inferredParentId !== mainPostId
        ? String(raw.inferredParentId)
        : null;

    return {
      id: String(raw.id || raw._id || Math.random().toString()),
      authorId: raw.authorId || raw.author?.id || raw.parent?.id || "",
      authorName,
      authorEmail: raw.author?.user?.email || raw.user?.email || raw.authorEmail || "",
      authorInitials: initials,
      authorAvatarBg: "bg-[#FFF0F2]",
      authorAvatarText: "text-[#C8225A]",
      content,
      createdAt: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString() : "Recently",
      likesCount:
        typeof raw.likeCount === "number"
          ? raw.likeCount
          : typeof raw.likesCount === "number"
          ? raw.likesCount
          : 0,
      status: "Active",
      replyToId: parentId,
      replyToAuthorName: undefined,
      replies: [],
    };
  });

  const replyMap = new Map<string, ThreadReply>();
  for (const item of mappedList) {
    replyMap.set(item.id, item);
  }

  // Associate author names for "Replying to @Author" tag
  for (const item of mappedList) {
    if (item.replyToId && replyMap.has(item.replyToId)) {
      item.replyToAuthorName = replyMap.get(item.replyToId)?.authorName;
    }
  }

  // Assemble hierarchy: attach children to direct parent
  const topLevel: ThreadReply[] = [];
  for (const item of mappedList) {
    if (item.replyToId && replyMap.has(item.replyToId) && item.replyToId !== item.id) {
      const parent = replyMap.get(item.replyToId)!;
      parent.replies = parent.replies || [];
      if (!parent.replies.some((child) => child.id === item.id)) {
        parent.replies.push(item);
      }
    } else {
      topLevel.push(item);
    }
  }

  return topLevel;
}

// ─── Nested Reply Component ───────────────────────────────────────────────────

interface ReplyItemProps {
  reply: ThreadReply;
  level?: number;
  onDelete: (r: ThreadReply) => void;
  collapsedIds: Record<string, boolean>;
  onToggleCollapse: (id: string) => void;
}

function ReplyItem({
  reply,
  level = 0,
  onDelete,
  collapsedIds,
  onToggleCollapse,
}: ReplyItemProps) {
  const isNested = level > 0;
  const hasSubReplies = Array.isArray(reply.replies) && reply.replies.length > 0;
  const isCollapsed = Boolean(collapsedIds[reply.id]);
  const subRepliesCount = hasSubReplies ? countTotalReplies(reply.replies) : 0;

  return (
    <div
      className={`transition-all space-y-3 ${
        isNested
          ? "p-4 sm:p-5 rounded-2xl bg-white border border-purple-100 shadow-2xs hover:border-purple-300"
          : "p-5 sm:p-6 rounded-2xl bg-[#F7F6FB] border border-zinc-100 hover:border-purple-200"
      }`}
    >
      {/* Reply Author Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl ${reply.authorAvatarBg} ${reply.authorAvatarText} flex items-center justify-center font-black text-xs shrink-0 shadow-xs`}
          >
            {reply.authorInitials}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {reply.authorId ? (
                <Link
                  href={`/admin/parents/${reply.authorId}`}
                  className="text-xs sm:text-sm font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer"
                >
                  {reply.authorName}
                </Link>
              ) : (
                <span className="text-xs sm:text-sm font-extrabold text-zinc-900">
                  {reply.authorName}
                </span>
              )}

              {/* Replying To Tag */}
              {reply.replyToAuthorName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200/60 shadow-2xs">
                  <CornerDownRight className="w-2.5 h-2.5 text-purple-600" />
                  <span>Replying to @{reply.replyToAuthorName}</span>
                </span>
              )}
            </div>

            {reply.authorEmail && (
              <p className="text-[11px] font-medium text-zinc-400 mt-0.5">{reply.authorEmail}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-semibold text-zinc-400">{reply.createdAt}</span>

          {/* Delete Reply Button */}
          <button
            onClick={() => onDelete(reply)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-extrabold transition-all cursor-pointer shadow-xs"
            title="Delete Reply"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Reply</span>
          </button>
        </div>
      </div>

      {/* Reply Content Body */}
      <p
        className={`text-xs sm:text-sm text-zinc-800 font-medium leading-relaxed p-4 rounded-xl border ${
          isNested ? "bg-[#F7F6FB] border-purple-50" : "bg-white border-zinc-100 italic"
        }`}
      >
        "{reply.content}"
      </p>

      {/* Reply Reaction Bar & Nested Replies Toggle */}
      <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
        <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-600">
          <ThumbsUp className="w-3.5 h-3.5" />
          <span>{reply.likesCount} {reply.likesCount === 1 ? "like" : "likes"}</span>
        </div>

        {/* Nested Collapse/Expand Button */}
        {hasSubReplies && (
          <button
            onClick={() => onToggleCollapse(reply.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/70 transition-all cursor-pointer"
          >
            {isCollapsed ? (
              <>
                <ChevronRight className="w-3 h-3 text-purple-600" />
                <span>Show {subRepliesCount} nested {subRepliesCount === 1 ? "reply" : "replies"}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3 text-purple-600" />
                <span>Hide replies ({subRepliesCount})</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Nested Replies Thread Subtree */}
      {hasSubReplies && !isCollapsed && (
        <div className="border-l-2 border-purple-200 pl-3 sm:pl-6 space-y-3 mt-3 pt-1">
          {reply.replies!.map((subReply) => (
            <ReplyItem
              key={subReply.id}
              reply={subReply}
              level={level + 1}
              onDelete={onDelete}
              collapsedIds={collapsedIds}
              onToggleCollapse={onToggleCollapse}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ThreadDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "";

  // State
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [categories, setCategories] = useState<AdminForumCategory[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [deletingReply, setDeletingReply] = useState<ThreadReply | null>(null);
  const [isDeleteThreadModalOpen, setIsDeleteThreadModalOpen] = useState<boolean>(false);
  const [isActionPending, setIsActionPending] = useState<boolean>(false);

  // Nested Thread Collapse / Expand State (default is open/expanded)
  const [collapsedReplyIds, setCollapsedReplyIds] = useState<Record<string, boolean>>({});

  const toggleRepliesCollapse = (replyId: string) => {
    setCollapsedReplyIds((prev) => ({
      ...prev,
      [replyId]: !prev[replyId],
    }));
  };

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = (type: "success" | "error" | "info", message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load Thread Data from Backend
  const loadThreadData = useCallback(async () => {
    if (!rawId) return;
    setIsLoading(true);
    setFetchError(null);

    try {
      const [postRes, catsRes] = await Promise.all([
        getForumPostWithReplies(rawId),
        getAdminForumCategories().catch(() => ({ data: [] })),
      ]);

      if (catsRes && Array.isArray(catsRes.data)) {
        setCategories(catsRes.data);
      }

      if (postRes && postRes.data) {
        const p = postRes.data;
        const authorName =
          p.author?.displayName ||
          p.author?.user?.name ||
          (p.author?.user?.email ? p.author.user.email.split("@")[0] : "Parent");

        const initials = authorName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase() || "P";

        const rawReplies = p.replies || (p as any).post?.replies || [];
        const mappedTree = buildReplyTree(rawReplies, p.id || rawId);
        const calculatedTotal = countTotalReplies(mappedTree);
        const totalRepliesCount = Math.max(
          typeof p.replyCount === "number" ? p.replyCount : 0,
          calculatedTotal
        );

        setThread({
          id: p.id || (p as any)._id || rawId,
          title: p.title || (p as any).post?.title || "Untitled Discussion",
          category: p.category?.name || (p as any).post?.category?.name || "General Parenting",
          categoryId: p.categoryId || (p as any).post?.categoryId,
          status: (p.isLocked || (p as any).post?.isLocked) ? "Closed" : "Active",
          isLocked: Boolean(p.isLocked ?? (p as any).post?.isLocked),
          isPinned: Boolean(p.isPinned ?? (p as any).post?.isPinned),
          authorId: p.authorId || p.author?.id || (p as any).post?.authorId || "",
          authorName,
          authorEmail: p.author?.user?.email || (p as any).post?.author?.user?.email || "",
          authorInitials: initials,
          authorAvatarBg: "bg-[#FFF0F2]",
          authorAvatarText: "text-[#C8225A]",
          createdAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "Recently",
          lastActivity: formatRelativeTime(p.updatedAt || p.createdAt || (p as any).post?.updatedAt),
          likesCount: typeof p.likeCount === "number" ? p.likeCount : typeof (p as any).likesCount === "number" ? (p as any).likesCount : 0,
          totalRepliesCount,
          openingContent: p.content || (p as any).openingContent || (p as any).text || (p as any).post?.content || "",
          replies: mappedTree,
        });
      }
    } catch (err: any) {
      console.error("[ThreadDetails] fetch error:", err);
      setFetchError(err?.message || "Failed to load discussion from backend.");
    } finally {
      setIsLoading(false);
    }
  }, [rawId]);

  useEffect(() => {
    loadThreadData();
  }, [loadThreadData]);

  // Escape key handler for modals
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDeletingReply(null);
        setIsDeleteThreadModalOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Lock/Unlock Toggle
  const handleToggleLock = async () => {
    if (!thread) return;
    const nextLocked = !thread.isLocked;
    const nextStatus = nextLocked ? "Closed" : "Active";

    setThread((prev) => (prev ? { ...prev, isLocked: nextLocked, status: nextStatus } : null));

    try {
      await setAdminForumPostLocked(thread.id, nextLocked);
      addToast(
        nextLocked ? "info" : "success",
        `Discussion is now ${nextLocked ? "locked" : "unlocked"}.`
      );
    } catch (err: any) {
      console.error("[ThreadDetails] lock toggle error:", err);
      setThread((prev) => (prev ? { ...prev, isLocked: thread.isLocked, status: thread.status } : null));
      addToast("error", err?.message || "Failed to update lock status on server.");
    }
  };

  // Pin/Unpin Toggle
  const handleTogglePin = async () => {
    if (!thread) return;
    const nextPinned = !thread.isPinned;

    setThread((prev) => (prev ? { ...prev, isPinned: nextPinned } : null));

    try {
      await setAdminForumPostPinned(thread.id, nextPinned);
      addToast(
        "success",
        `Discussion is now ${nextPinned ? "pinned to top" : "unpinned"}.`
      );
    } catch (err: any) {
      console.error("[ThreadDetails] pin toggle error:", err);
      setThread((prev) => (prev ? { ...prev, isPinned: thread.isPinned } : null));
      addToast("error", err?.message || "Failed to update pin status on server.");
    }
  };

  // Delete Reply Handler
  const handleConfirmDeleteReply = async () => {
    if (!deletingReply || !thread) return;
    const targetReply = deletingReply;
    setIsActionPending(true);

    try {
      await deleteForumReply(targetReply.id);
      setThread((prev) => {
        if (!prev) return null;
        const updatedReplies = removeReplyFromTree(prev.replies, targetReply.id);
        const total = countTotalReplies(updatedReplies);
        return {
          ...prev,
          replies: updatedReplies,
          totalRepliesCount: total,
        };
      });
      addToast("success", `Reply by ${targetReply.authorName} deleted successfully.`);
      setDeletingReply(null);
    } catch (err: any) {
      console.error("[ThreadDetails] delete reply error:", err);
      addToast("error", err?.message || "Failed to delete reply on backend.");
    } finally {
      setIsActionPending(false);
    }
  };

  // Delete Thread Handler
  const handleConfirmDeleteThread = async () => {
    if (!thread) return;
    setIsActionPending(true);

    try {
      await deleteForumPost(thread.id);
      addToast("info", `Discussion "${thread.title}" has been deleted.`);
      setIsDeleteThreadModalOpen(false);
      setTimeout(() => {
        router.push("/admin/benti-circle");
      }, 400);
    } catch (err: any) {
      console.error("[ThreadDetails] delete discussion error:", err);
      addToast("error", err?.message || "Failed to delete discussion on backend.");
      setIsActionPending(false);
    }
  };

  if (isLoading) {
    return <ThreadDetailsSkeleton />;
  }

  if (fetchError && !thread) {
    return (
      <div className="min-h-full bg-[#F7F6FB] p-8 space-y-4">
        <div className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-xs text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
          <h2 className="text-base font-extrabold text-zinc-900">Discussion Not Found</h2>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">{fetchError}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => router.push("/admin/benti-circle")}
              className="px-4 py-2 rounded-full border border-zinc-200 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
            >
              Back to Discussions
            </button>
            <button
              onClick={loadThreadData}
              className="px-4 py-2 rounded-full bg-[#C8225A] text-white text-xs font-bold hover:bg-[#a61a48]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!thread) return null;

  const isClosed = thread.status === "Closed" || thread.isLocked;

  const getStatusBadge = (status: "Active" | "Closed" | "Reported") => {
    switch (status) {
      case "Active":
        return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
      case "Closed":
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
      case "Reported":
      default:
        return "bg-amber-50 text-amber-700 border border-amber-200/60";
    }
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. BREADCRUMBS & HEADER ── */}
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 flex-wrap">
          <Link
            href="/admin/benti-circle"
            className="hover:text-[#C8225A] transition-colors cursor-pointer flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Benti Circle</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
          <span className="text-zinc-900 font-extrabold truncate max-w-xs md:max-w-md">
            {thread.title}
          </span>
        </div>

        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3.5 py-1 rounded-full text-xs font-extrabold bg-purple-50 text-purple-700 border border-purple-200/60 inline-flex items-center gap-1.5 shadow-2xs">
                <Tag className="w-3.5 h-3.5 text-purple-600" />
                <span>Category: {thread.category}</span>
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${getStatusBadge(thread.status)}`}>
                ● {thread.status}
              </span>
              {thread.isPinned && (
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-purple-100 text-purple-700 border border-purple-200/60 inline-flex items-center gap-1">
                  <Pin className="w-3 h-3" /> Pinned
                </span>
              )}
            </div>
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight leading-snug">
              {thread.title}
            </h1>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-3 self-end md:self-auto shrink-0 flex-wrap">
            {/* Refresh */}
            <button
              onClick={loadThreadData}
              title="Refresh Topic & Replies"
              className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-all cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Pin / Unpin button */}
            <button
              onClick={handleTogglePin}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-extrabold transition-all cursor-pointer shadow-xs border ${
                thread.isPinned
                  ? "bg-purple-100 border-purple-200 text-purple-700"
                  : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <Pin className="w-4 h-4" />
              <span>{thread.isPinned ? "Unpin Topic" : "Pin Topic"}</span>
            </button>

            {/* Lock/Unlock Toggle */}
            <button
              onClick={handleToggleLock}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold transition-all cursor-pointer shadow-xs ${
                isClosed
                  ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200 hover:bg-emerald-100"
                  : "bg-rose-50 text-[#C8225A] border border-rose-200 hover:bg-rose-100"
              }`}
            >
              {isClosed ? (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Unlock & Open</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Lock Discussion</span>
                </>
              )}
            </button>

            {/* Delete Thread */}
            <button
              onClick={() => setIsDeleteThreadModalOpen(true)}
              className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-rose-50 text-zinc-500 hover:text-[#C8225A] transition-colors cursor-pointer"
              title="Delete Discussion"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. OPENING THREAD CARD ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
        {/* Author Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl ${thread.authorAvatarBg} ${thread.authorAvatarText} flex items-center justify-center font-black text-sm shrink-0 shadow-xs`}
            >
              {thread.authorInitials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                {thread.authorId ? (
                  <Link
                    href={`/admin/parents/${thread.authorId}`}
                    className="text-sm font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer"
                  >
                    {thread.authorName}
                  </Link>
                ) : (
                  <span className="text-sm font-extrabold text-zinc-900">
                    {thread.authorName}
                  </span>
                )}
                <span className="text-[10px] font-extrabold text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded-md">
                  Author
                </span>
              </div>
              {thread.authorEmail && (
                <p className="text-xs font-semibold text-zinc-400">{thread.authorEmail}</p>
              )}
            </div>
          </div>

          <div className="text-xs font-semibold text-zinc-400">
            Posted {thread.createdAt}
          </div>
        </div>

        {/* Opening Content Body */}
        <div className="space-y-2">
          <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">Opening Post</span>
          <p className="text-sm text-zinc-800 font-medium leading-relaxed bg-[#F7F6FB] p-5 rounded-2xl border border-zinc-100/80">
            "{thread.openingContent}"
          </p>
        </div>

        {/* Post Metrics Bar */}
        <div className="flex items-center gap-6 pt-2 text-xs font-extrabold text-zinc-500">
          <span className="flex items-center gap-1.5 text-emerald-600">
            <ThumbsUp className="w-4 h-4" />
            {thread.likesCount} likes
          </span>
          <span className="flex items-center gap-1.5 text-purple-700">
            <MessageCircle className="w-4 h-4" />
            {thread.totalRepliesCount} {thread.totalRepliesCount === 1 ? "reply" : "replies"}
          </span>
          <span className="flex items-center gap-1.5 text-zinc-400">
            <Clock className="w-4 h-4" />
            Last active {thread.lastActivity}
          </span>
        </div>
      </section>

      {/* ── 3. REPLIES SECTION ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-extrabold text-zinc-900">Thread Replies</h2>
            <p className="text-xs font-semibold text-zinc-400 mt-0.5">
              Community responses and nested discussions posted under this thread.
            </p>
          </div>
          <span className="px-3 py-1 bg-zinc-100 text-zinc-700 rounded-full text-xs font-bold">
            {thread.totalRepliesCount} {thread.totalRepliesCount === 1 ? "reply" : "replies"}
          </span>
        </div>

        {/* Zero State for Replies */}
        {thread.replies.length === 0 ? (
          <div className="p-12 text-center space-y-3 border border-dashed border-zinc-200 rounded-2xl">
            <MessageCircle className="w-8 h-8 text-zinc-300 mx-auto" />
            <h3 className="text-sm font-extrabold text-zinc-800">No replies posted to this discussion yet.</h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto font-medium">
              Replies from parents in the mobile app will automatically appear here for moderation.
            </p>
          </div>
        ) : (
          /* Grouped Nested Replies List */
          <div className="space-y-4">
            {thread.replies.map((reply) => (
              <ReplyItem
                key={reply.id}
                reply={reply}
                level={0}
                onDelete={setDeletingReply}
                collapsedIds={collapsedReplyIds}
                onToggleCollapse={toggleRepliesCollapse}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── 4. CONFIRMATION MODAL: DELETE REPLY ── */}
      {deletingReply && (
        <div
          onClick={() => !isActionPending && setDeletingReply(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-50 text-[#C8225A] flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-zinc-900">Delete Reply?</h3>
              </div>
              <button
                disabled={isActionPending}
                onClick={() => setDeletingReply(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              Are you sure you want to delete this reply by{" "}
              <span className="font-extrabold text-zinc-900">{deletingReply.authorName}</span>? This comment will be permanently removed from the community thread.
            </p>

            <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-100 text-xs italic text-zinc-600 truncate">
              "{deletingReply.content}"
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                disabled={isActionPending}
                onClick={() => setDeletingReply(null)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isActionPending}
                onClick={handleConfirmDeleteReply}
                className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer flex items-center gap-2"
              >
                {isActionPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Reply</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 5. CONFIRMATION MODAL: DELETE THREAD ── */}
      {isDeleteThreadModalOpen && (
        <div
          onClick={() => !isActionPending && setIsDeleteThreadModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-50 text-[#C8225A] flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-zinc-900">Delete Discussion Topic?</h3>
              </div>
              <button
                disabled={isActionPending}
                onClick={() => setIsDeleteThreadModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              Are you sure you want to delete the topic{" "}
              <span className="font-extrabold text-zinc-900">"{thread.title}"</span>? This will remove the topic and all associated replies.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                disabled={isActionPending}
                onClick={() => setIsDeleteThreadModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isActionPending}
                onClick={handleConfirmDeleteThread}
                className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer flex items-center gap-2"
              >
                {isActionPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Topic</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Skeleton Loading Component ───────────────────────────────────────────────

function ThreadDetailsSkeleton() {
  return (
    <div className="min-h-full bg-[#F7F6FB] p-8 space-y-6 animate-pulse">
      <div className="bg-white rounded-3xl p-6 h-28 bg-zinc-100" />
      <div className="bg-white rounded-3xl p-6 h-48 bg-zinc-100" />
      <div className="bg-white rounded-3xl p-6 h-64 bg-zinc-100" />
    </div>
  );
}
