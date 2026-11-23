"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldAlert,
  ShieldCheck,
  Bot,
  Ban,
  CheckCircle2,
  XCircle,
  MessageSquare,
  CornerDownRight,
  Video,
  Search,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronRight as Crumb,
  Sparkles,
  AlertTriangle,
  Clock,
  Tag,
  Loader2,
  PartyPopper,
  Undo2,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  getAdminForumCategories,
  getModerationForumPosts,
  getModerationForumReplies,
  getModerationComments,
  moderateForumPost,
  moderateForumReply,
  moderateComment,
  type AdminForumCategory,
  type ModerationForumPost,
  type ModerationForumReply,
  type ModerationVideoComment,
  type ModerationListParams,
  type ApiError,
} from "@/lib/api";

// ─── Types & Constants ────────────────────────────────────────────────────────

type ViewKind = "topics" | "replies" | "comments";
type TabKey = "pending" | "ai-approved" | "admin-approved" | "rejected";

interface ModerationItem {
  id: string;
  kind: ViewKind;
  title: string | null;
  content: string;
  authorName: string;
  authorEmail: string | null;
  authorInitials: string;
  categoryName: string | null;
  parentPostId: string | null;
  parentPostTitle: string | null;
  videoTitle: string | null;
  createdAt: string;
  moderatedAt: string | null;
  decisionSource: string | null;
  moderatorId: string | null;
  moderatorName: string | null;
  moderationLabel: string | null;
  aiFlagReason: string | null;
  rejectionReason: string | null;
}

const PAGE_SIZE = 10;
const REASON_MAX = 500;

const TABS: { key: TabKey; label: string; description: string }[] = [
  { key: "pending", label: "Needs Review", description: "Held back by the AI for human review" },
  { key: "ai-approved", label: "AI Auto-Approved", description: "Auto-approved by AI — spot-check it" },
  { key: "admin-approved", label: "Admin Approved", description: "Manually approved by a human admin" },
  { key: "rejected", label: "Rejected", description: "Declined submissions and their reasons" },
];

const PRESET_REASONS = [
  "Off-topic / Spam",
  "Unsolicited medical/commercial promotion",
  "Disrespectful language",
  "Inappropriate for a family community",
  "Shares personal or identifying information",
];

const AVATAR_STYLES = [
  "bg-rose-100 text-rose-700",
  "bg-amber-100 text-amber-700",
  "bg-emerald-100 text-emerald-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700",
];

function tabToParams(tab: TabKey): Pick<ModerationListParams, "status" | "decision"> {
  if (tab === "pending") return { status: "PENDING" };
  if (tab === "ai-approved") return { status: "APPROVED", decision: "AI" };
  if (tab === "admin-approved") return { status: "APPROVED", decision: "ADMIN" };
  return { status: "REJECTED" };
}

function parseTab(value: string | null): TabKey {
  return value === "ai-approved" || value === "admin-approved" || value === "rejected" ? value : "pending";
}

function parseView(value: string | null): ViewKind {
  if (value === "replies") return "replies";
  if (value === "comments") return "comments";
  return "topics";
}

// ─── Normalisers ──────────────────────────────────────────────────────────────

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function authorOf(author: ModerationForumPost["author"]) {
  const name = author?.user?.name || author?.displayName || "Anonymous parent";
  return { name, email: author?.user?.email || null, initials: initialsOf(name) };
}

function normalisePost(p: ModerationForumPost): ModerationItem {
  const author = authorOf(p.author);
  return {
    id: p.id,
    kind: "topics",
    title: p.title,
    content: stripHtml(p.content || ""),
    authorName: author.name,
    authorEmail: author.email,
    authorInitials: author.initials,
    categoryName: p.category?.name || null,
    parentPostId: null,
    parentPostTitle: null,
    videoTitle: null,
    createdAt: p.createdAt,
    moderatedAt: p.moderatedAt || null,
    decisionSource: p.decisionSource || p.moderatedBy || null,
    moderatorId: p.moderatorId || p.moderatedById || p.reviewedById || null,
    moderatorName: p.moderatorName || p.moderator?.name || null,
    moderationLabel: p.moderationLabel || null,
    aiFlagReason: p.aiFlagReason || p.moderationReason || null,
    rejectionReason: p.rejectionReason || p.moderationReason || null,
  };
}

function normaliseReply(r: ModerationForumReply): ModerationItem {
  const author = authorOf(r.author);
  return {
    id: r.id,
    kind: "replies",
    title: null,
    content: stripHtml(r.content || ""),
    authorName: author.name,
    authorEmail: author.email,
    authorInitials: author.initials,
    categoryName: r.post?.category?.name || null,
    parentPostId: r.post?.id || r.postId || null,
    parentPostTitle: r.post?.title || null,
    videoTitle: null,
    createdAt: r.createdAt,
    moderatedAt: r.moderatedAt || null,
    decisionSource: r.decisionSource || r.moderatedBy || null,
    moderatorId: r.moderatorId || r.moderatedById || r.reviewedById || null,
    moderatorName: r.moderatorName || r.moderator?.name || null,
    moderationLabel: r.moderationLabel || null,
    aiFlagReason: r.aiFlagReason || r.moderationReason || null,
    rejectionReason: r.rejectionReason || r.moderationReason || null,
  };
}

function normaliseComment(c: ModerationVideoComment): ModerationItem {
  const name =
    c.user?.name ||
    c.author?.user?.name ||
    c.author?.name ||
    c.author?.displayName ||
    "Anonymous user";
  const email = c.user?.email || c.author?.user?.email || c.author?.email || null;
  const rawText = c.text || c.body || (typeof c.content === "string" ? c.content : "") || "";
  const videoTitle = typeof c.content === "object" && c.content ? c.content.title : null;

  return {
    id: c.id,
    kind: "comments",
    title: null,
    content: stripHtml(rawText),
    authorName: name,
    authorEmail: email,
    authorInitials: initialsOf(name),
    categoryName: null,
    parentPostId: null,
    parentPostTitle: null,
    videoTitle,
    createdAt: c.createdAt,
    moderatedAt: c.moderatedAt || null,
    decisionSource: c.decisionSource || c.moderatedBy || null,
    moderatorId: c.moderatorId || c.moderatedById || c.reviewedById || null,
    moderatorName: c.moderatorName || c.moderator?.name || null,
    moderationLabel: c.moderationLabel || null,
    aiFlagReason: c.aiFlagReason || c.moderationReason || null,
    rejectionReason: c.rejectionReason || c.moderationReason || null,
  };
}

function formatTimestamp(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "—";
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff >= 0 && diff < 60) return "Just now";
  if (diff >= 0 && diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff >= 0 && diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function avatarStyle(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return AVATAR_STYLES[Math.abs(hash) % AVATAR_STYLES.length];
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ForumModerationPage() {
  return (
    <Suspense fallback={<ModerationSkeleton />}>
      <ModerationRouteWrapper />
    </Suspense>
  );
}

/** Remounts the page when the URL query changes (e.g. clicking a bell alert while already here). */
function ModerationRouteWrapper() {
  const searchParams = useSearchParams();
  const key = `${searchParams.get("tab") ?? ""}|${searchParams.get("view") ?? ""}`;
  return (
    <ForumModerationContent
      key={key}
      initialTab={parseTab(searchParams.get("tab"))}
      initialView={parseView(searchParams.get("view"))}
    />
  );
}

function ForumModerationContent({ initialTab, initialView }: { initialTab: TabKey; initialView: ViewKind }) {
  const router = useRouter();

  // ── Filters ────────────────────────────────────────────────────────────────
  const [view, setView] = useState<ViewKind>(initialView);
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [page, setPage] = useState(1);
  const [refreshNonce, setRefreshNonce] = useState(0);

  // ── Data ───────────────────────────────────────────────────────────────────
  const [categories, setCategories] = useState<AdminForumCategory[]>([]);
  const [items, setItems] = useState<ModerationItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<TabKey, number | null>>({
    pending: null,
    "ai-approved": null,
    "admin-approved": null,
    rejected: null,
  });

  // ── Reject / override modal ────────────────────────────────────────────────
  const [modalTarget, setModalTarget] = useState<{ item: ModerationItem; mode: "reject" | "override" } | null>(null);

  // ── Toasts ─────────────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounter = useRef(0);
  const addToast = useCallback((type: ToastItem["type"], message: string) => {
    toastCounter.current += 1;
    const id = `mod-toast-${toastCounter.current}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500);
  }, []);
  const removeToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const effectiveCategory = view === "topics" ? categoryId : "all";
  const requestKey = JSON.stringify({ view, tab, search, effectiveCategory, page, refreshNonce });
  const isLoading = loadedKey !== requestKey;

  // Debounce search input (resets to page 1 whenever the term changes)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load forum categories once
  useEffect(() => {
    getAdminForumCategories()
      .then((res) => setCategories(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setCategories([]));
  }, []);

  // Load the current list
  useEffect(() => {
    let cancelled = false;
    const params: ModerationListParams = {
      ...tabToParams(tab),
      search: search || undefined,
      categoryId: effectiveCategory !== "all" ? effectiveCategory : undefined,
      page,
      limit: PAGE_SIZE,
    };

    const request =
      view === "topics"
        ? getModerationForumPosts(params).then((res) => ({
            list: (Array.isArray(res?.data) ? res.data : []).map(normalisePost),
            meta: res?.meta,
          }))
        : view === "replies"
        ? getModerationForumReplies(params).then((res) => ({
            list: (Array.isArray(res?.data) ? res.data : []).map(normaliseReply),
            meta: res?.meta,
          }))
        : getModerationComments(params).then((res) => ({
            list: (Array.isArray(res?.data) ? res.data : []).map(normaliseComment),
            meta: res?.meta,
          }));

    request
      .then(({ list, meta }) => {
        if (cancelled) return;
        setItems(list);
        setTotalPages(Math.max(1, meta?.totalPages ?? 1));
        setTotalItems(meta?.total ?? list.length);
        setFetchError(null);
      })
      .catch((err: ApiError) => {
        if (cancelled) return;
        setItems([]);
        setTotalPages(1);
        setTotalItems(0);
        setFetchError(err?.message || "Failed to load moderation queue.");
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, view, tab, search, effectiveCategory, page]);

  // Load live tab counts
  const countsKey = JSON.stringify({ view, search, effectiveCategory, refreshNonce });
  const refreshCounts = useCallback(() => {
    const fetcher =
      view === "topics"
        ? getModerationForumPosts
        : view === "replies"
        ? getModerationForumReplies
        : getModerationComments;
    const base: ModerationListParams = {
      search: search || undefined,
      categoryId: effectiveCategory !== "all" ? effectiveCategory : undefined,
      page: 1,
      limit: 1,
    };
    const keys: TabKey[] = ["pending", "ai-approved", "admin-approved", "rejected"];
    Promise.allSettled(keys.map((k) => fetcher({ ...base, ...tabToParams(k) }))).then((results) => {
      setCounts((prev) => {
        const next = { ...prev };
        results.forEach((r, idx) => {
          next[keys[idx]] =
            r.status === "fulfilled"
              ? r.value?.meta?.total ?? (Array.isArray(r.value?.data) ? r.value.data.length : 0)
              : null;
        });
        return next;
      });
    });
  }, [view, search, effectiveCategory]);

  useEffect(() => {
    refreshCounts();
    // countsKey captures refreshNonce so a manual refresh re-syncs counts too
  }, [refreshCounts, countsKey]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const changeView = (next: ViewKind) => {
    if (next === view) return;
    setView(next);
    setPage(1);
    router.replace(`/admin/forum-moderation?tab=${tab}&view=${next}`, { scroll: false });
  };

  const changeTab = (next: TabKey) => {
    if (next === tab) return;
    setTab(next);
    setPage(1);
    router.replace(`/admin/forum-moderation?tab=${next}&view=${view}`, { scroll: false });
  };

  /** Optimistically removes an item; returns a function that restores it on failure. */
  const optimisticRemove = (item: ModerationItem, destination: TabKey | null) => {
    const snapshotItems = items;
    const snapshotCounts = counts;
    const snapshotTotal = totalItems;

    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setTotalItems((t) => Math.max(0, t - 1));
    setCounts((prev) => ({
      ...prev,
      [tab]: prev[tab] !== null ? Math.max(0, (prev[tab] as number) - 1) : null,
      ...(destination && prev[destination] !== null
        ? { [destination]: (prev[destination] as number) + 1 }
        : {}),
    }));

    return () => {
      setItems(snapshotItems);
      setCounts(snapshotCounts);
      setTotalItems(snapshotTotal);
    };
  };

  const callModerate = (item: ModerationItem, status: "APPROVED" | "REJECTED", reason?: string) =>
    item.kind === "topics"
      ? moderateForumPost(item.id, { status, reason })
      : item.kind === "replies"
      ? moderateForumReply(item.id, { status, reason })
      : moderateComment(item.id, { status, reason });

  const itemNoun = (kind: ViewKind) =>
    kind === "topics" ? "Topic" : kind === "replies" ? "Reply" : "Video comment";

  const handleApprove = async (item: ModerationItem) => {
    const restore = optimisticRemove(item, "admin-approved");
    try {
      await callModerate(item, "APPROVED");
      const destination = item.kind === "comments" ? "the video page" : "Benti Circle";
      addToast("success", `${itemNoun(item.kind)} approved — moved to Admin Approved and live on ${destination}.`);
      refreshCounts();
    } catch (err) {
      restore();
      addToast("error", (err as ApiError)?.message || "Couldn't approve this item. Please try again.");
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (!modalTarget) return;
    const { item, mode } = modalTarget;
    setModalTarget(null);

    const restore = optimisticRemove(item, "rejected");
    try {
      await callModerate(item, "REJECTED", reason);
      addToast(
        "success",
        mode === "override"
          ? "Decision overridden — AI has logged this correction for future checks."
          : `${itemNoun(item.kind)} rejected — the author has been notified.`
      );
      refreshCounts();
    } catch (err) {
      restore();
      addToast("error", (err as ApiError)?.message || "Couldn't reject this item. Please try again.");
    }
  };

  const activeTabMeta = TABS.find((t) => t.key === tab)!;
  const hasFilters = Boolean(search) || effectiveCategory !== "all";

  const categoryOptions = useMemo(
    () => categories.filter((c) => c.status !== "INACTIVE" || c.id === categoryId),
    [categories, categoryId]
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-full p-6 sm:p-8 lg:p-10 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-zinc-500 font-semibold">
        <Link href="/admin/parents" className="hover:text-zinc-800 transition-colors">Parent Space</Link>
        <Crumb className="w-3.5 h-3.5 text-zinc-300" />
        <Link href="/admin/benti-circle" className="hover:text-zinc-800 transition-colors">Benti Circle</Link>
        <Crumb className="w-3.5 h-3.5 text-zinc-300" />
        <span className="text-zinc-900 font-extrabold">Forum Moderation</span>
      </nav>

      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF0F2] text-[#B31046] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">Forum Moderation</h1>
            <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1">
              Hybrid AI + human review. Your decisions publish instantly and teach the AI.
            </p>
          </div>
        </div>
        <button
          onClick={() => setRefreshNonce((n) => n + 1)}
          disabled={isLoading}
          className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-60"
        >
          <RotateCcw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#B31046]" : ""}`} />
          Refresh
        </button>
      </header>

      {/* Topics / Replies / Video Comments toggle */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-zinc-200 rounded-2xl shadow-xs">
        {(
          [
            { key: "topics", label: "Forum Topics", icon: MessageSquare },
            { key: "replies", label: "Forum Replies", icon: CornerDownRight },
            { key: "comments", label: "Video Comments", icon: Video },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => changeView(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              view === key ? "bg-[#B31046] text-white shadow-sm" : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Status tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {TABS.map(({ key, label, description }) => {
          const active = tab === key;
          const count = counts[key];
          const Icon =
            key === "pending"
              ? ShieldAlert
              : key === "ai-approved"
              ? Bot
              : key === "admin-approved"
              ? ShieldCheck
              : Ban;
          const tone =
            key === "pending"
              ? { icon: "bg-amber-50 text-amber-600", ring: "border-amber-300 ring-amber-100", badge: "bg-amber-500 text-white" }
              : key === "ai-approved"
              ? { icon: "bg-indigo-50 text-indigo-600", ring: "border-indigo-300 ring-indigo-100", badge: "bg-indigo-500 text-white" }
              : key === "admin-approved"
              ? { icon: "bg-emerald-50 text-emerald-600", ring: "border-emerald-300 ring-emerald-100", badge: "bg-emerald-600 text-white" }
              : { icon: "bg-rose-50 text-rose-600", ring: "border-rose-300 ring-rose-100", badge: "bg-rose-500 text-white" };

          return (
            <button
              key={key}
              onClick={() => changeTab(key)}
              className={`text-left bg-white rounded-2xl p-4 border transition-all cursor-pointer flex items-center gap-3.5 ${
                active ? `${tone.ring} ring-4 shadow-sm` : "border-zinc-100 hover:border-zinc-200 shadow-xs"
              }`}
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${tone.icon}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-zinc-900">{label}</span>
                  {count === null ? (
                    <span className="h-5 w-7 rounded-full bg-zinc-100 animate-pulse" />
                  ) : (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${count > 0 ? tone.badge : "bg-zinc-100 text-zinc-500"}`}>
                      {count}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium text-zinc-500 mt-0.5 truncate">{description}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-3 border border-zinc-100 shadow-xs flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={
              view === "topics"
                ? "Search topics, content or author..."
                : view === "replies"
                ? "Search replies or author..."
                : "Search comments, video title or author..."
            }
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:border-[#B31046] focus:bg-white transition-all"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-0.5 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {view === "topics" && (
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="md:w-56 px-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-700 focus:outline-hidden focus:border-[#B31046] cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Error banner */}
      {fetchError && !isLoading && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-900 font-semibold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={() => setRefreshNonce((n) => n + 1)}
            className="px-3 py-1 bg-amber-600 text-white rounded-full text-[11px] font-bold hover:bg-amber-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <ModerationListSkeleton />
      ) : items.length === 0 && !fetchError ? (
        <EmptyState tab={tab} view={view} hasFilters={hasFilters} onClear={() => { setSearchInput(""); setCategoryId("all"); }} />
      ) : (
        <div className="space-y-3">
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider px-1">
            {activeTabMeta.label} · {totalItems}{" "}
            {view === "topics"
              ? totalItems === 1
                ? "topic"
                : "topics"
              : view === "replies"
              ? totalItems === 1
                ? "reply"
                : "replies"
              : totalItems === 1
              ? "comment"
              : "comments"}
          </p>
          {items.map((item) => (
            <ModerationCard
              key={item.id}
              item={item}
              tab={tab}
              onApprove={() => handleApprove(item)}
              onReject={() => setModalTarget({ item, mode: "reject" })}
              onOverride={() => setModalTarget({ item, mode: "override" })}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-3 border border-zinc-100 shadow-xs">
          <span className="text-xs font-semibold text-zinc-500">
            Page <span className="font-black text-zinc-800">{page}</span> of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {modalTarget && (
        <RejectReasonModal
          item={modalTarget.item}
          mode={modalTarget.mode}
          onClose={() => setModalTarget(null)}
          onConfirm={handleConfirmReject}
        />
      )}
    </div>
  );
}

// ─── Moderation Card ──────────────────────────────────────────────────────────

function ModerationCard({
  item,
  tab,
  onApprove,
  onReject,
  onOverride,
}: {
  item: ModerationItem;
  tab: TabKey;
  onApprove: () => void;
  onReject: () => void;
  onOverride: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = item.content.length > 360;

  return (
    <article className="bg-white rounded-2xl border border-zinc-100 shadow-xs hover:shadow-sm transition-shadow overflow-hidden">
      <div className="p-5 space-y-3.5">
        {/* Author row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${avatarStyle(item.authorName)}`}>
            {item.authorInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-zinc-900 truncate">{item.authorName}</p>
            <p className="text-[11px] font-medium text-zinc-500 truncate">{item.authorEmail || "No email on file"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {item.categoryName && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 text-[10px] font-black uppercase tracking-wider">
                <Tag className="w-3 h-3" />
                {item.categoryName}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
              <Clock className="w-3 h-3" />
              {formatTimestamp(item.createdAt)}
            </span>
          </div>
        </div>

        {/* Status badges */}
        {tab === "pending" && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-black text-amber-800 uppercase tracking-wider text-[10px]">AI flag reason</span>
              <p className="font-semibold text-amber-900 mt-0.5">
                {item.aiFlagReason || "The AI wasn't confident enough to auto-approve this content."}
              </p>
            </div>
          </div>
        )}
        {tab === "ai-approved" && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-bold">
            <Bot className="w-3.5 h-3.5" />
            {item.moderationLabel || "Auto-approved by AI"}
            {item.moderatedAt ? ` · ${formatTimestamp(item.moderatedAt)}` : ""}
          </div>
        )}
        {tab === "admin-approved" && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            {item.moderatorName
              ? `Approved by ${item.moderatorName}`
              : item.moderationLabel || "Approved by Admin"}
            {item.moderatedAt ? ` · ${formatTimestamp(item.moderatedAt)}` : ""}
          </div>
        )}
        {tab === "rejected" && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-black text-rose-800 uppercase tracking-wider text-[10px]">
                Rejected
                {item.decisionSource === "AI"
                  ? " by AI"
                  : item.moderatorName
                  ? ` by ${item.moderatorName}`
                  : item.decisionSource === "ADMIN"
                  ? " by admin"
                  : ""}
                {item.moderatedAt ? ` · ${formatTimestamp(item.moderatedAt)}` : ""}
              </span>
              <p className="font-semibold text-rose-900 mt-0.5">{item.rejectionReason || "No reason recorded."}</p>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="space-y-1.5">
          {item.kind === "replies" && item.parentPostTitle && (
            <p className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1">
              <CornerDownRight className="w-3.5 h-3.5" />
              Reply on{" "}
              {item.parentPostId ? (
                <Link href={`/admin/benti-circle/${item.parentPostId}`} className="font-bold text-[#B31046] hover:underline truncate">
                  {item.parentPostTitle}
                </Link>
              ) : (
                <span className="font-bold text-zinc-700 truncate">{item.parentPostTitle}</span>
              )}
            </p>
          )}
          {item.kind === "comments" && item.videoTitle && (
            <p className="text-[11px] font-semibold text-zinc-500 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-[#B31046] shrink-0" />
              <span>Comment on</span>
              <span className="font-bold text-zinc-800 truncate">{item.videoTitle}</span>
            </p>
          )}
          {item.title && <h3 className="text-base font-black text-zinc-900 leading-snug">{item.title}</h3>}
          <p className={`text-sm text-zinc-700 leading-relaxed whitespace-pre-line ${!expanded && isLong ? "line-clamp-4" : ""}`}>
            {item.content || <span className="italic text-zinc-400">No content</span>}
          </p>
          {isLong && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="text-[11px] font-bold text-[#B31046] hover:underline cursor-pointer"
            >
              {expanded ? "Show less" : "Read full content"}
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      {tab !== "rejected" && (
        <div className="px-5 py-3 bg-zinc-50/70 border-t border-zinc-100 flex flex-wrap items-center justify-end gap-2">
          {tab === "pending" ? (
            <>
              <button
                onClick={onReject}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 text-xs font-extrabold transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
              <button
                onClick={onApprove}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve
              </button>
            </>
          ) : tab === "ai-approved" ? (
            <button
              onClick={onOverride}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 text-xs font-extrabold transition-colors cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
              Override &amp; Decline
            </button>
          ) : (
            <button
              onClick={onReject}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 text-xs font-extrabold transition-colors cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              Decline &amp; Take Down
            </button>
          )}
        </div>
      )}
    </article>
  );
}

// ─── Reject / Override Modal ──────────────────────────────────────────────────

function RejectReasonModal({
  item,
  mode,
  onClose,
  onConfirm,
}: {
  item: ModerationItem;
  mode: "reject" | "override";
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const trimmed = reason.trim();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const submit = () => {
    if (!trimmed || submitting) return;
    setSubmitting(true);
    onConfirm(trimmed);
  };

  const isOverride = mode === "override";
  const label = item.kind === "topics" ? "topic" : item.kind === "replies" ? "reply" : "video comment";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onMouseDown={onClose}>
      <div
        className="bg-white rounded-3xl max-w-lg w-full border border-zinc-200 shadow-2xl overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              {isOverride ? <Undo2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-black text-zinc-900">
                {isOverride ? "Override AI & decline" : `Reject this ${label}`}
              </h3>
              <p className="text-[11px] font-medium text-zinc-500">
                {isOverride
                  ? "The content is taken down immediately and the AI learns from this correction."
                  : "The author will be notified with the reason below."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100">
            <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
              {item.authorName}
            </p>
            {item.title && <p className="text-xs font-extrabold text-zinc-800 mt-0.5">{item.title}</p>}
            <p className="text-xs text-zinc-600 mt-0.5 line-clamp-2">{item.content}</p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-zinc-700">Community guideline</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_REASONS.map((preset) => {
                const selected = trimmed === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#FFF0F2] border-[#B31046] text-[#B31046]"
                        : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="reject-reason" className="text-xs font-bold text-zinc-700">
                Reason shown to the parent <span className="text-rose-500">*</span>
              </label>
              <span className={`text-[11px] font-semibold ${reason.length >= REASON_MAX ? "text-rose-600" : "text-zinc-400"}`}>
                {reason.length}/{REASON_MAX}
              </span>
            </div>
            <textarea
              id="reject-reason"
              autoFocus
              rows={4}
              maxLength={REASON_MAX}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Pick a guideline above or write a clear, kind explanation..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:border-[#B31046] resize-none"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-zinc-100 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-extrabold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!trimmed || submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
            {isOverride ? "Override & Decline" : "Reject & Notify"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Empty & Loading States ───────────────────────────────────────────────────

function EmptyState({
  tab,
  view,
  hasFilters,
  onClear,
}: {
  tab: TabKey;
  view: ViewKind;
  hasFilters: boolean;
  onClear: () => void;
}) {
  const noun = view === "topics" ? "topics" : view === "replies" ? "replies" : "video comments";
  const capNoun = view === "topics" ? "Topics" : view === "replies" ? "Replies" : "Video comments";

  if (hasFilters) {
    return (
      <div className="bg-white rounded-3xl p-10 border border-zinc-100 shadow-xs text-center flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-zinc-50 text-zinc-400 flex items-center justify-center mb-3">
          <Search className="w-6 h-6" />
        </div>
        <h3 className="text-base font-black text-zinc-900">No matching {noun}</h3>
        <p className="text-xs text-zinc-500 mt-1">Try a different search term or category.</p>
        <button
          onClick={onClear}
          className="mt-4 px-4 py-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Clear filters
        </button>
      </div>
    );
  }

  const config =
    tab === "pending"
      ? {
          icon: PartyPopper,
          tone: "bg-emerald-50 text-emerald-600",
          title: "All caught up!",
          body: `No ${noun} are waiting for review. The AI will flag anything it isn't sure about.`,
        }
      : tab === "ai-approved"
      ? {
          icon: Bot,
          tone: "bg-indigo-50 text-indigo-600",
          title: "Nothing to audit yet",
          body: `${capNoun} the AI approves automatically will appear here for spot-checks.`,
        }
      : tab === "admin-approved"
      ? {
          icon: ShieldCheck,
          tone: "bg-emerald-50 text-emerald-600",
          title: "No admin approvals yet",
          body: `${capNoun} that you manually approve from Needs Review will appear here.`,
        }
      : {
          icon: ShieldCheck,
          tone: "bg-[#FFF0F2] text-[#B31046]",
          title: "No rejections",
          body: `Declined ${noun} and the reasons given will be listed here.`,
        };
  const Icon = config.icon;

  return (
    <div className="bg-white rounded-3xl p-10 sm:p-14 border border-zinc-100 shadow-xs text-center flex flex-col items-center">
      <div className={`w-16 h-16 rounded-3xl flex items-center justify-center mb-4 ${config.tone}`}>
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-black text-zinc-900">{config.title}</h3>
      <p className="text-xs sm:text-sm text-zinc-500 mt-1.5 max-w-md">{config.body}</p>
    </div>
  );
}

function ModerationListSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="bg-white rounded-2xl border border-zinc-100 shadow-xs p-5 space-y-4 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-40 bg-zinc-200 rounded" />
              <div className="h-2.5 w-28 bg-zinc-100 rounded" />
            </div>
            <div className="h-5 w-20 bg-zinc-100 rounded-md" />
          </div>
          <div className="h-12 w-full bg-zinc-100 rounded-xl" />
          <div className="space-y-2">
            <div className="h-4 w-2/3 bg-zinc-200 rounded" />
            <div className="h-3 w-full bg-zinc-100 rounded" />
            <div className="h-3 w-5/6 bg-zinc-100 rounded" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <div className="h-8 w-24 bg-zinc-100 rounded-full" />
            <div className="h-8 w-24 bg-zinc-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ModerationSkeleton() {
  return (
    <div className="min-h-full p-6 sm:p-8 lg:p-10 space-y-6 animate-pulse">
      <div className="h-4 w-56 bg-zinc-200 rounded" />
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-zinc-200" />
        <div className="space-y-2">
          <div className="h-7 w-60 bg-zinc-200 rounded" />
          <div className="h-3 w-80 bg-zinc-100 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 bg-white border border-zinc-100 rounded-2xl" />
        ))}
      </div>
      <ModerationListSkeleton />
    </div>
  );
}
