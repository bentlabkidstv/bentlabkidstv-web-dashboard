"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  UserCheck,
  Bell,
  Clock,
  MessageSquare,
  MessageCircle,
  MoreVertical,
  AlertTriangle,
  X,
  CheckCircle2,
  Ban,
  Copy,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Baby,
  Calendar,
  Phone,
  Mail,
  Shield,
  Activity,
  Send,
  Heart,
  BookOpen,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ChildProfile {
  id: string;
  name: string;
  age: string;
  stage: string;
  bentiFrequency: "Daily" | "Weekly";
  lastUpdate: string;
  avatarBg: string;
  avatarText: string;
  avatarInitials: string;
}

export interface BentiUpdateItem {
  id: string;
  category: string;
  childName: string;
  preview: string;
  date: string;
  status: "Delivered" | "Scheduled" | "Failed";
}

export interface CircleDiscussionItem {
  id: string;
  title: string;
  repliesCount: number;
  status: "Active" | "Closed";
  lastActivity: string;
}

export interface ActivityTimelineItem {
  id: string;
  date: string;
  title: string;
  type: "update" | "circle" | "account";
}

export interface ParentDetail {
  id: string;
  parentIdFormatted: string;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
  status: "Active" | "Suspended";
  avatarInitials: string;
  avatarColorBg: string;
  avatarColorText: string;

  // Benti Settings
  bentiFrequency: "Daily" | "Weekly";
  preferredTime: string;
  bentiStatus: "Active" | "Paused";
  lastBentiUpdate: string;
  nextBentiUpdate: string;

  // Stats
  discussionsCount: number;
  repliesCount: number;
  lastCircleActivityTime: string;

  // Linked Entities
  children: ChildProfile[];
  recentUpdates: BentiUpdateItem[];
  recentDiscussions: CircleDiscussionItem[];
  recentActivityTimeline: ActivityTimelineItem[];
}

// ─── Demo Data Registry ───────────────────────────────────────────────────────

const PARENT_DATABASE: Record<string, ParentDetail> = {
  "parent-1": {
    id: "parent-1",
    parentIdFormatted: "PARENT-00124",
    name: "Sarah Johnson",
    email: "sarah.johnson@email.com",
    phone: "+234 801 234 5678",
    joinedAt: "September 12, 2026",
    status: "Active",
    avatarInitials: "SJ",
    avatarColorBg: "bg-[#FFF0F2]",
    avatarColorText: "text-[#C8225A]",
    bentiFrequency: "Weekly",
    preferredTime: "7:00 PM",
    bentiStatus: "Active",
    lastBentiUpdate: "September 23, 2026",
    nextBentiUpdate: "September 30, 2026",
    discussionsCount: 4,
    repliesCount: 18,
    lastCircleActivityTime: "2 hours ago",
    children: [
      {
        id: "child-1",
        name: "Amara Johnson",
        age: "3 years, 4 months",
        stage: "Early Childhood",
        bentiFrequency: "Weekly",
        lastUpdate: "Sep 23, 2026",
        avatarBg: "bg-purple-100",
        avatarText: "text-purple-700",
        avatarInitials: "AJ",
      },
      {
        id: "child-2",
        name: "Daniel Johnson",
        age: "8 months",
        stage: "Infant",
        bentiFrequency: "Weekly",
        lastUpdate: "Sep 23, 2026",
        avatarBg: "bg-blue-100",
        avatarText: "text-[#2B7ED4]",
        avatarInitials: "DJ",
      },
    ],
    recentUpdates: [
      {
        id: "up-1",
        category: "Growth & Development",
        childName: "Amara — 3 years, 4 months",
        preview: "At this stage, children are continuing to develop fine motor skills, curiosity, and imaginative storytelling...",
        date: "September 23, 2026",
        status: "Delivered",
      },
      {
        id: "up-2",
        category: "Faith at Home",
        childName: "Amara — 3 years, 4 months",
        preview: "Today's family activity focuses on gratitude and simple bedtime prayers to build early faith routines...",
        date: "September 20, 2026",
        status: "Delivered",
      },
      {
        id: "up-3",
        category: "Infant Care & Milestones",
        childName: "Daniel — 8 months",
        preview: "Your baby is exploring textures and babbling new sound combinations during play time...",
        date: "September 18, 2026",
        status: "Delivered",
      },
    ],
    recentDiscussions: [
      {
        id: "disc-1",
        title: "How do you encourage your child to pray before bedtime?",
        repliesCount: 12,
        status: "Active",
        lastActivity: "3 hours ago",
      },
      {
        id: "disc-2",
        title: "Bible activities for toddlers?",
        repliesCount: 8,
        status: "Closed",
        lastActivity: "Yesterday",
      },
      {
        id: "disc-3",
        title: "Activities for a 4-year-old?",
        repliesCount: 6,
        status: "Closed",
        lastActivity: "3 days ago",
      },
    ],
    recentActivityTimeline: [
      {
        id: "act-1",
        date: "September 24, 2026",
        title: "Benti update scheduled for next delivery cycle",
        type: "update",
      },
      {
        id: "act-2",
        date: "September 23, 2026",
        title: "Benti update 'Growth & Development' delivered to mobile app",
        type: "update",
      },
      {
        id: "act-3",
        date: "September 22, 2026",
        title: "Replied to a Benti Circle discussion: 'Bedtime routines'",
        type: "circle",
      },
      {
        id: "act-4",
        date: "September 20, 2026",
        title: "Created a new Benti Circle discussion: 'Bedtime prayer habits'",
        type: "circle",
      },
      {
        id: "act-5",
        date: "September 12, 2026",
        title: "Activated Parent Space account via Bentlab Kids TV app",
        type: "account",
      },
    ],
  },

  "parent-2": {
    id: "parent-2",
    parentIdFormatted: "PARENT-00125",
    name: "David Williams",
    email: "david.williams@email.com",
    phone: "+234 802 987 6543",
    joinedAt: "September 14, 2026",
    status: "Active",
    avatarInitials: "DW",
    avatarColorBg: "bg-blue-50",
    avatarColorText: "text-[#2B7ED4]",
    bentiFrequency: "Daily",
    preferredTime: "8:00 AM",
    bentiStatus: "Active",
    lastBentiUpdate: "September 24, 2026",
    nextBentiUpdate: "September 25, 2026",
    discussionsCount: 2,
    repliesCount: 9,
    lastCircleActivityTime: "5 hours ago",
    children: [
      {
        id: "child-3",
        name: "Ethan Williams",
        age: "2 years",
        stage: "Toddler",
        bentiFrequency: "Daily",
        lastUpdate: "Sep 24, 2026",
        avatarBg: "bg-amber-100",
        avatarText: "text-amber-700",
        avatarInitials: "EW",
      },
    ],
    recentUpdates: [
      {
        id: "up-4",
        category: "Language & Words",
        childName: "Ethan — 2 years",
        preview: "Toddlers love repeating rhythm and simple words during daily storytime...",
        date: "September 24, 2026",
        status: "Delivered",
      },
    ],
    recentDiscussions: [
      {
        id: "disc-4",
        title: "Managing screen time for toddlers during weekends",
        repliesCount: 5,
        status: "Active",
        lastActivity: "5 hours ago",
      },
    ],
    recentActivityTimeline: [
      {
        id: "act-6",
        date: "September 24, 2026",
        title: "Daily Benti update delivered",
        type: "update",
      },
      {
        id: "act-7",
        date: "September 14, 2026",
        title: "Activated Parent Space account",
        type: "account",
      },
    ],
  },
};

// Default fallback parent profile for unknown IDs
const FALLBACK_PARENT: ParentDetail = {
  ...PARENT_DATABASE["parent-1"],
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ParentDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "parent-1";

  // Data & State
  const [parent, setParent] = useState<ParentDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState<boolean>(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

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

  // Load Parent Data
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      const found = PARENT_DATABASE[rawId] || {
        ...FALLBACK_PARENT,
        id: rawId,
        parentIdFormatted: rawId.startsWith("PARENT-") ? rawId : `PARENT-${rawId.slice(0, 5).toUpperCase()}`,
      };
      setParent(found);
      setIsLoading(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [rawId]);

  // Click Outside Handler for More Dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard Escape listener for Modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsSuspendModalOpen(false);
        setIsMoreMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Action Handlers
  const handleToggleSuspend = () => {
    if (!parent) return;

    const nextStatus = parent.status === "Active" ? "Suspended" : "Active";
    setParent((prev) => (prev ? { ...prev, status: nextStatus } : null));

    if (nextStatus === "Suspended") {
      addToast("info", `${parent.name} has been suspended.`);
    } else {
      addToast("success", `${parent.name} has been reactivated.`);
    }

    setIsSuspendModalOpen(false);
  };

  const handleCopyParentId = () => {
    if (!parent) return;
    navigator.clipboard.writeText(parent.parentIdFormatted);
    addToast("success", `Copied Parent ID: ${parent.parentIdFormatted}`);
    setIsMoreMenuOpen(false);
  };

  if (isLoading || !parent) {
    return <ParentDetailsSkeleton />;
  }

  const isSuspended = parent.status === "Suspended";

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. Page Header ── */}
      <div className="space-y-4">
        {/* Back Button */}
        <div>
          <button
            onClick={() => router.push("/admin/parents")}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-500 hover:text-[#C8225A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Parents</span>
          </button>
        </div>

        {/* Main Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs">
          {/* Identity Info */}
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl ${parent.avatarColorBg} ${parent.avatarColorText} flex items-center justify-center font-black text-lg shadow-xs shrink-0`}
            >
              {parent.avatarInitials}
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-black text-zinc-900 tracking-tight">{parent.name}</h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isSuspended
                      ? "bg-rose-50 text-[#C8225A] border border-rose-200/60"
                      : "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60"
                  }`}
                >
                  ● {parent.status}
                </span>
              </div>
              <p className="text-xs font-semibold text-zinc-500 mt-1">
                Parent since {parent.joinedAt}
              </p>
            </div>
          </div>

          {/* Action Buttons (Right) */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            {/* Primary Action Button */}
            <button
              onClick={() => setIsSuspendModalOpen(true)}
              className={`px-5 py-2.5 rounded-full text-xs font-extrabold transition-all cursor-pointer shadow-xs ${
                isSuspended
                  ? "bg-[#3DAA5C] hover:bg-emerald-700 text-white"
                  : "bg-[#FFF0F2] text-[#C8225A] hover:bg-rose-100 border border-[#C8225A]/20"
              }`}
            >
              {isSuspended ? "Reactivate Parent" : "Suspend Parent"}
            </button>

            {/* More Dropdown */}
            <div className="relative" ref={moreMenuRef}>
              <button
                onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
                className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-colors cursor-pointer"
                title="More options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {isMoreMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border border-zinc-100 shadow-xl z-30 py-2 text-left space-y-0.5 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      setIsSuspendModalOpen(true);
                    }}
                    className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      isSuspended ? "text-emerald-600 hover:bg-emerald-50" : "text-rose-600 hover:bg-rose-50"
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{isSuspended ? "Reactivate Parent" : "Suspend Parent"}</span>
                  </button>

                  <Link
                    href={`/app-users?search=${encodeURIComponent(parent.email)}`}
                    onClick={() => setIsMoreMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-[#FFF0F2] hover:text-[#C8225A] transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View App User</span>
                  </Link>

                  <button
                    onClick={handleCopyParentId}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-[#FFF0F2] hover:text-[#C8225A] transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Parent ID</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Overview Stat Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Children */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
              <Baby className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Children</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">{parent.children.length}</p>
            <p className="text-xs text-zinc-400 font-medium mt-1">linked profiles</p>
          </div>
        </div>

        {/* Card 2: Benti Updates */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#2B7ED4] shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Benti Updates</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">{parent.bentiFrequency}</p>
            <p className="text-xs text-[#2B7ED4] font-semibold mt-1">frequency setting</p>
          </div>
        </div>

        {/* Card 3: Circle Discussions */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF0F2] flex items-center justify-center text-[#C8225A] shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Discussions</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">{parent.discussionsCount}</p>
            <p className="text-xs text-zinc-400 font-medium mt-1">discussions started</p>
          </div>
        </div>

        {/* Card 4: Circle Replies */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-[#3DAA5C] shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Circle Replies</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">{parent.repliesCount}</p>
            <p className="text-xs text-[#3DAA5C] font-semibold mt-1">community responses</p>
          </div>
        </div>
      </section>

      {/* ── 3. Two-Column Content Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT COLUMN (4 / 12 cols on desktop) ── */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card A: Parent Information */}
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
            <h2 className="text-base font-extrabold text-zinc-900 border-b border-zinc-100 pb-3">
              Parent Information
            </h2>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Full Name</span>
                <p className="text-sm font-extrabold text-zinc-900 mt-0.5">{parent.name}</p>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Email Address</span>
                <p className="font-bold text-zinc-700 mt-0.5 select-all">{parent.email}</p>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Phone Number</span>
                <p className="font-bold text-zinc-700 mt-0.5">{parent.phone}</p>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Parent ID</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="font-mono font-bold text-[#C8225A] bg-[#FFF0F2] px-2.5 py-1 rounded-md text-[11px]">
                    {parent.parentIdFormatted}
                  </p>
                  <button
                    onClick={handleCopyParentId}
                    className="text-zinc-400 hover:text-zinc-600 p-1 cursor-pointer"
                    title="Copy Parent ID"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Joined Parent Space</span>
                <p className="font-bold text-zinc-700 mt-0.5">{parent.joinedAt}</p>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Account Status</span>
                <span
                  className={`inline-block mt-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    isSuspended ? "bg-rose-50 text-[#C8225A]" : "bg-emerald-50 text-[#3DAA5C]"
                  }`}
                >
                  {parent.status}
                </span>
              </div>
            </div>
          </div>

          {/* Card B: Benti Settings */}
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-zinc-900">Benti</h2>
              <p className="text-xs font-semibold text-zinc-400 mt-0.5">Personalized updates for this parent.</p>
            </div>

            <div className="space-y-3 text-xs divide-y divide-zinc-50">
              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-zinc-500">Update Frequency</span>
                <span className="font-extrabold text-zinc-900 px-2.5 py-1 bg-blue-50 text-[#2B7ED4] rounded-full text-[11px]">
                  {parent.bentiFrequency}
                </span>
              </div>

              <div className="flex items-center justify-between pt-3">
                <span className="font-bold text-zinc-500">Preferred Time</span>
                <span className="font-extrabold text-zinc-800">{parent.preferredTime}</span>
              </div>

              <div className="flex items-center justify-between pt-3">
                <span className="font-bold text-zinc-500">Status</span>
                <span className="font-extrabold text-[#3DAA5C]">{parent.bentiStatus}</span>
              </div>

              <div className="flex items-center justify-between pt-3">
                <span className="font-bold text-zinc-500">Last Update</span>
                <span className="font-semibold text-zinc-700">{parent.lastBentiUpdate}</span>
              </div>

              <div className="flex items-center justify-between pt-3">
                <span className="font-bold text-zinc-500">Next Update</span>
                <span className="font-semibold text-zinc-700">{parent.nextBentiUpdate}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-100">
              <button
                onClick={() => router.push(`/admin/benti-updates?parent_id=${parent.id}`)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full border border-zinc-200 text-xs font-extrabold text-zinc-700 hover:bg-[#FFF0F2] hover:text-[#C8225A] hover:border-[#C8225A]/30 transition-all cursor-pointer"
              >
                <span>View Benti Updates</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card C: Account Status */}
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-zinc-900 border-b border-zinc-100 pb-3">
              Account Status
            </h2>

            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-zinc-500">Current status:</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  isSuspended ? "bg-rose-50 text-[#C8225A]" : "bg-emerald-50 text-[#3DAA5C]"
                }`}
              >
                {parent.status}
              </span>
            </div>

            <p className="text-xs text-zinc-500 font-medium leading-relaxed">
              {isSuspended
                ? "This parent currently cannot access the Parent Space."
                : "This parent currently has access to the Bentlab Kids Parent Space."}
            </p>

            <button
              onClick={() => setIsSuspendModalOpen(true)}
              className={`w-full py-2.5 rounded-full text-xs font-extrabold transition-all cursor-pointer shadow-xs ${
                isSuspended
                  ? "bg-[#3DAA5C] hover:bg-emerald-700 text-white"
                  : "bg-[#FFF0F2] text-[#C8225A] hover:bg-rose-100 border border-[#C8225A]/20"
              }`}
            >
              {isSuspended ? "Reactivate Parent" : "Suspend Parent"}
            </button>
          </div>
        </div>

        {/* ── RIGHT COLUMN (8 / 12 cols on desktop) ── */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Children Section */}
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-zinc-900">Children</h2>
                <p className="text-xs font-semibold text-zinc-400 mt-0.5">
                  Children associated with this parent.
                </p>
              </div>
              <button
                onClick={() => router.push(`/admin/child-profiles?parent_id=${parent.id}`)}
                className="text-xs font-extrabold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All Child Profiles</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {parent.children.length === 0 ? (
              <div className="p-8 text-center space-y-2 border border-dashed border-zinc-200 rounded-2xl">
                <Baby className="w-8 h-8 text-zinc-300 mx-auto" />
                <p className="text-sm font-extrabold text-zinc-700">No child profiles yet</p>
                <p className="text-xs text-zinc-400 font-medium">This parent has not added any children.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {parent.children.map((child) => (
                  <div
                    key={child.id}
                    className="bg-[#F7F6FB] rounded-2xl p-5 border border-zinc-100 space-y-4 hover:border-purple-200 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl ${child.avatarBg} ${child.avatarText} flex items-center justify-center font-black text-sm shrink-0 shadow-xs`}
                      >
                        {child.avatarInitials}
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors">
                          {child.name}
                        </h3>
                        <p className="text-xs font-bold text-zinc-500">{child.age}</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs border-t border-zinc-200/50 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-400">Stage:</span>
                        <span className="font-extrabold text-zinc-800">{child.stage}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-400">Benti:</span>
                        <span className="font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md text-[11px]">
                          {child.bentiFrequency}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-400">Last Update:</span>
                        <span className="font-medium text-zinc-600">{child.lastUpdate}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => router.push(`/admin/child-profiles/${child.id}`)}
                      className="w-full py-2 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-extrabold rounded-xl border border-zinc-200 transition-all cursor-pointer"
                    >
                      View Profile
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Recent Benti Updates */}
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-zinc-900">Recent Benti Updates</h2>
                <p className="text-xs font-semibold text-zinc-400 mt-0.5">
                  Latest updates generated and delivered for this parent.
                </p>
              </div>
              <button
                onClick={() => router.push(`/admin/benti-updates?parent_id=${parent.id}`)}
                className="text-xs font-extrabold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All Updates</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {parent.recentUpdates.length === 0 ? (
              <div className="p-8 text-center space-y-2 border border-dashed border-zinc-200 rounded-2xl">
                <Bell className="w-8 h-8 text-zinc-300 mx-auto" />
                <p className="text-sm font-extrabold text-zinc-700">No Benti updates yet</p>
                <p className="text-xs text-zinc-400 font-medium">
                  Updates from Benti will appear here once they are generated and delivered.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {parent.recentUpdates.map((update) => (
                  <div
                    key={update.id}
                    className="p-4 rounded-2xl bg-[#F7F6FB] border border-zinc-100 hover:border-blue-200 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 bg-blue-50 text-[#2B7ED4] font-extrabold text-[11px] rounded-full">
                          {update.category}
                        </span>
                        <span className="text-xs font-bold text-zinc-600">{update.childName}</span>
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-50 text-[#3DAA5C] text-[10px] font-extrabold rounded-md">
                        {update.status}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-zinc-700 leading-relaxed italic">
                      "{update.preview}"
                    </p>

                    <div className="text-[11px] font-semibold text-zinc-400 pt-1">
                      {update.date}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 3: Benti Circle Activity */}
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-zinc-900">Benti Circle Activity</h2>
                <p className="text-xs font-semibold text-zinc-400 mt-0.5">
                  Community discussions and participation.
                </p>
              </div>
              <button
                onClick={() => router.push(`/admin/benti-circle?author_id=${parent.id}`)}
                className="text-xs font-extrabold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View Benti Circle Activity</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Activity Indicators */}
            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#F7F6FB] border border-zinc-100 text-center">
              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Discussions</span>
                <span className="text-lg font-black text-zinc-900">{parent.discussionsCount}</span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Replies</span>
                <span className="text-lg font-black text-zinc-900">{parent.repliesCount}</span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Last Activity</span>
                <span className="text-xs font-extrabold text-zinc-700 block mt-1">{parent.lastCircleActivityTime}</span>
              </div>
            </div>

            {/* Recent Discussions List */}
            {parent.recentDiscussions.length === 0 ? (
              <div className="p-8 text-center space-y-2 border border-dashed border-zinc-200 rounded-2xl">
                <MessageSquare className="w-8 h-8 text-zinc-300 mx-auto" />
                <p className="text-sm font-extrabold text-zinc-700">No Benti Circle activity yet</p>
                <p className="text-xs text-zinc-400 font-medium">
                  This parent has not started or participated in a discussion.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">Recent Discussions</span>
                {parent.recentDiscussions.map((disc) => (
                  <div
                    key={disc.id}
                    className="p-4 rounded-2xl border border-zinc-100 hover:border-rose-200 bg-white transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <h4 className="text-xs font-extrabold text-zinc-900 hover:text-[#C8225A] cursor-pointer transition-colors truncate">
                        {disc.title}
                      </h4>
                      <div className="flex items-center gap-3 text-[11px] text-zinc-400 font-medium">
                        <span>{disc.repliesCount} replies</span>
                        <span>•</span>
                        <span>{disc.lastActivity}</span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold self-start sm:self-auto shrink-0 ${
                        disc.status === "Active"
                          ? "bg-emerald-50 text-[#3DAA5C]"
                          : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {disc.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── 4. Recent Account Activity Timeline ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
        <h2 className="text-base font-extrabold text-zinc-900 border-b border-zinc-100 pb-3">
          Recent Activity
        </h2>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-100">
          {parent.recentActivityTimeline.map((item) => (
            <div key={item.id} className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <div className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-[#C8225A] ring-4 ring-rose-50" />
              <p className="font-bold text-zinc-800">{item.title}</p>
              <span className="text-[11px] font-semibold text-zinc-400 shrink-0">{item.date}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── 5. Confirmation Modal: Suspend / Reactivate Parent ── */}
      {isSuspendModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isSuspended ? "bg-emerald-50 text-[#3DAA5C]" : "bg-rose-50 text-[#C8225A]"
                }`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-zinc-900">
                  {isSuspended ? "Reactivate Parent?" : "Suspend Parent?"}
                </h3>
              </div>
              <button
                onClick={() => setIsSuspendModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              {isSuspended
                ? `Reactivate ${parent.name} and restore access to the Parent Space?`
                : "Suspending this parent will restrict access to the Parent Space. Their children, existing discussions and Benti history will remain unchanged."}
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setIsSuspendModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleToggleSuspend}
                className={`px-5 py-2.5 rounded-full text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer ${
                  isSuspended ? "bg-[#3DAA5C] hover:bg-emerald-700" : "bg-[#C8225A] hover:bg-[#a61a48]"
                }`}
              >
                {isSuspended ? "Reactivate Parent" : "Suspend Parent"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Skeleton Loading Component ───────────────────────────────────────────────

function ParentDetailsSkeleton() {
  return (
    <div className="min-h-full bg-[#F7F6FB] p-8 space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="bg-white rounded-3xl p-6 space-y-4">
        <div className="h-4 bg-zinc-200 rounded w-24" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-zinc-200" />
            <div className="space-y-2">
              <div className="h-6 bg-zinc-200 rounded w-44" />
              <div className="h-3 bg-zinc-100 rounded w-32" />
            </div>
          </div>
          <div className="w-32 h-10 bg-zinc-200 rounded-full" />
        </div>
      </div>

      {/* Stat Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl p-5 space-y-3">
            <div className="w-8 h-8 rounded-xl bg-zinc-200" />
            <div className="h-7 bg-zinc-200 rounded w-16" />
          </div>
        ))}
      </div>

      {/* Two Column Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl p-6 h-64 bg-zinc-100" />
          <div className="bg-white rounded-3xl p-6 h-48 bg-zinc-100" />
        </div>
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl p-6 h-64 bg-zinc-100" />
          <div className="bg-white rounded-3xl p-6 h-64 bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}
