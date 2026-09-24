"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Filter,
  Baby,
  Heart,
  Users,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  MoreVertical,
  Eye,
  User,
  RotateCcw,
  Calendar,
  Layers,
  Clock,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ChildRecord {
  id: string;
  name: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  stage: "Pregnancy" | "Infant" | "Toddler" | "Early Childhood" | "Older Kids";
  ageMilestone: string;
  bentiFrequency: "Daily" | "Weekly";
  createdAt: string;
  avatarBg: string;
  avatarText: string;
  avatarInitials: string;
}

// ─── Sample Parent Lookup ─────────────────────────────────────────────────────

const PARENT_LOOKUP: Record<string, { id: string; name: string; email: string }> = {
  "parent-1": { id: "parent-1", name: "Sarah Johnson", email: "sarah.johnson@email.com" },
  "parent-2": { id: "parent-2", name: "David Williams", email: "david.williams@email.com" },
  "parent-3": { id: "parent-3", name: "Grace Okafor", email: "grace.okafor@email.com" },
  "parent-4": { id: "parent-4", name: "Michael Adeyemi", email: "michael.adeyemi@email.com" },
  "parent-5": { id: "parent-5", name: "Esther Brown", email: "esther.brown@email.com" },
  "parent-6": { id: "parent-6", name: "Daniel Peters", email: "daniel.peters@email.com" },
  "parent-7": { id: "parent-7", name: "Grace Williams", email: "grace.williams@email.com" },
};

// ─── Sample Data ──────────────────────────────────────────────────────────────

const INITIAL_CHILDREN: ChildRecord[] = [
  {
    id: "child-1",
    name: "Amara Johnson",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    stage: "Early Childhood",
    ageMilestone: "3y 4m",
    bentiFrequency: "Weekly",
    createdAt: "Sep 12, 2026",
    avatarBg: "bg-purple-100",
    avatarText: "text-purple-700",
    avatarInitials: "AJ",
  },
  {
    id: "child-2",
    name: "Daniel Johnson",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    stage: "Infant",
    ageMilestone: "8m",
    bentiFrequency: "Weekly",
    createdAt: "Sep 12, 2026",
    avatarBg: "bg-blue-100",
    avatarText: "text-[#2B7ED4]",
    avatarInitials: "DJ",
  },
  {
    id: "child-3",
    name: "Baby Williams",
    parentId: "parent-7",
    parentName: "Grace Williams",
    parentEmail: "grace.williams@email.com",
    stage: "Pregnancy",
    ageMilestone: "Week 20",
    bentiFrequency: "Daily",
    createdAt: "Sep 15, 2026",
    avatarBg: "bg-rose-100",
    avatarText: "text-[#C8225A]",
    avatarInitials: "BW",
  },
  {
    id: "child-4",
    name: "Zion Adeyemi",
    parentId: "parent-4",
    parentName: "Michael Adeyemi",
    parentEmail: "michael.adeyemi@email.com",
    stage: "Toddler",
    ageMilestone: "2y 1m",
    bentiFrequency: "Daily",
    createdAt: "Sep 16, 2026",
    avatarBg: "bg-amber-100",
    avatarText: "text-amber-700",
    avatarInitials: "ZA",
  },
  {
    id: "child-5",
    name: "Ethan Williams",
    parentId: "parent-2",
    parentName: "David Williams",
    parentEmail: "david.williams@email.com",
    stage: "Toddler",
    ageMilestone: "2y",
    bentiFrequency: "Daily",
    createdAt: "Sep 14, 2026",
    avatarBg: "bg-[#FFF0F2]",
    avatarText: "text-[#C8225A]",
    avatarInitials: "EW",
  },
  {
    id: "child-6",
    name: "Kofi Okafor",
    parentId: "parent-3",
    parentName: "Grace Okafor",
    parentEmail: "grace.okafor@email.com",
    stage: "Early Childhood",
    ageMilestone: "4y",
    bentiFrequency: "Weekly",
    createdAt: "Sep 15, 2026",
    avatarBg: "bg-emerald-100",
    avatarText: "text-[#3DAA5C]",
    avatarInitials: "KO",
  },
  {
    id: "child-7",
    name: "Zoe Brown",
    parentId: "parent-5",
    parentName: "Esther Brown",
    parentEmail: "esther.brown@email.com",
    stage: "Early Childhood",
    ageMilestone: "3y",
    bentiFrequency: "Weekly",
    createdAt: "Sep 18, 2026",
    avatarBg: "bg-sky-100",
    avatarText: "text-sky-700",
    avatarInitials: "ZB",
  },
  {
    id: "child-8",
    name: "Tobi Peters",
    parentId: "parent-6",
    parentName: "Daniel Peters",
    parentEmail: "daniel.peters@email.com",
    stage: "Infant",
    ageMilestone: "5m",
    bentiFrequency: "Daily",
    createdAt: "Sep 20, 2026",
    avatarBg: "bg-indigo-100",
    avatarText: "text-indigo-700",
    avatarInitials: "TP",
  },
];

// ─── Inner Component ──────────────────────────────────────────────────────────

function ChildProfilesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const parentIdParam = searchParams.get("parent_id") || searchParams.get("parent");

  // State
  const [children, setChildren] = useState<ChildRecord[]>(INITIAL_CHILDREN);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const filterRef = useRef<HTMLDivElement>(null);

  // Filters State
  const [stageFilter, setStageFilter] = useState<string>("All");
  const [frequencyFilter, setFrequencyFilter] = useState<string>("All");

  // Draft filters in popover
  const [draftStage, setDraftStage] = useState<string>("All");
  const [draftFrequency, setDraftFrequency] = useState<string>("All");

  // Pagination & Action Dropdowns
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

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
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Parent Info for URL Query Parameter
  const filteredParentInfo = useMemo(() => {
    if (!parentIdParam) return null;

    if (PARENT_LOOKUP[parentIdParam]) {
      return PARENT_LOOKUP[parentIdParam];
    }

    const match = children.find(
      (c) => c.parentId === parentIdParam || c.parentName.toLowerCase().includes(parentIdParam.toLowerCase())
    );

    if (match) {
      return { id: match.parentId, name: match.parentName, email: match.parentEmail };
    }

    return {
      id: parentIdParam,
      name: parentIdParam.startsWith("PARENT-") ? parentIdParam : "Selected Parent",
      email: "",
    };
  }, [parentIdParam, children]);

  const clearParentFilter = () => {
    router.push("/admin/child-profiles");
    addToast("info", "Cleared parent filter.");
  };

  // Filter Logic
  const filteredChildren = useMemo(() => {
    return children.filter((c) => {
      // 1. Parent Query Param
      if (parentIdParam) {
        const matchesParent =
          c.parentId === parentIdParam ||
          c.parentName.toLowerCase().includes(parentIdParam.toLowerCase()) ||
          c.parentId.toLowerCase() === parentIdParam.toLowerCase();

        if (!matchesParent) return false;
      }

      // 2. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          c.name.toLowerCase().includes(q) ||
          c.parentName.toLowerCase().includes(q) ||
          c.parentEmail.toLowerCase().includes(q) ||
          c.stage.toLowerCase().includes(q) ||
          c.ageMilestone.toLowerCase().includes(q);

        if (!matchesSearch) return false;
      }

      // 3. Stage Filter
      if (stageFilter !== "All") {
        if (stageFilter === "Infant (0–12m)" && c.stage !== "Infant") return false;
        if (stageFilter === "Toddler (1–3y)" && c.stage !== "Toddler") return false;
        if (stageFilter === "Early Childhood (3–5y)" && c.stage !== "Early Childhood") return false;
        if (stageFilter === "Older Kids (6–10y)" && c.stage !== "Older Kids") return false;
        if (stageFilter === "Pregnancy" && c.stage !== "Pregnancy") return false;
      }

      // 4. Frequency Filter
      if (frequencyFilter !== "All" && c.bentiFrequency !== frequencyFilter) {
        return false;
      }

      return true;
    });
  }, [children, parentIdParam, searchQuery, stageFilter, frequencyFilter]);

  // Pagination
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredChildren.length / itemsPerPage) || 1;
  const paginatedChildren = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredChildren.slice(start, start + itemsPerPage);
  }, [filteredChildren, currentPage]);

  const activeFiltersCount = (stageFilter !== "All" ? 1 : 0) + (frequencyFilter !== "All" ? 1 : 0);

  const applyFilters = () => {
    setStageFilter(draftStage);
    setFrequencyFilter(draftFrequency);
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const resetFilters = () => {
    setDraftStage("All");
    setDraftFrequency("All");
    setStageFilter("All");
    setFrequencyFilter("All");
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  // Badge Style Generators
  const getStageBadge = (stage: string) => {
    switch (stage) {
      case "Pregnancy":
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
      case "Infant":
        return "bg-sky-50 text-sky-700 border border-sky-200/60";
      case "Toddler":
        return "bg-amber-50 text-amber-700 border border-amber-200/60";
      case "Early Childhood":
        return "bg-purple-50 text-purple-700 border border-purple-200/60";
      case "Older Kids":
      default:
        return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
    }
  };

  const getFrequencyBadge = (freq: "Daily" | "Weekly") => {
    if (freq === "Daily") {
      return "bg-blue-50 text-[#2B7ED4] border border-blue-200/60";
    }
    return "bg-purple-50 text-purple-700 border border-purple-200/60";
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 flex-wrap">
        {parentIdParam && filteredParentInfo ? (
          <>
            <button
              onClick={() => router.push("/admin/parents")}
              className="hover:text-[#C8225A] transition-colors cursor-pointer"
            >
              Parents
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <button
              onClick={() => router.push(`/admin/parents/${filteredParentInfo.id}`)}
              className="hover:text-[#C8225A] transition-colors font-bold text-zinc-700 cursor-pointer"
            >
              {filteredParentInfo.name}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span className="text-[#C8225A] font-extrabold">Child Profiles</span>
          </>
        ) : (
          <>
            <span>Dashboard</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span>Parent</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span className="text-zinc-900 font-extrabold">Child Profiles</span>
          </>
        )}
      </div>

      {/* ── 1. Page Header ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Child Profiles</h1>
          <p className="text-xs font-semibold text-zinc-500 mt-1">
            Manage child profiles powering Benti's personalized milestone updates.
          </p>
        </div>

        {/* Top Right Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by child name or parent..."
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

          {/* Filter Dropdown Popover Trigger */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setDraftStage(stageFilter);
                setDraftFrequency(frequencyFilter);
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
                  <span className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Filter Child Profiles</span>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="text-zinc-400 hover:text-zinc-600 p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stage Filter */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Developmental Stage</label>
                  <select
                    value={draftStage}
                    onChange={(e) => setDraftStage(e.target.value)}
                    className="w-full bg-[#F7F6FB] border border-zinc-200 rounded-2xl p-2.5 text-xs font-bold text-zinc-800 outline-none focus:border-[#C8225A] cursor-pointer"
                  >
                    <option value="All">All Stages</option>
                    <option value="Pregnancy">Pregnancy</option>
                    <option value="Infant (0–12m)">Infant (0–12m)</option>
                    <option value="Toddler (1–3y)">Toddler (1–3y)</option>
                    <option value="Early Childhood (3–5y)">Early Childhood (3–5y)</option>
                    <option value="Older Kids (6–10y)">Older Kids (6–10y)</option>
                  </select>
                </div>

                {/* Benti Frequency Filter */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Benti Frequency</label>
                  <select
                    value={draftFrequency}
                    onChange={(e) => setDraftFrequency(e.target.value)}
                    className="w-full bg-[#F7F6FB] border border-zinc-200 rounded-2xl p-2.5 text-xs font-bold text-zinc-800 outline-none focus:border-[#C8225A] cursor-pointer"
                  >
                    <option value="All">All Frequencies</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                  </select>
                </div>

                {/* Popover Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                  <button
                    onClick={resetFilters}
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

      {/* ── Active Parent Query Param Filter Chip ── */}
      {parentIdParam && filteredParentInfo && (
        <div className="flex items-center gap-3 bg-[#FFF0F2] border border-[#C8225A]/20 rounded-2xl p-4 text-xs">
          <div className="w-8 h-8 rounded-full bg-[#C8225A] text-white flex items-center justify-center font-black shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-zinc-900">
              Filtering by Parent: <span className="text-[#C8225A]">{filteredParentInfo.name}</span>
            </p>
            {filteredParentInfo.email && (
              <p className="text-[11px] font-medium text-zinc-500">{filteredParentInfo.email}</p>
            )}
          </div>
          <button
            onClick={clearParentFilter}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#C8225A] hover:bg-rose-100 border border-[#C8225A]/30 rounded-full font-extrabold text-xs transition-colors cursor-pointer shadow-xs"
          >
            <span>Clear Filter</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── 2. Summary Metric Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Profiles */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
              <Baby className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Total Profiles</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">1,842</p>
            <p className="text-xs text-zinc-400 font-medium mt-1">registered children</p>
          </div>
        </div>

        {/* Pregnancy Stage */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF0F2] flex items-center justify-center text-[#C8225A] shrink-0">
              <Heart className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Pregnancy Stage</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">148</p>
            <p className="text-xs text-[#C8225A] font-semibold mt-1">expecting parents</p>
          </div>
        </div>

        {/* Infants & Toddlers */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center text-sky-700 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Infants & Toddlers</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">912</p>
            <p className="text-xs text-sky-700 font-semibold mt-1">0–3 years old</p>
          </div>
        </div>

        {/* Early Childhood */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-[#3DAA5C] shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Early Childhood</span>
          </div>
          <div>
            <p className="text-3xl font-black text-zinc-900">782</p>
            <p className="text-xs text-[#3DAA5C] font-semibold mt-1">3–5 years old</p>
          </div>
        </div>
      </section>

      {/* ── 3. Child Profiles Table Card ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        {/* Table Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">All Child Profiles</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-xs font-bold">
              {filteredChildren.length} {filteredChildren.length === 1 ? "profile" : "profiles"}
            </span>
          </div>

          {(activeFiltersCount > 0 || parentIdParam) && (
            <button
              onClick={() => {
                resetFilters();
                if (parentIdParam) clearParentFilter();
              }}
              className="text-xs font-bold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset All Filters
            </button>
          )}
        </div>

        {/* Table Content / States */}
        {filteredChildren.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto">
              <Baby className="w-7 h-7" />
            </div>

            {parentIdParam ? (
              <div className="space-y-3">
                <h3 className="text-base font-extrabold text-zinc-800">
                  No child profiles registered for this parent.
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                  Children added by {filteredParentInfo?.name || "this parent"} in the mobile app will appear here.
                </p>
                <button
                  onClick={clearParentFilter}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>View all child profiles</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-base font-extrabold text-zinc-800">No child profiles found</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                  Try adjusting your search query or developmental stage filters.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    resetFilters();
                  }}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Search & Filters</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Table Layout */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Child Name</th>
                  <th className="py-3.5 px-6">Parent</th>
                  <th className="py-3.5 px-6">Stage</th>
                  <th className="py-3.5 px-6">Age / Milestone</th>
                  <th className="py-3.5 px-6">Benti Frequency</th>
                  <th className="py-3.5 px-6">Profile Created</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {paginatedChildren.map((child) => (
                  <tr
                    key={child.id}
                    onClick={() => router.push(`/admin/child-profiles/${child.id}`)}
                    className="hover:bg-zinc-50/70 transition-colors cursor-pointer group"
                  >
                    {/* 1. Child Name */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-2xl ${child.avatarBg} ${child.avatarText} flex items-center justify-center shrink-0 font-extrabold text-xs shadow-xs`}
                        >
                          {child.avatarInitials}
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors">
                            {child.name}
                          </p>
                          <p className="text-[11px] font-medium text-zinc-400">Child Profile</p>
                        </div>
                      </div>
                    </td>

                    {/* 2. Parent */}
                    <td
                      className="py-4 px-6 font-medium whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/admin/parents/${child.parentId}`);
                      }}
                    >
                      <p className="font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer">
                        {child.parentName}
                      </p>
                      <p className="text-[11px] font-medium text-zinc-400">{child.parentEmail}</p>
                    </td>

                    {/* 3. Stage */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStageBadge(child.stage)}`}>
                        {child.stage}
                      </span>
                    </td>

                    {/* 4. Age / Milestone */}
                    <td className="py-4 px-6 font-bold text-zinc-800 whitespace-nowrap">
                      {child.ageMilestone}
                    </td>

                    {/* 5. Benti Frequency */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getFrequencyBadge(child.bentiFrequency)}`}>
                        {child.bentiFrequency}
                      </span>
                    </td>

                    {/* 6. Profile Created */}
                    <td className="py-4 px-6 font-medium text-zinc-500 whitespace-nowrap">
                      {child.createdAt}
                    </td>

                    {/* 7. Actions Column */}
                    <td className="py-4 px-6 text-right relative action-menu-container" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setActiveMenuId(activeMenuId === child.id ? null : child.id)}
                        className="action-menu-trigger p-1.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                        title="Actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {activeMenuId === child.id && (
                        <div className="absolute right-6 top-12 w-44 bg-white rounded-2xl border border-zinc-100 shadow-xl z-20 py-2 text-left space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
                          <Link
                            href={`/admin/child-profiles/${child.id}`}
                            onClick={() => setActiveMenuId(null)}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-[#FFF0F2] hover:text-[#C8225A] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Profile</span>
                          </Link>

                          <Link
                            href={`/admin/parents/${child.parentId}`}
                            onClick={() => setActiveMenuId(null)}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-[#FFF0F2] hover:text-[#C8225A] transition-colors cursor-pointer"
                          >
                            <User className="w-3.5 h-3.5" />
                            <span>View Parent</span>
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredChildren.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/40 text-xs font-semibold text-zinc-500">
            <div>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredChildren.length)}–
              {Math.min(currentPage * itemsPerPage, filteredChildren.length)} of {filteredChildren.length} profiles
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

export default function ChildProfilesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-zinc-400">Loading Child Profiles...</div>}>
      <ChildProfilesContent />
    </Suspense>
  );
}
