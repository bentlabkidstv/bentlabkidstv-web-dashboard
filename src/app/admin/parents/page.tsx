"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Users,
  UserCheck,
  Bell,
  Clock,
  MoreVertical,
  AlertTriangle,
  X,
  CheckCircle2,
  Ban,
  MessageSquare,
  RotateCcw,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

// ─── Types & Interfaces ───────────────────────────────────────────────────────

export interface ParentUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  childrenCount: number;
  bentiFrequency: "Daily" | "Weekly";
  circleActivity: "Active" | "Low Activity" | "No Activity";
  joinedAt: string;
  status: "Active" | "Suspended";
  avatarInitials: string;
  avatarColorBg: string;
  avatarColorText: string;
}

// ─── Helper Functions ────────────────────────────────────────────────────────

function getAvatarStyle(name: string, email: string) {
  const displayName = (name || email.split("@")[0] || "Parent").trim();
  const parts = displayName.split(" ").filter(Boolean);
  let initials = "?";
  if (parts.length >= 2) {
    initials = (parts[0][0] + parts[1][0]).toUpperCase();
  } else if (parts.length === 1 && parts[0].length > 0) {
    initials = parts[0].slice(0, 2).toUpperCase();
  }

  const palette = [
    { bg: "bg-[#FFF0F2]", text: "text-[#C8225A]" },
    { bg: "bg-blue-50", text: "text-[#2B7ED4]" },
    { bg: "bg-emerald-50", text: "text-[#3DAA5C]" },
    { bg: "bg-purple-50", text: "text-purple-700" },
    { bg: "bg-amber-50", text: "text-amber-700" },
    { bg: "bg-sky-50", text: "text-sky-700" },
  ];

  let sum = 0;
  for (let i = 0; i < displayName.length; i++) {
    sum += displayName.charCodeAt(i);
  }

  const picked = palette[sum % palette.length];
  return {
    avatarInitials: initials,
    avatarColorBg: picked.bg,
    avatarColorText: picked.text,
  };
}

// ─── Sample Data ──────────────────────────────────────────────────────────────

const INITIAL_PARENTS: ParentUser[] = [
  {
    id: "parent-1",
    name: "Sarah Johnson",
    email: "sarah.johnson@email.com",
    avatar: null,
    childrenCount: 2,
    bentiFrequency: "Weekly",
    circleActivity: "Active",
    joinedAt: "Sep 12, 2026",
    status: "Active",
    ...getAvatarStyle("Sarah Johnson", "sarah.johnson@email.com"),
  },
  {
    id: "parent-2",
    name: "David Williams",
    email: "david.williams@email.com",
    avatar: null,
    childrenCount: 1,
    bentiFrequency: "Daily",
    circleActivity: "Active",
    joinedAt: "Sep 14, 2026",
    status: "Active",
    ...getAvatarStyle("David Williams", "david.williams@email.com"),
  },
  {
    id: "parent-3",
    name: "Grace Okafor",
    email: "grace.okafor@email.com",
    avatar: null,
    childrenCount: 1,
    bentiFrequency: "Weekly",
    circleActivity: "Low Activity",
    joinedAt: "Sep 15, 2026",
    status: "Active",
    ...getAvatarStyle("Grace Okafor", "grace.okafor@email.com"),
  },
  {
    id: "parent-4",
    name: "Michael Adeyemi",
    email: "michael.adeyemi@email.com",
    avatar: null,
    childrenCount: 3,
    bentiFrequency: "Daily",
    circleActivity: "Active",
    joinedAt: "Sep 16, 2026",
    status: "Active",
    ...getAvatarStyle("Michael Adeyemi", "michael.adeyemi@email.com"),
  },
  {
    id: "parent-5",
    name: "Esther Brown",
    email: "esther.brown@email.com",
    avatar: null,
    childrenCount: 2,
    bentiFrequency: "Weekly",
    circleActivity: "No Activity",
    joinedAt: "Sep 18, 2026",
    status: "Active",
    ...getAvatarStyle("Esther Brown", "esther.brown@email.com"),
  },
  {
    id: "parent-6",
    name: "Daniel Peters",
    email: "daniel.peters@email.com",
    avatar: null,
    childrenCount: 1,
    bentiFrequency: "Daily",
    circleActivity: "Active",
    joinedAt: "Sep 20, 2026",
    status: "Suspended",
    ...getAvatarStyle("Daniel Peters", "daniel.peters@email.com"),
  },
  {
    id: "parent-7",
    name: "Chidi Nnamdi",
    email: "chidi.nnamdi@email.com",
    avatar: null,
    childrenCount: 2,
    bentiFrequency: "Daily",
    circleActivity: "Active",
    joinedAt: "Sep 21, 2026",
    status: "Active",
    ...getAvatarStyle("Chidi Nnamdi", "chidi.nnamdi@email.com"),
  },
  {
    id: "parent-8",
    name: "Amina Yusuf",
    email: "amina.yusuf@email.com",
    avatar: null,
    childrenCount: 3,
    bentiFrequency: "Weekly",
    circleActivity: "Low Activity",
    joinedAt: "Sep 22, 2026",
    status: "Active",
    ...getAvatarStyle("Amina Yusuf", "amina.yusuf@email.com"),
  },
  {
    id: "parent-9",
    name: "Kemi Folake",
    email: "kemi.folake@email.com",
    avatar: null,
    childrenCount: 1,
    bentiFrequency: "Daily",
    circleActivity: "Active",
    joinedAt: "Sep 23, 2026",
    status: "Active",
    ...getAvatarStyle("Kemi Folake", "kemi.folake@email.com"),
  },
  {
    id: "parent-10",
    name: "Tunde Bakare",
    email: "tunde.bakare@email.com",
    avatar: null,
    childrenCount: 2,
    bentiFrequency: "Weekly",
    circleActivity: "No Activity",
    joinedAt: "Sep 24, 2026",
    status: "Active",
    ...getAvatarStyle("Tunde Bakare", "tunde.bakare@email.com"),
  },
  {
    id: "parent-11",
    name: "Rachel Adams",
    email: "rachel.adams@email.com",
    avatar: null,
    childrenCount: 1,
    bentiFrequency: "Daily",
    circleActivity: "Active",
    joinedAt: "Sep 25, 2026",
    status: "Active",
    ...getAvatarStyle("Rachel Adams", "rachel.adams@email.com"),
  },
  {
    id: "parent-12",
    name: "Emeka Vance",
    email: "emeka.vance@email.com",
    avatar: null,
    childrenCount: 4,
    bentiFrequency: "Weekly",
    circleActivity: "Active",
    joinedAt: "Sep 26, 2026",
    status: "Active",
    ...getAvatarStyle("Emeka Vance", "emeka.vance@email.com"),
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function ParentsPage() {
  const router = useRouter();

  // Data State
  const [parents, setParents] = useState<ParentUser[]>(INITIAL_PARENTS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const filterRef = useRef<HTMLDivElement>(null);

  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Suspended">("All");
  const [frequencyFilter, setFrequencyFilter] = useState<"All" | "Daily" | "Weekly">("All");
  const [activityFilter, setActivityFilter] = useState<"All" | "Active" | "Low Activity" | "No Activity">("All");

  // Draft filters inside popover
  const [draftStatus, setDraftStatus] = useState<"All" | "Active" | "Suspended">("All");
  const [draftFrequency, setDraftFrequency] = useState<"All" | "Daily" | "Weekly">("All");
  const [draftActivity, setDraftActivity] = useState<"All" | "Active" | "Low Activity" | "No Activity">("All");

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  // Actions & Modal State
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [suspendingParent, setSuspendingParent] = useState<ParentUser | null>(null);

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

  // Load animation simulation
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Close menus on click outside & Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
      if (!(e.target as HTMLElement).closest(".action-menu-container")) {
        setActiveMenuId(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsFilterOpen(false);
        setActiveMenuId(null);
        setSuspendingParent(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // ── Filtered & Paginated Parents ──────────────────────────────────────────

  const filteredParents = useMemo(() => {
    return parents.filter((p) => {
      // Search
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.email.toLowerCase().includes(searchQuery.toLowerCase());

      // Status
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;

      // Frequency
      const matchesFrequency = frequencyFilter === "All" || p.bentiFrequency === frequencyFilter;

      // Circle Activity
      const matchesActivity = activityFilter === "All" || p.circleActivity === activityFilter;

      return matchesSearch && matchesStatus && matchesFrequency && matchesActivity;
    });
  }, [parents, searchQuery, statusFilter, frequencyFilter, activityFilter]);

  const totalPages = Math.ceil(filteredParents.length / itemsPerPage) || 1;
  const paginatedParents = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredParents.slice(start, start + itemsPerPage);
  }, [filteredParents, currentPage]);

  const activeFiltersCount =
    (statusFilter !== "All" ? 1 : 0) +
    (frequencyFilter !== "All" ? 1 : 0) +
    (activityFilter !== "All" ? 1 : 0);

  // Filter actions
  const applyFilters = () => {
    setStatusFilter(draftStatus);
    setFrequencyFilter(draftFrequency);
    setActivityFilter(draftActivity);
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const clearFilters = () => {
    setDraftStatus("All");
    setDraftFrequency("All");
    setDraftActivity("All");
    setStatusFilter("All");
    setFrequencyFilter("All");
    setActivityFilter("All");
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const resetSearchAndFilters = () => {
    setSearchQuery("");
    clearFilters();
  };

  // Suspend Handler
  const handleConfirmSuspend = () => {
    if (!suspendingParent) return;

    const nextStatus = suspendingParent.status === "Active" ? "Suspended" : "Active";
    setParents((prev) =>
      prev.map((p) => (p.id === suspendingParent.id ? { ...p, status: nextStatus } : p))
    );

    if (nextStatus === "Suspended") {
      addToast("info", `${suspendingParent.name} has been suspended.`);
    } else {
      addToast("success", `${suspendingParent.name} has been reactivated.`);
    }

    setSuspendingParent(null);
  };

  // Badge Style Generators
  const getBentiBadge = (freq: "Daily" | "Weekly") => {
    if (freq === "Daily") {
      return "bg-blue-50 text-[#2B7ED4] border border-blue-200/60";
    }
    return "bg-purple-50 text-purple-700 border border-purple-200/60";
  };

  const getActivityBadge = (act: "Active" | "Low Activity" | "No Activity") => {
    switch (act) {
      case "Active":
        return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
      case "Low Activity":
        return "bg-amber-50 text-amber-700 border border-amber-200/60";
      case "No Activity":
      default:
        return "bg-zinc-100 text-zinc-500 border border-zinc-200/60";
    }
  };

  const getStatusBadge = (status: "Active" | "Suspended") => {
    if (status === "Active") {
      return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
    }
    return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. Page Header ── */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Parents</h1>
          <p className="text-xs font-semibold text-zinc-500 mt-1">
            Manage parents using Bentlab's Parent Space.
          </p>
        </div>

        {/* Top Right Controls: Search & Filter */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search parents..."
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

          {/* Filter Popover Trigger */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setDraftStatus(statusFilter);
                setDraftFrequency(frequencyFilter);
                setDraftActivity(activityFilter);
                setIsFilterOpen(!isFilterOpen);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer shadow-xs ${
                activeFiltersCount > 0
                  ? "bg-[#FFF0F2] text-[#C8225A] border-[#C8225A]/30"
                  : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter</span>
              {activeFiltersCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#C8225A] text-white text-[9px] font-black flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Filter Dropdown */}
            {isFilterOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-3xl border border-zinc-100 shadow-xl z-30 p-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <span className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Filter Parents</span>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="text-zinc-400 hover:text-zinc-600 p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Status Filter */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Status</label>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as any)}
                    className="w-full bg-[#F7F6FB] border border-zinc-200 rounded-2xl p-2.5 text-xs font-bold text-zinc-800 outline-none focus:border-[#C8225A] cursor-pointer"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>

                {/* Benti Frequency Filter */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Benti Frequency</label>
                  <select
                    value={draftFrequency}
                    onChange={(e) => setDraftFrequency(e.target.value as any)}
                    className="w-full bg-[#F7F6FB] border border-zinc-200 rounded-2xl p-2.5 text-xs font-bold text-zinc-800 outline-none focus:border-[#C8225A] cursor-pointer"
                  >
                    <option value="All">All Frequencies</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                  </select>
                </div>

                {/* Circle Activity Filter */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Circle Activity</label>
                  <select
                    value={draftActivity}
                    onChange={(e) => setDraftActivity(e.target.value as any)}
                    className="w-full bg-[#F7F6FB] border border-zinc-200 rounded-2xl p-2.5 text-xs font-bold text-zinc-800 outline-none focus:border-[#C8225A] cursor-pointer"
                  >
                    <option value="All">All Activity Levels</option>
                    <option value="Active">Active</option>
                    <option value="Low Activity">Low Activity</option>
                    <option value="No Activity">No Activity</option>
                  </select>
                </div>

                {/* Popover Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                  <button
                    onClick={clearFilters}
                    className="flex-1 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-xs font-extrabold rounded-full transition-all cursor-pointer"
                  >
                    Clear Filters
                  </button>
                  <button
                    onClick={applyFilters}
                    className="flex-1 py-2 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── 2. Summary Stat Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Parents */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF0F2] flex items-center justify-center text-[#C8225A] shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Total Parents</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">1,248</p>
            <p className="text-xs text-zinc-400 font-medium mt-1">registered in Parent Space</p>
          </div>
        </div>

        {/* Active Parents */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-[#3DAA5C] shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Active Parents</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">1,172</p>
            <p className="text-xs text-[#3DAA5C] font-semibold mt-1">94% active account rate</p>
          </div>
        </div>

        {/* Daily Benti Updates */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#2B7ED4] shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Daily Benti Updates</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">524</p>
            <p className="text-xs text-zinc-400 font-medium mt-1">daily update subscribers</p>
          </div>
        </div>

        {/* Weekly Benti Updates */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Weekly Benti Updates</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">724</p>
            <p className="text-xs text-zinc-400 font-medium mt-1">weekly update subscribers</p>
          </div>
        </div>
      </section>

      {/* ── 3. Parent Table Card ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        {/* Table Title Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">All Parents</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-xs font-bold">
              {filteredParents.length} {filteredParents.length === 1 ? "parent" : "parents"}
            </span>
          </div>

          {activeFiltersCount > 0 && (
            <button
              onClick={clearFilters}
              className="text-xs font-bold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Filters
            </button>
          )}
        </div>

        {/* Table Content / States */}
        {isLoading ? (
          /* Loading Skeleton */
          <div className="divide-y divide-zinc-50">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-zinc-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-zinc-200 rounded w-1/4" />
                  <div className="h-3 bg-zinc-100 rounded w-1/3" />
                </div>
                <div className="h-4 bg-zinc-100 rounded w-20" />
                <div className="h-6 bg-zinc-200 rounded-full w-16" />
              </div>
            ))}
          </div>
        ) : filteredParents.length === 0 ? (
          /* Empty or No Search Results State */
          <div className="p-16 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto">
              <Users className="w-7 h-7" />
            </div>

            {searchQuery || activeFiltersCount > 0 ? (
              <div className="space-y-2">
                <h3 className="text-base font-extrabold text-zinc-800">No parents found</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                  Try adjusting your search or filters to find what you're looking for.
                </p>
                <button
                  onClick={resetSearchAndFilters}
                  className="mt-3 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] text-white text-xs font-extrabold rounded-full hover:bg-[#a61a48] transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Search & Filters
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-zinc-800">No parents yet</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                  Parents who activate Parent Space will appear here.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Table Layout */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Parent</th>
                  <th className="py-3.5 px-6">Email</th>
                  <th className="py-3.5 px-6">Children</th>
                  <th className="py-3.5 px-6">Benti</th>
                  <th className="py-3.5 px-6">Circle Activity</th>
                  <th className="py-3.5 px-6">Joined</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {paginatedParents.map((parent) => (
                  <tr
                    key={parent.id}
                    onClick={() => router.push(`/admin/parents/${parent.id}`)}
                    className="hover:bg-zinc-50/70 transition-colors cursor-pointer group"
                  >
                    {/* 1. Parent Column */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full ${parent.avatarColorBg} ${parent.avatarColorText} flex items-center justify-center shrink-0 font-extrabold text-xs shadow-xs`}
                        >
                          {parent.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors truncate">
                            {parent.name}
                          </p>
                          <p className="text-[11px] font-medium text-zinc-400">Parent</p>
                        </div>
                      </div>
                    </td>

                    {/* 2. Email Column */}
                    <td className="py-4 px-6 font-medium text-zinc-600 truncate max-w-[200px]">
                      {parent.email}
                    </td>

                    {/* 3. Children Column */}
                    <td className="py-4 px-6 font-bold text-zinc-800">
                      {parent.childrenCount} {parent.childrenCount === 1 ? "child" : "children"}
                    </td>

                    {/* 4. Benti Frequency Column */}
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getBentiBadge(parent.bentiFrequency)}`}>
                        {parent.bentiFrequency}
                      </span>
                    </td>

                    {/* 5. Circle Activity Column */}
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getActivityBadge(parent.circleActivity)}`}>
                        {parent.circleActivity}
                      </span>
                    </td>

                    {/* 6. Joined Column */}
                    <td className="py-4 px-6 font-medium text-zinc-500 whitespace-nowrap">
                      {parent.joinedAt}
                    </td>

                    {/* 7. Status Column */}
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusBadge(parent.status)}`}>
                        {parent.status}
                      </span>
                    </td>

                    {/* 8. Actions Column */}
                    <td className="py-4 px-6 text-right relative action-menu-container" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setActiveMenuId(activeMenuId === parent.id ? null : parent.id)}
                        className="action-menu-trigger p-1.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                        title="Actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {/* Action Dropdown Menu */}
                      {activeMenuId === parent.id && (
                        <div className="absolute right-6 top-12 w-44 bg-white rounded-2xl border border-zinc-100 shadow-xl z-20 py-2 text-left space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
                          <Link
                            href={`/admin/parents/${parent.id}`}
                            onClick={() => setActiveMenuId(null)}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-[#FFF0F2] hover:text-[#C8225A] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Parent</span>
                          </Link>

                          <button
                            onClick={() => {
                              setActiveMenuId(null);
                              setSuspendingParent(parent);
                            }}
                            className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              parent.status === "Active"
                                ? "text-rose-600 hover:bg-rose-50"
                                : "text-emerald-600 hover:bg-emerald-50"
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{parent.status === "Active" ? "Suspend Parent" : "Reactivate Parent"}</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── 4. Pagination ── */}
        {!isLoading && filteredParents.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/40 text-xs font-semibold text-zinc-500">
            <div>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredParents.length)}–
              {Math.min(currentPage * itemsPerPage, filteredParents.length)} of {filteredParents.length} parents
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

      {/* ── 5. Confirmation Modal: Suspend Parent ── */}
      {suspendingParent && (
        <div
          onClick={() => setSuspendingParent(null)}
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
                <h3 className="text-base font-extrabold text-zinc-900">
                  {suspendingParent.status === "Active" ? "Suspend Parent?" : "Reactivate Parent?"}
                </h3>
              </div>
              <button
                onClick={() => setSuspendingParent(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              {suspendingParent.status === "Active"
                ? "Suspending this parent will restrict access to the Parent Space. Their child profiles and existing activity will remain unchanged."
                : `Reactivating ${suspendingParent.name} will restore their access to the Parent Space.`}
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setSuspendingParent(null)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSuspend}
                className={`px-5 py-2.5 rounded-full text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer ${
                  suspendingParent.status === "Active"
                    ? "bg-[#C8225A] hover:bg-[#a61a48]"
                    : "bg-[#3DAA5C] hover:bg-emerald-700"
                }`}
              >
                {suspendingParent.status === "Active" ? "Suspend Parent" : "Reactivate Parent"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
