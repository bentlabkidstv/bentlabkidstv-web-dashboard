"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Filter,
  Baby,
  Heart,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  MoreVertical,
  Eye,
  User,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  getAdminChildren,
  getAdminParentById,
  AdminChildStats,
  resolveAssetUrl,
} from "@/lib/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ChildRecord {
  id: string;
  name: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  stage: "Pregnancy" | "Infant" | "Toddler" | "Early Childhood" | "Older Kids";
  ageMilestone: string;
  createdAt: string;
  avatarBg: string;
  avatarText: string;
  avatarInitials: string;
  avatarUrl?: string | null;
}

// ─── Inner Component ──────────────────────────────────────────────────────────

function ChildProfilesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const parentIdParam = searchParams.get("parent_id") || searchParams.get("parent");

  // State - Connected directly to Backend
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const itemsPerPage = 10;

  // Search & Filters State
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const [stageFilter, setStageFilter] = useState<string>("All");
  const [draftStage, setDraftStage] = useState<string>("All");

  // Parent Context if parentIdParam is passed
  const [parentDetails, setParentDetails] = useState<{ id: string; name: string; email: string } | null>(null);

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

  const [backendStats, setBackendStats] = useState<AdminChildStats | null>(null);

  // Fetch Parent Details when filtered by parentId
  useEffect(() => {
    if (!parentIdParam) {
      setParentDetails(null);
      return;
    }

    getAdminParentById(parentIdParam)
      .then((res) => {
        if (res && res.success && res.data) {
          setParentDetails({
            id: res.data.id,
            name: res.data.displayName || res.data.name || "Parent Account",
            email: res.data.email || "",
          });
        }
      })
      .catch((err) => {
        console.warn("Parent details fetch failed:", err?.message || err);
      });
  }, [parentIdParam]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch children from backend API
  const fetchChildren = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const stageParam =
        stageFilter === "Pregnancy"
          ? "PREGNANCY"
          : stageFilter === "Infant" || stageFilter === "Infant (0–12m)"
          ? "INFANT"
          : stageFilter === "Toddler" || stageFilter === "Toddler (1–3y)"
          ? "TODDLER"
          : stageFilter === "Early Childhood" || stageFilter === "Early Childhood (3–5y)"
          ? "PRESCHOOL"
          : stageFilter === "Older Kids" || stageFilter === "Older Kids (6–10y)"
          ? "KIDS"
          : undefined;

      const res = await getAdminChildren({
        search: debouncedSearch.trim() || undefined,
        stage: stageParam,
        parentId: parentIdParam || undefined,
        page: currentPage,
        limit: itemsPerPage,
      });

      if (res && res.success) {
        if (res.stats) setBackendStats(res.stats);

        const rawList = Array.isArray(res.data) ? res.data : [];
        const mapped: ChildRecord[] = rawList.map((c) => {
          const rawStage = (c.stage || "").toUpperCase();
          const mappedStage: "Pregnancy" | "Infant" | "Toddler" | "Early Childhood" | "Older Kids" =
            rawStage === "PREGNANCY"
              ? "Pregnancy"
              : rawStage === "NEWBORN" || rawStage === "INFANT"
              ? "Infant"
              : rawStage === "TODDLER"
              ? "Toddler"
              : rawStage === "PRESCHOOL" || rawStage === "EARLY_SCHOOL"
              ? "Early Childhood"
              : "Older Kids";

          const style =
            rawStage === "PREGNANCY"
              ? { bg: "bg-rose-100", text: "text-[#C8225A]" }
              : rawStage === "INFANT" || rawStage === "NEWBORN"
              ? { bg: "bg-blue-100", text: "text-[#2B7ED4]" }
              : rawStage === "TODDLER"
              ? { bg: "bg-[#FFF0F2]", text: "text-[#C8225A]" }
              : rawStage === "PRESCHOOL" || rawStage === "EARLY_SCHOOL"
              ? { bg: "bg-purple-100", text: "text-purple-700" }
              : { bg: "bg-emerald-100", text: "text-[#3DAA5C]" };

          const name = c.name || c.nickname || "Child";
          const initials = (name.slice(0, 2)).toUpperCase();

          let milestone = c.age || "";
          if (!milestone && c.ageInMonths !== undefined && c.ageInMonths !== null) {
            milestone =
              c.ageInMonths >= 12
                ? `${Math.floor(c.ageInMonths / 12)}y ${c.ageInMonths % 12 ? (c.ageInMonths % 12) + "m" : ""}`.trim()
                : `${c.ageInMonths}m`;
          }
          if (!milestone) milestone = mappedStage === "Pregnancy" ? "Due Date Set" : "Baby";

          return {
            id: c.id,
            name,
            parentId: c.parentId,
            parentName: c.parentName || "Parent",
            parentEmail: c.parentEmail || "",
            stage: mappedStage,
            ageMilestone: milestone,
            createdAt: c.createdAt
              ? new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
              : "Recently",
            avatarBg: style.bg,
            avatarText: style.text,
            avatarInitials: initials,
            avatarUrl: c.avatarUrl ? resolveAssetUrl(c.avatarUrl) : null,
          };
        });

        setChildren(mapped);

        if (res.meta) {
          setTotalPages(res.meta.totalPages || 1);
          setTotalCount(res.meta.total ?? mapped.length);
        } else {
          setTotalPages(Math.ceil(mapped.length / itemsPerPage) || 1);
          setTotalCount(mapped.length);
        }
      } else {
        setChildren([]);
        setTotalPages(1);
        setTotalCount(0);
      }
    } catch (err: any) {
      console.warn("Backend children fetch error:", err?.message || err);
      setChildren([]);
      setTotalPages(1);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchChildren();
  }, [debouncedSearch, stageFilter, parentIdParam, currentPage]);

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

  const clearParentFilter = () => {
    router.push("/admin/child-profiles");
    addToast("info", "Cleared parent filter.");
  };

  const activeFiltersCount = stageFilter !== "All" ? 1 : 0;

  const applyFilters = () => {
    setStageFilter(draftStage);
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const resetFilters = () => {
    setDraftStage("All");
    setStageFilter("All");
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const resetSearchAndFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    resetFilters();
  };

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

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. Header & Controls ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Child Profiles</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Backend</span>
            </span>
          </div>
          <p className="text-xs font-semibold text-zinc-500 mt-1">
            Manage child profiles and developmental stages in Bentlab Kids.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Refresh Button */}
          <button
            onClick={() => fetchChildren(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-full text-xs font-bold text-zinc-600 transition-all cursor-pointer shadow-xs disabled:opacity-50"
            title="Refresh child profiles"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C8225A] ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Search Bar */}
          <div className="relative min-w-[200px] sm:min-w-[240px]">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by child, parent name..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-zinc-200 rounded-full text-xs font-medium text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#C8225A] transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setDebouncedSearch("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Popover Button */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setDraftStage(stageFilter);
                setIsFilterOpen(!isFilterOpen);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 border rounded-full text-xs font-extrabold transition-all cursor-pointer shadow-xs ${
                activeFiltersCount > 0
                  ? "bg-[#FFF0F2] text-[#C8225A] border-[#C8225A]/30"
                  : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#C8225A] text-white text-[10px] flex items-center justify-center font-extrabold ml-0.5">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Filter Dropdown */}
            {isFilterOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-3xl border border-zinc-100 shadow-xl z-30 p-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <span className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Filter Profiles</span>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="text-zinc-400 hover:text-zinc-600 p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stage Filter */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">
                    Developmental Stage
                  </label>
                  <select
                    value={draftStage}
                    onChange={(e) => setDraftStage(e.target.value)}
                    className="w-full bg-[#F7F6FB] border border-zinc-200 rounded-2xl p-2.5 text-xs font-bold text-zinc-800 outline-none focus:border-[#C8225A] cursor-pointer"
                  >
                    <option value="All">All Stages</option>
                    <option value="Pregnancy">Pregnancy</option>
                    <option value="Infant">Infant (0–12m)</option>
                    <option value="Toddler">Toddler (1–3y)</option>
                    <option value="Early Childhood">Early Childhood (3–5y)</option>
                    <option value="Older Kids">Older Kids (6–10y)</option>
                  </select>
                </div>

                {/* Popover Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                  <button
                    onClick={resetFilters}
                    className="flex-1 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-xs font-extrabold rounded-full transition-all cursor-pointer"
                  >
                    Reset
                  </button>
                  <button
                    onClick={applyFilters}
                    className="flex-1 py-2 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    Apply Filter
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Active Parent Filter Banner ── */}
      {parentIdParam && (
        <div className="bg-[#FFF0F2] border border-[#C8225A]/20 rounded-2xl p-4 flex items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-[#C8225A] flex items-center justify-center font-black text-xs shadow-xs shrink-0">
              <Baby className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-zinc-900">
                Filtered by Parent:{" "}
                <span className="text-[#C8225A]">{parentDetails?.name || parentIdParam}</span>
              </p>
              <p className="text-[11px] font-medium text-zinc-500">
                Showing child profiles linked to this parent account.
              </p>
            </div>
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
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-zinc-200 shrink-0" />
                <div className="h-3.5 bg-zinc-200 rounded w-24" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-7 bg-zinc-200 rounded w-16" />
                <div className="h-3 bg-zinc-100 rounded w-28" />
              </div>
            </div>
          ))
        ) : (
          <>
            {/* Total Profiles */}
            <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
                  <Baby className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Total Profiles</span>
              </div>
              <div>
                <p className="text-3xl font-black text-zinc-900">
                  {(backendStats?.totalChildren ?? totalCount).toLocaleString()}
                </p>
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
                <p className="text-3xl font-black text-zinc-900">
                  {(backendStats?.byStage?.PREGNANCY ?? children.filter((c) => c.stage === "Pregnancy").length).toLocaleString()}
                </p>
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
                <p className="text-3xl font-black text-zinc-900">
                  {(backendStats?.byStage
                    ? (backendStats.byStage.NEWBORN || 0) + (backendStats.byStage.INFANT || 0) + (backendStats.byStage.TODDLER || 0)
                    : children.filter((c) => c.stage === "Infant" || c.stage === "Toddler").length
                  ).toLocaleString()}
                </p>
                <p className="text-xs text-sky-700 font-semibold mt-1">under 3 years</p>
              </div>
            </div>

            {/* Early Childhood & Kids */}
            <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-3 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-[#3DAA5C] shrink-0">
                  <Baby className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Early Childhood & Kids</span>
              </div>
              <div>
                <p className="text-3xl font-black text-zinc-900">
                  {(backendStats?.byStage
                    ? (backendStats.byStage.PRESCHOOL || 0) + (backendStats.byStage.EARLY_SCHOOL || 0) + (backendStats.byStage.KIDS || 0) + (backendStats.byStage.TEEN || 0)
                    : children.filter((c) => c.stage === "Early Childhood" || c.stage === "Older Kids").length
                  ).toLocaleString()}
                </p>
                <p className="text-xs text-[#3DAA5C] font-semibold mt-1">preschool through kids</p>
              </div>
            </div>
          </>
        )}
      </section>

      {/* ── 3. Child Profiles Table Card ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        {/* Table Title Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">All Child Profiles</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-xs font-bold">
              {totalCount} {totalCount === 1 ? "profile" : "profiles"}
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
              Reset Filters
            </button>
          )}
        </div>

        {/* Table Content / States */}
        {isLoading ? (
          /* Loading Skeleton Table */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Child Name</th>
                  <th className="py-3.5 px-6">Parent</th>
                  <th className="py-3.5 px-6">Stage</th>
                  <th className="py-3.5 px-6">Age / Milestone</th>
                  <th className="py-3.5 px-6">Profile Created</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {[...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-zinc-200 shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-4 bg-zinc-200 rounded w-28" />
                          <div className="h-3 bg-zinc-100 rounded w-16" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="space-y-1.5">
                        <div className="h-3.5 bg-zinc-200 rounded w-32" />
                        <div className="h-3 bg-zinc-100 rounded w-40" />
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-6 bg-zinc-100 rounded-full w-24" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-3.5 bg-zinc-200 rounded w-16" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-3.5 bg-zinc-100 rounded w-20" />
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="w-6 h-6 rounded-full bg-zinc-100 ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : children.length === 0 ? (
          /* Empty State (Parent Filtered, Search/Stage Filtered, or Global) */
          <div className="py-16 px-6 text-center space-y-4">
            {parentIdParam ? (
              /* Filtered by Parent Empty State */
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto shadow-xs border border-rose-100">
                  <Baby className="w-7 h-7" />
                </div>
                <h3 className="text-base font-extrabold text-zinc-900">
                  No child profiles registered for {parentDetails?.name || "this parent"}
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium leading-relaxed">
                  This parent has not yet added any children or pregnancy milestones in their Bentlab Kids account.
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={clearParentFilter}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>View All Child Profiles</span>
                  </button>
                  <button
                    onClick={() => router.push(`/admin/parents/${parentIdParam}`)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>View Parent Profile</span>
                  </button>
                </div>
              </div>
            ) : debouncedSearch.trim() || activeFiltersCount > 0 ? (
              /* Search / Stage Filter Empty State */
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto shadow-xs border border-rose-100">
                  <Search className="w-7 h-7" />
                </div>
                <h3 className="text-base font-extrabold text-zinc-800">No matching child profiles found</h3>
                <p className="text-xs text-zinc-400 leading-relaxed font-medium">
                  {debouncedSearch.trim()
                    ? `No profiles matched "${debouncedSearch}".`
                    : "No profiles match your active stage filter."}
                  {" "}Try adjusting your query or reset filters below.
                </p>
                <div className="pt-2">
                  <button
                    onClick={resetSearchAndFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear Search & Filters</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Global Empty State: No Children in Database */
              <div className="max-w-md mx-auto space-y-4">
                <div className="relative w-20 h-20 mx-auto">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#FFF0F2] via-rose-50 to-pink-100 text-[#C8225A] flex items-center justify-center shadow-xs border border-rose-100/60">
                    <Baby className="w-9 h-9" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white shadow-xs border border-zinc-100 flex items-center justify-center text-emerald-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-black text-zinc-900 tracking-tight">No child profiles registered yet</h3>
                  <p className="text-xs text-zinc-500 leading-relaxed font-medium">
                    When parents add pregnancy details, infants, or children in the Bentlab Kids mobile app, their profiles and developmental stages will automatically appear here.
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => fetchChildren(true)}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-full text-xs font-extrabold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#C8225A] ${isRefreshing ? "animate-spin" : ""}`} />
                    <span>{isRefreshing ? "Checking Backend..." : "Refresh Live Data"}</span>
                  </button>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-100/80 text-[11px] font-semibold text-zinc-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Connected to Bentlab Kids API</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Table Layout */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Child Name</th>
                  <th className="py-3.5 px-6">Parent</th>
                  <th className="py-3.5 px-6">Stage</th>
                  <th className="py-3.5 px-6">Age / Milestone</th>
                  <th className="py-3.5 px-6">Profile Created</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {children.map((child) => (
                  <tr
                    key={child.id}
                    onClick={() => router.push(`/admin/child-profiles/${child.id}`)}
                    className="hover:bg-zinc-50/70 transition-colors cursor-pointer group"
                  >
                    {/* 1. Child Name */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {child.avatarUrl ? (
                          <img
                            src={child.avatarUrl}
                            alt={child.name}
                            className="w-10 h-10 rounded-2xl object-cover shrink-0 shadow-xs border border-zinc-100"
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-2xl ${child.avatarBg} ${child.avatarText} flex items-center justify-center shrink-0 font-extrabold text-xs shadow-xs`}
                          >
                            {child.avatarInitials}
                          </div>
                        )}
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
                      <p className="text-[11px] font-medium text-zinc-400">{child.parentEmail || "No email"}</p>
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

                    {/* 5. Profile Created */}
                    <td className="py-4 px-6 font-medium text-zinc-500 whitespace-nowrap">
                      {child.createdAt}
                    </td>

                    {/* 6. Actions Column */}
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

        {/* ── 4. Pagination ── */}
        {!isLoading && totalCount > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/40 text-xs font-semibold text-zinc-500">
            <div>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, totalCount)}–
              {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount} profiles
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

// ─── Skeleton Loading Component ───────────────────────────────────────────────

function ChildProfilesSkeleton() {
  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans animate-pulse">
      <div className="flex items-center gap-2">
        <div className="h-3 bg-zinc-200 rounded w-16" />
        <div className="h-3 bg-zinc-200 rounded w-3" />
        <div className="h-3 bg-zinc-200 rounded w-24" />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 bg-zinc-200 rounded w-48" />
          <div className="h-3.5 bg-zinc-100 rounded w-64" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 bg-white rounded-full w-48 border border-zinc-200" />
          <div className="h-10 bg-white rounded-full w-24 border border-zinc-200" />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl p-5 border border-zinc-100 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-200 shrink-0" />
              <div className="h-3.5 bg-zinc-200 rounded w-24" />
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="h-7 bg-zinc-200 rounded w-16" />
              <div className="h-3 bg-zinc-100 rounded w-24" />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-zinc-100 p-6 space-y-4">
        <div className="h-5 bg-zinc-200 rounded w-36" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 bg-zinc-50 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page Component (Wrapped in Suspense) ───────────────────────────────

export default function ChildProfilesPage() {
  return (
    <Suspense fallback={<ChildProfilesSkeleton />}>
      <ChildProfilesContent />
    </Suspense>
  );
}
