"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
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
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface DiscussionThread {
  id: string;
  title: string;
  excerpt: string;
  category: "Bedtime & Prayers" | "Toddler Devotions" | "Parenting Tips" | "General Discussion" | "Bible Stories";
  authorId: string;
  authorName: string;
  authorEmail: string;
  authorAvatarBg: string;
  authorAvatarText: string;
  authorInitials: string;
  repliesCount: number;
  status: "Active" | "Closed" | "Reported";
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

// ─── Sample Database ──────────────────────────────────────────────────────────

const SAMPLE_DISCUSSIONS: DiscussionThread[] = [
  {
    id: "disc-101",
    title: "How do you encourage your child to pray before bedtime?",
    excerpt: "We've been struggling to keep our 3-year-old focused during evening prayers. Any creative tips or routines that worked for your family?",
    category: "Bedtime & Prayers",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    authorInitials: "SJ",
    repliesCount: 12,
    status: "Active",
    createdAt: "Sep 20, 2026",
    lastActivity: "3 hours ago",
    likesCount: 18,
  },
  {
    id: "disc-102",
    title: "Bible activities for toddlers under 3 years?",
    excerpt: "Looking for short hands-on craft activities that introduce basic Bible stories to toddlers without overwhelming them.",
    category: "Toddler Devotions",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    authorInitials: "SJ",
    repliesCount: 8,
    status: "Closed",
    createdAt: "Sep 15, 2026",
    lastActivity: "Yesterday",
    likesCount: 14,
  },
  {
    id: "disc-103",
    title: "Activities for a 4-year-old during weekend travel?",
    excerpt: "Traveling by car with a preschooler — what audio Bible stories or quiet games do you recommend for long trips?",
    category: "Parenting Tips",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    authorInitials: "SJ",
    repliesCount: 6,
    status: "Closed",
    createdAt: "Sep 12, 2026",
    lastActivity: "3 days ago",
    likesCount: 9,
  },
  {
    id: "disc-104",
    title: "Favorite Bentlab Kids TV episodes for morning routines",
    excerpt: "Share which animated Bible episodes your kids love watching while getting ready for preschool in the morning!",
    category: "Bible Stories",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    authorInitials: "SJ",
    repliesCount: 4,
    status: "Active",
    createdAt: "Sep 08, 2026",
    lastActivity: "5 days ago",
    likesCount: 11,
  },
  {
    id: "disc-201",
    title: "Managing screen time for toddlers during weekends",
    excerpt: "How do you balance educational app time with outdoor play on Saturdays?",
    category: "Parenting Tips",
    authorId: "parent-2",
    authorName: "David Williams",
    authorEmail: "david.williams@email.com",
    authorAvatarBg: "bg-blue-50",
    authorAvatarText: "text-[#2B7ED4]",
    authorInitials: "DW",
    repliesCount: 5,
    status: "Active",
    createdAt: "Sep 22, 2026",
    lastActivity: "5 hours ago",
    likesCount: 8,
  },
  {
    id: "disc-301",
    title: "Teaching young kids about sharing and kindness",
    excerpt: "What simple Bible verses do you use to talk about kindness when siblings argue?",
    category: "General Discussion",
    authorId: "parent-3",
    authorName: "Grace Okafor",
    authorEmail: "grace.okafor@email.com",
    authorAvatarBg: "bg-emerald-50",
    authorAvatarText: "text-[#3DAA5C]",
    authorInitials: "GO",
    repliesCount: 15,
    status: "Active",
    createdAt: "Sep 18, 2026",
    lastActivity: "1 day ago",
    likesCount: 22,
  },
  {
    id: "disc-401",
    title: "[Reported] Concerns regarding third-party external links",
    excerpt: "This thread contains unverified external links posted in community comments.",
    category: "General Discussion",
    authorId: "parent-6",
    authorName: "Daniel Peters",
    authorEmail: "daniel.peters@email.com",
    authorAvatarBg: "bg-rose-50",
    authorAvatarText: "text-rose-700",
    authorInitials: "DP",
    repliesCount: 2,
    status: "Reported",
    createdAt: "Sep 21, 2026",
    lastActivity: "2 days ago",
    likesCount: 1,
  },
];

const SAMPLE_REPLIES: AuthorReply[] = [
  {
    id: "rep-101",
    discussionId: "disc-201",
    discussionTitle: "Managing screen time for toddlers during weekends",
    replyText: "We set a 20-minute timer for Bentlab videos after morning breakfast, and then transition to outdoor garden play!",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    createdAt: "Sep 22, 2026 at 10:15 AM",
    likesCount: 4,
    status: "Active",
  },
  {
    id: "rep-102",
    discussionId: "disc-301",
    discussionTitle: "Teaching young kids about sharing and kindness",
    replyText: "We sing Ephesians 4:32 ('Be kind to one another') during toy sharing time and it works wonderfully for our 3-year-old.",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    createdAt: "Sep 19, 2026 at 4:20 PM",
    likesCount: 7,
    status: "Active",
  },
];

// ─── Inner Content Component ──────────────────────────────────────────────────

function BentiCircleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authorIdParam = searchParams.get("author_id") || searchParams.get("parent");

  // State
  const [threads, setThreads] = useState<DiscussionThread[]>(SAMPLE_DISCUSSIONS);
  const [replies, setReplies] = useState<AuthorReply[]>(SAMPLE_REPLIES);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [tabFilter, setTabFilter] = useState<"All" | "Active" | "Closed" | "Reported">("All");
  
  // Moderation Audit Mode: "discussions" vs "replies"
  const [authorViewMode, setAuthorViewMode] = useState<"discussions" | "replies">("discussions");
  
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [selectedThreadModal, setSelectedThreadModal] = useState<DiscussionThread | null>(null);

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

  // Recalculated Tab Counts (specifically for the filtered author if author_id is present)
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

  // Filtered Threads / Replies List
  const filteredThreads = useMemo(() => {
    return baseAuthorThreads.filter((t) => {
      // Tab Filter
      if (tabFilter !== "All" && t.status !== tabFilter) return false;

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
  }, [baseAuthorThreads, tabFilter, searchQuery]);

  const filteredReplies = useMemo(() => {
    if (!authorIdParam) return replies;
    return replies.filter(
      (r) =>
        r.authorId === authorIdParam ||
        r.authorName.toLowerCase().includes(authorIdParam.toLowerCase()) ||
        r.authorId.toLowerCase() === authorIdParam.toLowerCase()
    );
  }, [replies, authorIdParam]);

  // Pagination
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredThreads.length / itemsPerPage) || 1;
  const paginatedThreads = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredThreads.slice(start, start + itemsPerPage);
  }, [filteredThreads, currentPage]);

  // Thread Actions
  const handleToggleLock = (threadId: string) => {
    const target = threads.find((t) => t.id === threadId);
    if (!target) return;

    const nextStatus = target.status === "Closed" ? "Active" : "Closed";

    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, status: nextStatus } : t))
    );

    addToast(
      nextStatus === "Closed" ? "info" : "success",
      `Thread "${target.title}" is now ${nextStatus.toLowerCase()}.`
    );
    setActiveMenuId(null);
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
            <span>Parent</span>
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
            Community discussions & moderation hub for Parent Space.
          </p>
        </div>

        {/* Search */}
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
      </header>

      {/* ── 1. AUTHOR SUMMARY BANNER / CHIP ── */}
      {authorIdParam && filteredAuthorInfo && (
        <div className="bg-white border border-[#C8225A]/20 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl ${filteredAuthorInfo.bg} ${filteredAuthorInfo.text} flex items-center justify-center font-black text-sm shrink-0 shadow-xs`}>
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

          {/* ── 2. AUDIT TOGGLE: Discussions Started vs Replies Posted ── */}
          <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
            <button
              onClick={() => setAuthorViewMode("discussions")}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                authorViewMode === "discussions"
                  ? "bg-[#C8225A] text-white shadow-xs"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Discussions Started ({baseAuthorThreads.length})</span>
            </button>

            <button
              onClick={() => setAuthorViewMode("replies")}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                authorViewMode === "replies"
                  ? "bg-[#C8225A] text-white shadow-xs"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Replies Posted ({filteredReplies.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Overview Stat Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <MessageSquare className="w-4 h-4 text-[#C8225A]" />
            <span>Discussions</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{tabCounts.All}</p>
          <p className="text-xs text-zinc-400 font-medium">total threads</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-[#3DAA5C]" />
            <span>Active Threads</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{tabCounts.Active}</p>
          <p className="text-xs text-[#3DAA5C] font-semibold">open for responses</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Lock className="w-4 h-4 text-zinc-500" />
            <span>Closed Threads</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{tabCounts.Closed}</p>
          <p className="text-xs text-zinc-400 font-medium">archived threads</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Flag className="w-4 h-4 text-rose-500" />
            <span>Reported</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{tabCounts.Reported}</p>
          <p className="text-xs text-rose-600 font-semibold">flagged for review</p>
        </div>
      </section>

      {/* ── Main Community Table / List Card ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        {/* Status Tabs Bar */}
        {(!authorIdParam || authorViewMode === "discussions") && (
          <div className="flex items-center justify-between px-6 py-3 border-b border-zinc-100 bg-zinc-50/40 flex-wrap gap-3">
            <div className="flex items-center gap-2">
              {(["All", "Active", "Closed", "Reported"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setTabFilter(tab);
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                    tabFilter === tab
                      ? "bg-[#C8225A] text-white shadow-xs"
                      : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50"
                  }`}
                >
                  {tab} ({tabCounts[tab]})
                </button>
              ))}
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
        )}

        {/* AUTHOR AUDIT VIEW: REPLIES POSTED */}
        {authorIdParam && authorViewMode === "replies" ? (
          filteredReplies.length === 0 ? (
            /* Empty State for Replies */
            <div className="p-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto">
                <MessageCircle className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-extrabold text-zinc-800">No replies posted by this parent yet.</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                  Replies posted by {filteredAuthorInfo?.name || "this author"} will appear here for moderation audit.
                </p>
                <button
                  onClick={clearAuthorFilter}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>View all community discussions</span>
                </button>
              </div>
            </div>
          ) : (
            /* Replies Audit List */
            <div className="divide-y divide-zinc-100 p-6 space-y-4">
              <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
                Posted Comments & Replies ({filteredReplies.length})
              </span>
              {filteredReplies.map((reply) => (
                <div key={reply.id} className="pt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-zinc-900">
                      On thread: <span className="text-[#C8225A]">{reply.discussionTitle}</span>
                    </span>
                    <span className="text-zinc-400 font-medium">{reply.createdAt}</span>
                  </div>
                  <p className="text-xs font-medium text-zinc-700 bg-[#F7F6FB] p-4 rounded-2xl border border-zinc-100 leading-relaxed italic">
                    "{reply.replyText}"
                  </p>
                  <div className="flex items-center gap-3 text-[11px] font-bold text-zinc-500">
                    <span className="flex items-center gap-1 text-emerald-600">
                      <ThumbsUp className="w-3 h-3" />
                      {reply.likesCount} likes
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* DISCUSSIONS VIEW (Global or Author Filtered) */
          filteredThreads.length === 0 ? (
            /* Zero State for Discussions */
            <div className="p-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto">
                <MessageSquare className="w-7 h-7" />
              </div>

              {authorIdParam ? (
                <div className="space-y-3">
                  <h3 className="text-base font-extrabold text-zinc-800">
                    No discussions started by this parent yet.
                  </h3>
                  <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                    Discussions initiated by {filteredAuthorInfo?.name || "this author"} will appear here once posted.
                  </p>
                  <button
                    onClick={clearAuthorFilter}
                    className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>View all community discussions</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold text-zinc-800">No discussions found</h3>
                  <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                    Try changing your search query or selecting a different status tab.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setTabFilter("All");
                    }}
                    className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Search & Tabs</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Discussions Table */
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                    <th className="py-3.5 px-6">Discussion Topic & Excerpt</th>
                    <th className="py-3.5 px-6">Category</th>
                    <th className="py-3.5 px-6">Author</th>
                    <th className="py-3.5 px-6">Replies</th>
                    <th className="py-3.5 px-6">Last Activity</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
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
                        <p className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors truncate">
                          {thread.title}
                        </p>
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
                          router.push(`/admin/parents/${thread.authorId}`);
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-full ${thread.authorAvatarBg} ${thread.authorAvatarText} flex items-center justify-center font-extrabold text-[10px] shrink-0`}>
                            {thread.authorInitials}
                          </div>
                          <div>
                            <p className="font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer">
                              {thread.authorName}
                            </p>
                            <p className="text-[10px] font-medium text-zinc-400">{thread.authorEmail}</p>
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
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusBadge(thread.status)}`}>
                          {thread.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/benti-circle/${thread.id}`}
                            className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
                            title="View Details & Replies"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          {/* Dynamic Lock/Unlock Toggle Button */}
                          <button
                            onClick={() => handleToggleLock(thread.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition-all cursor-pointer shadow-2xs ${
                              thread.status === "Closed"
                                ? "bg-rose-50 text-[#C8225A] border-rose-200/60 hover:bg-rose-100"
                                : "bg-zinc-100 text-zinc-600 border-zinc-200/60 hover:bg-rose-50 hover:text-[#C8225A] hover:border-rose-200/60"
                            }`}
                            title={thread.status === "Closed" ? "Click to Re-open Thread" : "Click to Lock Thread"}
                          >
                            {thread.status === "Closed" ? (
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
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* Pagination */}
        {(!authorIdParam || authorViewMode === "discussions") && filteredThreads.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/40 text-xs font-semibold text-zinc-500">
            <div>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredThreads.length)}–
              {Math.min(currentPage * itemsPerPage, filteredThreads.length)} of {filteredThreads.length} threads
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1 px-2">
                {[...Array(totalPages)].map((_, idx) => {
                  const pageNum = idx + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-7 h-7 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                        currentPage === pageNum
                          ? "bg-[#C8225A] text-white shadow-xs"
                          : "text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// ─── Main Page Component (Wrapped in Suspense) ───────────────────────────────

export default function BentiCirclePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-zinc-400">Loading Benti Circle...</div>}>
      <BentiCircleContent />
    </Suspense>
  );
}
