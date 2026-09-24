"use client";

import React, { useState, useEffect, useMemo } from "react";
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
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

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
}

export interface ThreadDetail {
  id: string;
  title: string;
  category: string;
  parentSuggestedTopic?: string;
  status: "Active" | "Closed" | "Reported";
  authorId: string;
  authorName: string;
  authorEmail: string;
  authorInitials: string;
  authorAvatarBg: string;
  authorAvatarText: string;
  createdAt: string;
  lastActivity: string;
  likesCount: number;
  openingContent: string;
  replies: ThreadReply[];
}

export const OFFICIAL_CATEGORIES = [
  "Faith & Prayer at Home",
  "Sleep & Routines",
  "Toddler Behavior",
  "Milestones & Learning",
  "Nutrition & Feeding",
  "General Parenting",
  "Other",
];

// ─── Sample Threads Database ──────────────────────────────────────────────────

const THREADS_DATABASE: Record<string, ThreadDetail> = {
  "disc-101": {
    id: "disc-101",
    title: "How do you encourage your child to pray before bedtime?",
    category: "Faith & Prayer at Home",
    status: "Active",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorInitials: "SJ",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    createdAt: "September 20, 2026 at 4:30 PM",
    lastActivity: "3 hours ago",
    likesCount: 18,
    openingContent:
      "We've been struggling to keep our 3-year-old focused during evening prayers. She often gets distracted by toys or bedtime stories. Any creative tips, simple prayer routines, or bedtime habits that worked for your family?",
    replies: [
      {
        id: "rep-101",
        authorId: "parent-2",
        authorName: "David Williams",
        authorEmail: "david.williams@email.com",
        authorInitials: "DW",
        authorAvatarBg: "bg-blue-50",
        authorAvatarText: "text-[#2B7ED4]",
        content:
          "We started using a 3-finger bedtime gratitude rule: name one thing you liked today, one person you want to bless, and one simple thank-you to God. It keeps it interactive and under 2 minutes!",
        createdAt: "Sep 20, 2026 at 5:15 PM",
        likesCount: 9,
        status: "Active",
      },
      {
        id: "rep-102",
        authorId: "parent-3",
        authorName: "Grace Okafor",
        authorEmail: "grace.okafor@email.com",
        authorInitials: "GO",
        authorAvatarBg: "bg-emerald-50",
        authorAvatarText: "text-[#3DAA5C]",
        content:
          "Singing a short prayer song right after putting toys in the storage box creates a smooth transition signal before lights out.",
        createdAt: "Sep 21, 2026 at 8:00 AM",
        likesCount: 6,
        status: "Active",
      },
      {
        id: "rep-103",
        authorId: "parent-4",
        authorName: "Michael Adeyemi",
        authorEmail: "michael.adeyemi@email.com",
        authorInitials: "MA",
        authorAvatarBg: "bg-purple-50",
        authorAvatarText: "text-purple-700",
        content:
          "Holding hands in a small family circle works wonders for our kids. It signals that prayer time is sacred and focused.",
        createdAt: "Sep 22, 2026 at 9:30 PM",
        likesCount: 12,
        status: "Active",
      },
    ],
  },

  "disc-102": {
    id: "disc-102",
    title: "Bible activities for toddlers under 3 years?",
    category: "Milestones & Learning",
    status: "Closed",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorInitials: "SJ",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    createdAt: "September 15, 2026 at 2:00 PM",
    lastActivity: "Yesterday",
    likesCount: 14,
    openingContent:
      "Looking for short hands-on craft activities that introduce basic Bible stories to toddlers without overwhelming them. What sensory materials do you use?",
    replies: [
      {
        id: "rep-201",
        authorId: "parent-5",
        authorName: "Esther Brown",
        authorEmail: "esther.brown@email.com",
        authorInitials: "EB",
        authorAvatarBg: "bg-amber-50",
        authorAvatarText: "text-amber-700",
        content:
          "Finger painting Noah's ark with washable paints! Kids love colors and it pairs naturally with the story of God's promise.",
        createdAt: "Sep 16, 2026 at 11:20 AM",
        likesCount: 7,
        status: "Active",
      },
    ],
  },

  "disc-201": {
    id: "disc-201",
    title: "Managing screen time for toddlers during weekends",
    category: "Other",
    parentSuggestedTopic: "Screen Time Management",
    status: "Active",
    authorId: "parent-2",
    authorName: "David Williams",
    authorEmail: "david.williams@email.com",
    authorInitials: "DW",
    authorAvatarBg: "bg-blue-50",
    authorAvatarText: "text-[#2B7ED4]",
    createdAt: "September 22, 2026 at 9:00 AM",
    lastActivity: "5 hours ago",
    likesCount: 8,
    openingContent:
      "How do you balance educational app time with outdoor play on Saturdays? We want to establish clear boundaries for screen time.",
    replies: [
      {
        id: "rep-301",
        authorId: "parent-1",
        authorName: "Sarah Johnson",
        authorEmail: "sarah.johnson@email.com",
        authorInitials: "SJ",
        authorAvatarBg: "bg-[#FFF0F2]",
        authorAvatarText: "text-[#C8225A]",
        content:
          "We set a 20-minute timer for Bentlab videos after morning breakfast, and then transition to outdoor garden play!",
        createdAt: "Sep 22, 2026 at 10:15 AM",
        likesCount: 4,
        status: "Active",
      },
    ],
  },

  "disc-202": {
    id: "disc-202",
    title: "Incorporating faith teachings in daily homeschooling",
    category: "Other",
    parentSuggestedTopic: "Homeschooling & Faith",
    status: "Active",
    authorId: "parent-3",
    authorName: "Grace Okafor",
    authorEmail: "grace.okafor@email.com",
    authorInitials: "GO",
    authorAvatarBg: "bg-emerald-50",
    authorAvatarText: "text-[#3DAA5C]",
    createdAt: "September 23, 2026 at 11:00 AM",
    lastActivity: "Yesterday",
    likesCount: 11,
    openingContent:
      "What devotionals or Christian curriculum add-ons do you use for young early learners at home?",
    replies: [],
  },

  "disc-203": {
    id: "disc-203",
    title: "Dealing with sudden potty training setbacks",
    category: "Other",
    parentSuggestedTopic: "Potty Training Regressions",
    status: "Active",
    authorId: "parent-4",
    authorName: "Michael Adeyemi",
    authorEmail: "michael.adeyemi@email.com",
    authorInitials: "MA",
    authorAvatarBg: "bg-purple-50",
    authorAvatarText: "text-purple-700",
    createdAt: "September 20, 2026 at 3:15 PM",
    lastActivity: "4 days ago",
    likesCount: 6,
    openingContent:
      "Our 2.5-year-old was fully trained for 2 months and suddenly started having daily accidents. Any advice?",
    replies: [],
  },
};

// Default Fallback Record
const FALLBACK_THREAD: ThreadDetail = {
  id: "disc-fallback",
  title: "Discussion Topic",
  category: "General Parenting",
  status: "Active",
  authorId: "parent-1",
  authorName: "Sarah Johnson",
  authorEmail: "sarah.johnson@email.com",
  authorInitials: "SJ",
  authorAvatarBg: "bg-[#FFF0F2]",
  authorAvatarText: "text-[#C8225A]",
  createdAt: "September 20, 2026",
  lastActivity: "Recently",
  likesCount: 5,
  openingContent: "Community discussion thread content.",
  replies: [],
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ThreadDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "disc-101";

  // State
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [deletingReply, setDeletingReply] = useState<ThreadReply | null>(null);
  const [isDeleteThreadModalOpen, setIsDeleteThreadModalOpen] = useState<boolean>(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);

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

  // Load Thread Data
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      const found = THREADS_DATABASE[rawId] || {
        ...FALLBACK_THREAD,
        id: rawId,
        title: rawId.startsWith("disc-") ? `Discussion ${rawId.split("-")[1]}` : "Community Thread",
      };
      setThread(found);
      setIsLoading(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [rawId]);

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

  // Click outside listener for category dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest(".category-dropdown-container")) {
        setIsCategoryDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Category Change Handler
  const handleChangeCategory = (newCat: string) => {
    if (!thread) return;
    setThread((prev) => (prev ? { ...prev, category: newCat } : null));
    setIsCategoryDropdownOpen(false);
    addToast("success", `Discussion category updated to ${newCat}`);
  };

  // Lock/Unlock Toggle
  const handleToggleLock = () => {
    if (!thread) return;
    const nextStatus = thread.status === "Closed" ? "Active" : "Closed";
    setThread((prev) => (prev ? { ...prev, status: nextStatus } : null));

    addToast(
      nextStatus === "Closed" ? "info" : "success",
      `Thread is now ${nextStatus === "Closed" ? "locked" : "unlocked/active"}.`
    );
  };

  // Delete Reply Handler
  const handleConfirmDeleteReply = () => {
    if (!deletingReply || !thread) return;

    const targetAuthor = deletingReply.authorName;
    setThread((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        replies: prev.replies.filter((r) => r.id !== deletingReply.id),
      };
    });

    addToast("success", `Reply by ${targetAuthor} deleted successfully.`);
    setDeletingReply(null);
  };

  // Delete Thread Handler
  const handleConfirmDeleteThread = () => {
    if (!thread) return;
    addToast("info", `Thread "${thread.title}" has been deleted.`);
    setIsDeleteThreadModalOpen(false);
    setTimeout(() => {
      router.push("/admin/benti-circle");
    }, 500);
  };

  if (isLoading || !thread) {
    return <ThreadDetailsSkeleton />;
  }

  const isClosed = thread.status === "Closed";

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
            className="hover:text-[#C8225A] transition-colors cursor-pointer"
          >
            Benti Circle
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
                {thread.category === "Other" && thread.parentSuggestedTopic && (
                  <span className="text-purple-700 font-semibold text-[11px] ml-1 bg-purple-100/80 px-2 py-0.5 rounded-full border border-purple-200">
                    Suggested: "{thread.parentSuggestedTopic}"
                  </span>
                )}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${getStatusBadge(thread.status)}`}>
                ● {thread.status}
              </span>
            </div>
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight leading-snug">
              {thread.title}
            </h1>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-3 self-end md:self-auto shrink-0 flex-wrap">
            {/* Change Category Dropdown Button */}
            <div className="relative category-dropdown-container">
              <button
                onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-extrabold bg-zinc-100 hover:bg-zinc-200 text-zinc-800 transition-all cursor-pointer shadow-xs border border-zinc-200/80"
              >
                <Tag className="w-4 h-4 text-zinc-600" />
                <span>Change Category</span>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform duration-200 ${isCategoryDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {isCategoryDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-zinc-100 py-2 z-40 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-2 border-b border-zinc-100">
                    <p className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider">Select Category</p>
                  </div>
                  <div className="max-h-60 overflow-y-auto py-1">
                    {OFFICIAL_CATEGORIES.map((cat) => {
                      const isSelected = thread.category === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => handleChangeCategory(cat)}
                          className={`w-full text-left px-4 py-2.5 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-purple-50 text-purple-700"
                              : "text-zinc-700 hover:bg-zinc-50"
                          }`}
                        >
                          <span>{cat}</span>
                          {isSelected && <Check className="w-4 h-4 text-purple-700" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Lock/Unlock Toggle */}
            {/* Dynamic Lock/Unlock Toggle */}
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
                  <span>Unlock & Re-open</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Lock Thread</span>
                </>
              )}
            </button>

            {/* Delete Thread */}
            <button
              onClick={() => setIsDeleteThreadModalOpen(true)}
              className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-rose-50 text-zinc-500 hover:text-[#C8225A] transition-colors cursor-pointer"
              title="Delete Thread"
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
                <Link
                  href={`/admin/parents/${thread.authorId}`}
                  className="text-sm font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer"
                >
                  {thread.authorName}
                </Link>
                <span className="text-[10px] font-extrabold text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded-md">
                  Author
                </span>
              </div>
              <p className="text-xs font-semibold text-zinc-400">{thread.authorEmail}</p>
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
            {thread.replies.length} replies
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
              Community responses posted under this thread.
            </p>
          </div>
          <span className="px-3 py-1 bg-zinc-100 text-zinc-700 rounded-full text-xs font-bold">
            {thread.replies.length} {thread.replies.length === 1 ? "reply" : "replies"}
          </span>
        </div>

        {/* Zero State for Replies */}
        {thread.replies.length === 0 ? (
          <div className="p-12 text-center space-y-3 border border-dashed border-zinc-200 rounded-2xl">
            <MessageCircle className="w-8 h-8 text-zinc-300 mx-auto" />
            <h3 className="text-sm font-extrabold text-zinc-800">No replies posted to this discussion yet.</h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto font-medium">
              Replies from parents will appear here for moderation audit.
            </p>
          </div>
        ) : (
          /* Replies List */
          <div className="space-y-4">
            {thread.replies.map((reply) => (
              <div
                key={reply.id}
                className="p-5 rounded-2xl bg-[#F7F6FB] border border-zinc-100 hover:border-purple-200 transition-colors space-y-3"
              >
                {/* Reply Author Header */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl ${reply.authorAvatarBg} ${reply.authorAvatarText} flex items-center justify-center font-black text-xs shrink-0 shadow-xs`}
                    >
                      {reply.authorInitials}
                    </div>
                    <div>
                      <Link
                        href={`/admin/parents/${reply.authorId}`}
                        className="text-xs font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer"
                      >
                        {reply.authorName}
                      </Link>
                      <p className="text-[11px] font-medium text-zinc-400">{reply.authorEmail}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-[11px] font-semibold text-zinc-400">{reply.createdAt}</span>

                    {/* Delete Reply Button */}
                    <button
                      onClick={() => setDeletingReply(reply)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-extrabold transition-all cursor-pointer shadow-xs"
                      title="Delete Reply"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Reply</span>
                    </button>
                  </div>
                </div>

                {/* Reply Content Body */}
                <p className="text-xs text-zinc-800 font-medium leading-relaxed bg-white p-4 rounded-xl border border-zinc-100 italic">
                  "{reply.content}"
                </p>

                {/* Reply Reaction Bar */}
                <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-600">
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{reply.likesCount} likes</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 4. CONFIRMATION MODAL: DELETE REPLY ── */}
      {deletingReply && (
        <div
          onClick={() => setDeletingReply(null)}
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
                onClick={() => setDeletingReply(null)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteReply}
                className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
              >
                Delete Reply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 5. CONFIRMATION MODAL: DELETE THREAD ── */}
      {isDeleteThreadModalOpen && (
        <div
          onClick={() => setIsDeleteThreadModalOpen(false)}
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
                <h3 className="text-base font-extrabold text-zinc-900">Delete Discussion Thread?</h3>
              </div>
              <button
                onClick={() => setIsDeleteThreadModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              Are you sure you want to delete the thread{" "}
              <span className="font-extrabold text-zinc-900">"{thread.title}"</span>? This will remove the thread and all associated replies.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setIsDeleteThreadModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteThread}
                className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
              >
                Delete Thread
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
