"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  ShieldAlert,
  Bot,
  MessageSquare,
  CheckCheck,
  Loader2,
  BellOff,
} from "lucide-react";
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  type AppNotification,
} from "@/lib/api";

const POLL_INTERVAL_MS = 60_000;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseUnreadCount(
  data: { count?: number; unreadCount?: number } | number | undefined | null
): number {
  if (typeof data === "number") return data;
  if (data && typeof data === "object") return data.count ?? data.unreadCount ?? 0;
  return 0;
}

function isNotificationRead(n: AppNotification): boolean {
  return Boolean(n.isRead ?? n.read ?? n.readAt);
}

function getPayload(n: AppNotification): Record<string, unknown> {
  return (n.data || n.metadata || {}) as Record<string, unknown>;
}

/** Classifies a notification so we can pick an icon and a destination. */
function classify(n: AppNotification): "flagged" | "ai-approved" | "forum" | "other" {
  const t = (n.type || "").toUpperCase();
  if (t.includes("FLAG") || t.includes("PENDING") || t.includes("REVIEW")) return "flagged";
  if (t.includes("AI") && t.includes("APPROV")) return "ai-approved";
  if (t.includes("FORUM") || t.includes("REPLY") || t.includes("COMMENT") || t.includes("MODERAT")) return "forum";
  return "other";
}

function getNotificationView(n: AppNotification): "topics" | "replies" | "comments" {
  const t = (n.type || "").toUpperCase();
  const payload = getPayload(n);
  if (t.includes("COMMENT") || Boolean(payload.commentId) || payload.targetType === "COMMENT") {
    return "comments";
  }
  if (t.includes("REPLY") || Boolean(payload.replyId) || payload.targetType === "REPLY") {
    return "replies";
  }
  return "topics";
}

function getDestination(n: AppNotification): string | null {
  const kind = classify(n);
  const view = getNotificationView(n);
  if (kind === "flagged") return `/admin/forum-moderation?tab=pending&view=${view}`;
  if (kind === "ai-approved") return `/admin/forum-moderation?tab=ai-approved&view=${view}`;
  if (kind === "forum") return `/admin/forum-moderation?view=${view}`;
  return null;
}

function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (isNaN(diff) || diff < 0) return "Just now";
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function NotificationBell() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState(false);

  const refreshCount = useCallback(() => {
    getUnreadNotificationCount()
      .then((res) => setUnreadCount(parseUnreadCount(res?.data)))
      .catch(() => {
        // Silent: the bell simply shows no badge if the endpoint is unavailable
      });
  }, []);

  // Initial fetch + polling
  useEffect(() => {
    refreshCount();
    const interval = setInterval(refreshCount, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refreshCount]);

  // Close dropdown on outside click / Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const loadList = () => {
    setIsLoadingList(true);
    setListError(false);
    getNotifications(1, 15)
      .then((res) => setItems(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setListError(true))
      .finally(() => setIsLoadingList(false));
  };

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      loadList();
      refreshCount();
    }
  };

  const handleItemClick = (n: AppNotification) => {
    if (!isNotificationRead(n)) {
      setItems((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, isRead: true, read: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      markNotificationRead(n.id).catch(() => refreshCount());
    }
    const destination = getDestination(n);
    setIsOpen(false);
    if (destination) router.push(destination);
  };

  const handleMarkAll = () => {
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true, read: true })));
    setUnreadCount(0);
    markAllNotificationsRead().catch(() => refreshCount());
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={handleToggle}
        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
        className={`relative p-2 rounded-full transition-colors cursor-pointer ${
          isOpen ? "bg-[#FFF0F2] text-[#B31046]" : "text-zinc-500 hover:bg-zinc-100"
        }`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B31046] text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-zinc-100 shadow-[0_20px_50px_rgba(0,0,0,0.12)] z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-zinc-900">Notifications</h3>
              <p className="text-[11px] font-semibold text-zinc-400">
                {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B31046] hover:bg-[#FFF0F2] px-2 py-1 rounded-lg transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {isLoadingList ? (
              <div className="p-3 space-y-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex gap-3 p-2 animate-pulse">
                    <div className="w-9 h-9 rounded-xl bg-zinc-100 shrink-0" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-3 w-3/4 bg-zinc-100 rounded" />
                      <div className="h-2.5 w-1/2 bg-zinc-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-zinc-500">Couldn&apos;t load notifications.</p>
                <button
                  onClick={loadList}
                  className="text-[11px] font-bold text-[#B31046] hover:underline cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center gap-2">
                <div className="w-11 h-11 rounded-2xl bg-zinc-50 text-zinc-300 flex items-center justify-center">
                  <BellOff className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-zinc-600">No notifications yet</p>
                <p className="text-[11px] text-zinc-400">
                  Flagged posts and AI activity will show up here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-zinc-50">
                {items.map((n) => {
                  const kind = classify(n);
                  const read = isNotificationRead(n);
                  const Icon =
                    kind === "flagged" ? ShieldAlert : kind === "ai-approved" ? Bot : kind === "forum" ? MessageSquare : Bell;
                  const iconStyle =
                    kind === "flagged"
                      ? "bg-amber-50 text-amber-600"
                      : kind === "ai-approved"
                      ? "bg-indigo-50 text-indigo-600"
                      : "bg-[#FFF0F2] text-[#B31046]";
                  const text = n.message || n.body || "";

                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => handleItemClick(n)}
                        className={`w-full text-left flex gap-3 px-4 py-3 transition-colors cursor-pointer ${
                          read ? "hover:bg-zinc-50" : "bg-[#FFF0F2]/30 hover:bg-[#FFF0F2]/60"
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-xs leading-snug ${read ? "font-semibold text-zinc-700" : "font-black text-zinc-900"}`}>
                              {n.title || (kind === "flagged" ? "Post flagged for review" : "New activity")}
                            </p>
                            {!read && <span className="w-2 h-2 rounded-full bg-[#B31046] shrink-0 mt-1" />}
                          </div>
                          {text && (
                            <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">{text}</p>
                          )}
                          <p className="text-[10px] font-semibold text-zinc-400 mt-1">
                            {formatRelative(n.createdAt)}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-zinc-100 p-2">
            <button
              onClick={() => {
                setIsOpen(false);
                router.push("/admin/forum-moderation");
              }}
              className="w-full text-center text-xs font-bold text-zinc-600 hover:text-[#B31046] hover:bg-[#FFF0F2]/60 py-2 rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              {isLoadingList ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
              Open Forum Moderation
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
