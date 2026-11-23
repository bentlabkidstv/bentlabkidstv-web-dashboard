"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  MessageSquare,
  MessageCircle,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Unlock,
  Eye,
  X,
  ChevronRight,
  ChevronLeft,
  User,
  RotateCcw,
  Flag,
  Sparkles,
  MoreVertical,
  ThumbsUp,
  Clock,
  Shield,
  Filter,
  Pin,
  Trash2,
  Loader2,
  Tag,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  getAdminForumPosts,
  getAdminForumCategories,
  setAdminForumPostLocked,
  setAdminForumPostPinned,
  deleteForumPost,
  AdminForumPost,
  AdminForumCategory,
} from "@/lib/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface DiscussionThread {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  categoryId?: string;
  authorId: string;
  authorName: string;
  authorEmail: string;
  authorAvatarBg: string;
  authorAvatarText: string;
  authorInitials: string;
  repliesCount: number;
  status: "Active" | "Closed" | "Reported";
  isLocked: boolean;
  isPinned: boolean;
  createdAt: string;
  lastActivity: string;
  likesCount: number;
}

export interface AuthorReply {
  id: string;
  discussionId: string;
  discussionTitle: string;
  replyText: string;
  authorId: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  likesCount: number;
  status: "Active" | "Reported";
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

function mapApiPostToThread(p: AdminForumPost): DiscussionThread {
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

  return {
    id: p.id,
    title: p.title || "Untitled Discussion",
    excerpt: p.content ? (p.content.length > 120 ? p.content.slice(0, 120) + "..." : p.content) : "No description provided.",
    category: p.category?.name || "General Parenting",
    categoryId: p.categoryId,
    authorId: p.authorId || p.author?.id || "",
    authorName,
    authorEmail: p.author?.user?.email || "",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    authorInitials: initials,
    repliesCount: p.replyCount ?? 0,
    status: p.isLocked ? "Closed" : "Active",
    isLocked: Boolean(p.isLocked),
    isPinned: Boolean(p.isPinned),
    createdAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "Recently",
    lastActivity: formatRelativeTime(p.updatedAt || p.createdAt),
    likesCount: p.likeCount ?? 0,
  };
}

// ─── Inner Content Component ──────────────────────────────────────────────────

function BentiCircleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authorIdParam = searchParams.get("author_id") || searchParams.get("parent");

  // State
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [categories, setCategories] = useState<AdminForumCategory[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [tabFilter, setTabFilter] = useState<"All" | "Active" | "Closed" | "Reported">("All");

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [deletingThreadId, setDeletingThreadId] = useState<string | null>(null);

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

  // Load backend discussions & categories
  const loadData = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const [catsRes, postsRes] = await Promise.all([
        getAdminForumCategories().catch(() => ({ data: [] })),
        getAdminForumPosts({
          categoryId: selectedCategoryFilter !== "all" ? selectedCategoryFilter : undefined,
        }),
      ]);

      if (catsRes && Array.isArray(catsRes.data)) {
        setCategories(catsRes.data);
      }

      if (postsRes && Array.isArray(postsRes.data)) {
        const mapped = postsRes.data.map(mapApiPostToThread);
        setThreads(mapped);
      } else {
        setThreads([]);
      }
    } catch (err: any) {
      console.error("[BentiCircle] load error:", err);
      setFetchError(err?.message || "Failed to load discussions from backend.");
    } finally {
      setLoading(false);
    }
  }, [selectedCategoryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Author Info Lookup
  const filteredAuthorInfo = useMemo(() => {
    if (!authorIdParam) return null;

    const matchedThread = threads.find(
      (t) => t.authorId === authorIdParam || t.authorName.toLowerCase().includes(authorIdParam.toLowerCase())
    );

    if (matchedThread) {
      return {
        id: matchedThread.authorId,
        name: matchedThread.authorName,
        email: matchedThread.authorEmail,
        initials: matchedThread.authorInitials,
        bg: matchedThread.authorAvatarBg,
        text: matchedThread.authorAvatarText,
      };
    }

    return {
      id: authorIdParam,
      name: authorIdParam.startsWith("PARENT-") ? authorIdParam : "Selected Parent",
      email: "",
      initials: "P",
      bg: "bg-[#FFF0F2]",
      text: "text-[#C8225A]",
    };
  }, [authorIdParam, threads]);

  const clearAuthorFilter = () => {
    router.push("/admin/benti-circle");
    addToast("info", "Cleared author filter.");
  };

  // Recalculated Tab Counts
  const baseAuthorThreads = useMemo(() => {
    if (!authorIdParam) return threads;
    return threads.filter(
      (t) =>
        t.authorId === authorIdParam ||
        t.authorName.toLowerCase().includes(authorIdParam.toLowerCase()) ||
        t.authorId.toLowerCase() === authorIdParam.toLowerCase()
    );
  }, [threads, authorIdParam]);

  const tabCounts = useMemo(() => {
    return {
      All: baseAuthorThreads.length,
      Active: baseAuthorThreads.filter((t) => t.status === "Active").length,
      Closed: baseAuthorThreads.filter((t) => t.status === "Closed").length,
      Reported: baseAuthorThreads.filter((t) => t.status === "Reported").length,
    };
  }, [baseAuthorThreads]);

  // Filtered Threads List
  const filteredThreads = useMemo(() => {
    return baseAuthorThreads.filter((t) => {
      // Tab Filter
      if (tabFilter !== "All" && t.status !== tabFilter) return false;

      // Category Filter (if selected)
      if (selectedCategoryFilter !== "all") {
        if (t.categoryId !== selectedCategoryFilter && t.category !== selectedCategoryFilter) {
          return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          t.title.toLowerCase().includes(q) ||
          t.excerpt.toLowerCase().includes(q) ||
          t.authorName.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q);

        if (!matchesSearch) return false;
      }

      return true;
    });
  }, [baseAuthorThreads, tabFilter, selectedCategoryFilter, searchQuery]);

  // Pagination
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredThreads.length / itemsPerPage) || 1;
  const paginatedThreads = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredThreads.slice(start, start + itemsPerPage);
  }, [filteredThreads, currentPage]);

  // Toggle Lock/Unlock Discussion
  const handleToggleLock = async (threadId: string) => {
    const target = threads.find((t) => t.id === threadId);
    if (!target) return;

    const nextLocked = !target.isLocked;
    const nextStatus = nextLocked ? "Closed" : "Active";

    // Optimistic UI update
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, isLocked: nextLocked, status: nextStatus } : t
      )
    );

    try {
      await setAdminForumPostLocked(threadId, nextLocked);
      addToast(
        nextLocked ? "info" : "success",
        `Discussion "${target.title}" is now ${nextLocked ? "locked" : "unlocked"}.`
      );
    } catch (err: any) {
      console.error("[BentiCircle] toggle lock error:", err);
      // Revert on error
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, isLocked: target.isLocked, status: target.status } : t
        )
      );
      addToast("error", err?.message || "Failed to update discussion lock status.");
    }
  };

  // Toggle Pin/Unpin Discussion
  const handleTogglePin = async (threadId: string) => {
    const target = threads.find((t) => t.id === threadId);
    if (!target) return;

    const nextPinned = !target.isPinned;

    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, isPinned: nextPinned } : t))
    );

    try {
      await setAdminForumPostPinned(threadId, nextPinned);
      addToast(
        "success",
        `Discussion is now ${nextPinned ? "pinned to top" : "unpinned"}.`
      );
    } catch (err: any) {
      console.error("[BentiCircle] toggle pin error:", err);
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, isPinned: target.isPinned } : t))
      );
      addToast("error", err?.message || "Failed to update discussion pin status.");
    }
  };

  // Delete Discussion
  const handleConfirmDelete = async () => {
    if (!deletingThreadId) return;
    const targetId = deletingThreadId;
    try {
      await deleteForumPost(targetId);
      setThreads((prev) => prev.filter((t) => t.id !== targetId));
      addToast("info", "Discussion deleted successfully.");
    } catch (err: any) {
      console.error("[BentiCircle] delete error:", err);
      addToast("error", err?.message || "Failed to delete discussion.");
    } finally {
      setDeletingThreadId(null);
    }
  };

  const getStatusBadge = (status: "Active" | "Closed" | "Reported") => {
    switch (status) {
      case "Active":
        return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
      case "Closed":
        return "bg-zinc-100 text-zinc-600 border border-zinc-200/60";
      case "Reported":
      default:
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
    }
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── Breadcrumbs ── */}
      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 flex-wrap">
        {authorIdParam && filteredAuthorInfo ? (
          <>
            <button
              onClick={() => router.push("/admin/parents")}
              className="hover:text-[#C8225A] transition-colors cursor-pointer"
            >
              Parents
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <button
              onClick={() => router.push(`/admin/parents/${filteredAuthorInfo.id}`)}
              className="hover:text-[#C8225A] transition-colors font-bold text-zinc-700 cursor-pointer"
            >
              {filteredAuthorInfo.name}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span className="text-[#C8225A] font-extrabold">Benti Circle Activity</span>
          </>
        ) : (
          <>
            <span>Dashboard</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span>Community</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span className="text-zinc-900 font-extrabold">Benti Circle</span>
          </>
        )}
      </div>

      {/* ── Page Header ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Benti Circle</h1>
          <p className="text-xs font-semibold text-zinc-500 mt-1">
            Community discussions & moderation hub synced with the backend.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Quick link to Forum Moderation */}
          <Link
            href="/admin/forum-moderation"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white text-xs font-extrabold transition-all shadow-sm shadow-[#B31046]/20"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Forum Moderation</span>
          </Link>

          {/* Quick link to Circle Categories */}
          <Link
            href="/admin/circle-categories"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-zinc-200 text-zinc-700 hover:text-[#C8225A] hover:border-[#C8225A]/40 text-xs font-bold transition-all shadow-xs"
          >
            <Tag className="w-3.5 h-3.5 text-[#C8225A]" />
            <span>Manage Categories ({categories.length})</span>
          </Link>

          {/* Refresh Button */}
          <button
            onClick={loadData}
            title="Refresh Discussions"
            className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? "animate-spin text-[#C8225A]" : ""}`} />
          </button>

          {/* Search Input */}
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search discussions & topics..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white border border-zinc-200 rounded-full pl-9 pr-8 py-2.5 text-xs font-semibold text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#C8225A] focus:ring-1 focus:ring-[#C8225A] transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Fetch Error Banner */}
      {fetchError && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900 font-semibold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Notice: {fetchError}</span>
          </div>
          <button
            onClick={loadData}
            className="px-3 py-1 bg-amber-600 text-white rounded-full text-[11px] font-bold hover:bg-amber-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── 1. AUTHOR SUMMARY BANNER / CHIP ── */}
      {authorIdParam && filteredAuthorInfo && (
        <div className="bg-white border border-[#C8225A]/20 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl ${filteredAuthorInfo.bg} ${filteredAuthorInfo.text} flex items-center justify-center font-black text-sm shrink-0 shadow-xs`}
              >
                {filteredAuthorInfo.initials}
              </div>
              <div>
                <p className="text-xs font-extrabold text-zinc-400 uppercase tracking-wider">
                  Showing community activity for:
                </p>
                <h2 className="text-lg font-black text-zinc-900 flex items-center gap-2">
                  <span>{filteredAuthorInfo.name}</span>
                  <span className="text-xs font-bold text-[#C8225A] bg-[#FFF0F2] px-2.5 py-0.5 rounded-full">
                    Parent Author
                  </span>
                </h2>
                {filteredAuthorInfo.email && (
                  <p className="text-xs font-semibold text-zinc-500">{filteredAuthorInfo.email}</p>
                )}
              </div>
            </div>

            <button
              onClick={clearAuthorFilter}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-100 hover:bg-[#FFF0F2] text-zinc-700 hover:text-[#C8225A] rounded-full font-extrabold text-xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>Clear Filter</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Overview Stat Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <MessageSquare className="w-4 h-4 text-[#C8225A]" />
            <span>Total Topics</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{loading ? "..." : tabCounts.All}</p>
          <p className="text-xs text-zinc-400 font-medium">total live discussions</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-[#3DAA5C]" />
            <span>Active Topics</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{loading ? "..." : tabCounts.Active}</p>
          <p className="text-xs text-[#3DAA5C] font-semibold">open for responses</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Lock className="w-4 h-4 text-zinc-500" />
            <span>Locked Topics</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{loading ? "..." : tabCounts.Closed}</p>
          <p className="text-xs text-zinc-400 font-medium">closed by admin</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Pin className="w-4 h-4 text-purple-600" />
            <span>Pinned Topics</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">
            {loading ? "..." : threads.filter((t) => t.isPinned).length}
          </p>
          <p className="text-xs text-purple-600 font-semibold">featured at top</p>
        </div>
      </section>

      {/* ── Main Community Table / List Card ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        {/* Status Tabs & Category Filter Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-zinc-100 bg-zinc-50/40 flex-wrap gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {(["All", "Active", "Closed"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setTabFilter(tab as any);
                  setCurrentPage(1);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                  tabFilter === tab
                    ? "bg-[#C8225A] text-white shadow-xs"
                    : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50"
                }`}
              >
                {tab} ({tabCounts[tab]})
              </button>
            ))}

            {/* Category Dropdown Filter */}
            {categories.length > 0 && (
              <select
                value={selectedCategoryFilter}
                onChange={(e) => {
                  setSelectedCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter discussions by category"
                className="bg-white border border-zinc-200 text-xs font-bold text-zinc-700 px-3 py-1.5 rounded-full focus:outline-none focus:border-[#C8225A]"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c._count?.posts ?? 0})
                  </option>
                ))}
              </select>
            )}
          </div>

          {authorIdParam && (
            <button
              onClick={clearAuthorFilter}
              className="text-xs font-bold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Clear Author Filter
            </button>
          )}
        </div>

        {/* Content Area */}
        {loading && threads.length === 0 ? (
          <div className="p-16 text-center text-xs font-bold text-zinc-400 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#C8225A]" />
            <span>Loading community discussions from server...</span>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto">
              <MessageSquare className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-extrabold text-zinc-800">No discussions found</h3>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                {authorIdParam
                  ? "This parent has not started any discussions yet."
                  : "No discussions match your filter criteria or search query."}
              </p>
              {(searchQuery || tabFilter !== "All" || selectedCategoryFilter !== "all") && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setTabFilter("All");
                    setSelectedCategoryFilter("all");
                  }}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[950px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Discussion Topic & Excerpt</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Author</th>
                  <th className="py-3.5 px-6">Replies</th>
                  <th className="py-3.5 px-6">Last Activity</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {paginatedThreads.map((thread) => (
                  <tr
                    key={thread.id}
                    onClick={() => router.push(`/admin/benti-circle/${thread.id}`)}
                    className="hover:bg-zinc-50/70 transition-colors cursor-pointer group"
                  >
                    {/* Topic & Excerpt */}
                    <td className="py-4 px-6 max-w-xs">
                      <div className="flex items-center gap-2">
                        {thread.isPinned && (
                          <span
                            title="Pinned to top"
                            className="bg-purple-100 text-purple-700 p-1 rounded-md shrink-0"
                          >
                            <Pin className="w-3 h-3" />
                          </span>
                        )}
                        <p className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors truncate">
                          {thread.title}
                        </p>
                      </div>
                      <p className="text-[11px] font-medium text-zinc-400 truncate mt-0.5">
                        "{thread.excerpt}"
                      </p>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200/60">
                        {thread.category}
                      </span>
                    </td>

                    {/* Author */}
                    <td
                      className="py-4 px-6 whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (thread.authorId) {
                          router.push(`/admin/parents/${thread.authorId}`);
                        }
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full ${thread.authorAvatarBg} ${thread.authorAvatarText} flex items-center justify-center font-extrabold text-[10px] shrink-0`}
                        >
                          {thread.authorInitials}
                        </div>
                        <div>
                          <p className="font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer">
                            {thread.authorName}
                          </p>
                          {thread.authorEmail && (
                            <p className="text-[10px] font-medium text-zinc-400">
                              {thread.authorEmail}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Replies */}
                    <td className="py-4 px-6 font-bold text-zinc-800 whitespace-nowrap">
                      {thread.repliesCount} replies
                    </td>

                    {/* Last Activity */}
                    <td className="py-4 px-6 whitespace-nowrap text-zinc-500 font-medium">
                      {thread.lastActivity}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusBadge(
                          thread.status
                        )}`}
                      >
                        {thread.status}
                      </span>
                    </td>

                    {/* Moderation Actions */}
                    <td
                      className="py-4 px-6 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Pin / Unpin button */}
                        <button
                          onClick={() => handleTogglePin(thread.id)}
                          title={thread.isPinned ? "Unpin Topic" : "Pin Topic to Top"}
                          className={`p-1.5 rounded-full border transition-all cursor-pointer ${
                            thread.isPinned
                              ? "bg-purple-100 border-purple-200 text-purple-700"
                              : "border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-500"
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>

                        {/* Lock / Unlock Toggle Button */}
                        <button
                          onClick={() => handleToggleLock(thread.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition-all cursor-pointer shadow-2xs ${
                            thread.isLocked
                              ? "bg-rose-50 text-[#C8225A] border-rose-200/60 hover:bg-rose-100"
                              : "bg-zinc-100 text-zinc-600 border-zinc-200/60 hover:bg-rose-50 hover:text-[#C8225A]"
                          }`}
                          title={thread.isLocked ? "Click to Unlock Thread" : "Click to Lock Thread"}
                        >
                          {thread.isLocked ? (
                            <>
                              <Lock className="w-3.5 h-3.5 text-[#C8225A]" />
                              <span>Locked</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5 text-zinc-500" />
                              <span>Lock</span>
                            </>
                          )}
                        </button>

                        {/* Inspect details */}
                        <Link
                          href={`/admin/benti-circle/${thread.id}`}
                          className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
                          title="View Details & Replies"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredThreads.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/40 text-xs font-semibold text-zinc-500">
            <div>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredThreads.length)}–
              {Math.min(currentPage * itemsPerPage, filteredThreads.length)} of {filteredThreads.length} topics
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <span className="text-zinc-700 font-bold px-2">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
      {deletingThreadId && (
        <div
          onClick={() => setDeletingThreadId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center gap-3 text-rose-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-base font-extrabold text-zinc-900">Delete Discussion Topic?</h3>
            </div>
            <p className="text-xs text-zinc-600 font-medium">
              Are you sure you want to delete this discussion topic? This action is permanent and will hide all replies.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setDeletingThreadId(null)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold shadow-xs cursor-pointer"
              >
                Delete Discussion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BentiCirclePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs font-bold text-zinc-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#C8225A]" />
          <span>Loading Benti Circle...</span>
        </div>
      }
    >
      <BentiCircleContent />
    </Suspense>
  );
}
