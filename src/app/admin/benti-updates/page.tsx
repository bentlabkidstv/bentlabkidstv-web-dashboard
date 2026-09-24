"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Filter,
  Bell,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  ChevronRight,
  ChevronLeft,
  User,
  ArrowLeft,
  Eye,
  RotateCcw,
  Sparkles,
  Calendar,
  Layers,
  Send,
  Baby,
  RefreshCw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface BentiUpdateRecord {
  id: string;
  title: string;
  category: "Growth & Development" | "Faith at Home" | "Infant Care & Milestones" | "Language & Words" | "Family Prayer";
  preview: string;
  fullText: string;
  childName: string;
  childAge: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  deliveredAt: string;
  status: "Delivered" | "Scheduled" | "Failed";
  frequency: "Daily" | "Weekly";
}

// ─── Sample Parent Directory (for lookup) ──────────────────────────────────────

const PARENT_LOOKUP: Record<string, { id: string; name: string; email: string }> = {
  "parent-1": { id: "parent-1", name: "Sarah Johnson", email: "sarah.johnson@email.com" },
  "parent-2": { id: "parent-2", name: "David Williams", email: "david.williams@email.com" },
  "parent-3": { id: "parent-3", name: "Grace Okafor", email: "grace.okafor@email.com" },
  "parent-4": { id: "parent-4", name: "Michael Adeyemi", email: "michael.adeyemi@email.com" },
  "parent-5": { id: "parent-5", name: "Esther Brown", email: "esther.brown@email.com" },
  "parent-6": { id: "parent-6", name: "Daniel Peters", email: "daniel.peters@email.com" },
};

// ─── Sample Updates Database ──────────────────────────────────────────────────

const INITIAL_UPDATES: BentiUpdateRecord[] = [
  {
    id: "update-101",
    title: "Motor Skills & Creative Storytelling",
    category: "Growth & Development",
    preview: "At this stage, children are continuing to develop fine motor skills, curiosity, and imaginative storytelling during daily play...",
    fullText: "At 3 years and 4 months, your child's brain is rapidly connecting spatial awareness with creative expression. Encourage drawing with thick crayons and building block towers together.",
    childName: "Amara Johnson",
    childAge: "3 years, 4 months",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    deliveredAt: "Sep 23, 2026 at 7:00 PM",
    status: "Delivered",
    frequency: "Weekly",
  },
  {
    id: "update-102",
    title: "Bedtime Gratitude & Simple Prayers",
    category: "Faith at Home",
    preview: "Today's family activity focuses on gratitude and simple bedtime prayers to build early faith routines together...",
    fullText: "Build a sweet nighttime habit by asking your child to name 3 things they are thankful for today before reciting a short prayer together.",
    childName: "Amara Johnson",
    childAge: "3 years, 4 months",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    deliveredAt: "Sep 20, 2026 at 7:00 PM",
    status: "Delivered",
    frequency: "Weekly",
  },
  {
    id: "update-103",
    title: "Tactile Textures & Babbling Milestones",
    category: "Infant Care & Milestones",
    preview: "Your baby is exploring soft textures and babbling new sound combinations during interactive tummy time...",
    fullText: "At 8 months, infants love tactile exploration. Let your baby feel soft fabrics and listen to cheerful praise lullabies.",
    childName: "Daniel Johnson",
    childAge: "8 months",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    deliveredAt: "Sep 18, 2026 at 7:00 PM",
    status: "Delivered",
    frequency: "Weekly",
  },
  {
    id: "update-104",
    title: "Upcoming Growth Reflection",
    category: "Growth & Development",
    preview: "Scheduled update for early childhood milestones and upcoming faith storytelling themes...",
    fullText: "This update will deliver next week's personalized activity ideas directly to Sarah Johnson's Parent Space app.",
    childName: "Amara Johnson",
    childAge: "3 years, 4 months",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    deliveredAt: "Sep 30, 2026 at 7:00 PM",
    status: "Scheduled",
    frequency: "Weekly",
  },
  {
    id: "update-201",
    title: "Word Repetition & Story Time",
    category: "Language & Words",
    preview: "Toddlers love repeating rhythm and simple words during daily storytime and puppet activities...",
    fullText: "Ethan is in a peak language acquisition window. Repeating 2-word phrases during bedtime stories helps strengthen vocabulary.",
    childName: "Ethan Williams",
    childAge: "2 years",
    parentId: "parent-2",
    parentName: "David Williams",
    parentEmail: "david.williams@email.com",
    deliveredAt: "Sep 24, 2026 at 8:00 AM",
    status: "Delivered",
    frequency: "Daily",
  },
  {
    id: "update-202",
    title: "Toddler Prayer Routines",
    category: "Family Prayer",
    preview: "Simple morning blessing words to speak over your toddler as you start the day...",
    fullText: "Start the morning with a brief 30-second blessing over Ethan as he wakes up to reinforce love and safety.",
    childName: "Ethan Williams",
    childAge: "2 years",
    parentId: "parent-2",
    parentName: "David Williams",
    parentEmail: "david.williams@email.com",
    deliveredAt: "Sep 23, 2026 at 8:00 AM",
    status: "Delivered",
    frequency: "Daily",
  },
  {
    id: "update-301",
    title: "Sharing & Gentle Socialization",
    category: "Growth & Development",
    preview: "Helping young children learn empathy, turn-taking, and gentle interaction with peers...",
    fullText: "At this age, parallel play evolves into collaborative play. Encourage simple turn-taking with toys.",
    childName: "Kofi Okafor",
    childAge: "4 years",
    parentId: "parent-3",
    parentName: "Grace Okafor",
    parentEmail: "grace.okafor@email.com",
    deliveredAt: "Sep 19, 2026 at 6:30 PM",
    status: "Delivered",
    frequency: "Weekly",
  },
  {
    id: "update-401",
    title: "Bedtime Bible Stories for 3 Kids",
    category: "Faith at Home",
    preview: "Interactive family devotional ideas tailored for multiple children across different ages...",
    fullText: "Engage older and younger siblings by giving each a simple role during evening family devotional time.",
    childName: "Adeyemi Children (3)",
    childAge: "1 - 5 years",
    parentId: "parent-4",
    parentName: "Michael Adeyemi",
    parentEmail: "michael.adeyemi@email.com",
    deliveredAt: "Sep 24, 2026 at 7:30 AM",
    status: "Delivered",
    frequency: "Daily",
  },
  {
    id: "update-501",
    title: "Creative Art & Memory Verses",
    category: "Faith at Home",
    preview: "Using finger painting and short songs to memorize Psalm 23 verses with your toddler...",
    fullText: "Combine sensory play with scripture songs for high retention and joyful learning.",
    childName: "Zoe Brown",
    childAge: "3 years",
    parentId: "parent-5",
    parentName: "Esther Brown",
    parentEmail: "esther.brown@email.com",
    deliveredAt: "Sep 15, 2026 at 6:00 PM",
    status: "Delivered",
    frequency: "Weekly",
  },
];

// ─── Inner Content Component (uses useSearchParams) ───────────────────────────

function BentiUpdatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const parentIdParam = searchParams.get("parent_id") || searchParams.get("parent");

  // State
  const [updates, setUpdates] = useState<BentiUpdateRecord[]>(INITIAL_UPDATES);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedUpdateModal, setSelectedUpdateModal] = useState<BentiUpdateRecord | null>(null);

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

  // Lookup filtered parent details
  const filteredParentInfo = useMemo(() => {
    if (!parentIdParam) return null;

    // Check lookup table
    if (PARENT_LOOKUP[parentIdParam]) {
      return PARENT_LOOKUP[parentIdParam];
    }

    // Check updates matching parentId
    const match = updates.find(
      (u) => u.parentId === parentIdParam || u.parentName.toLowerCase().includes(parentIdParam.toLowerCase())
    );

    if (match) {
      return { id: match.parentId, name: match.parentName, email: match.parentEmail };
    }

    return {
      id: parentIdParam,
      name: parentIdParam.startsWith("PARENT-") ? parentIdParam : "Selected Parent",
      email: "",
    };
  }, [parentIdParam, updates]);

  // Clear Parent Filter from URL
  const clearParentFilter = () => {
    router.push("/admin/benti-updates");
    addToast("info", "Cleared parent filter.");
  };

  // Filter Logic
  const filteredUpdates = useMemo(() => {
    return updates.filter((u) => {
      // 1. URL Query Parameter Filter (parent_id)
      if (parentIdParam) {
        const matchesParentId =
          u.parentId === parentIdParam ||
          u.parentName.toLowerCase().includes(parentIdParam.toLowerCase()) ||
          u.parentId.toLowerCase() === parentIdParam.toLowerCase();

        if (!matchesParentId) return false;
      }

      // 2. Search Query Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          u.title.toLowerCase().includes(q) ||
          u.preview.toLowerCase().includes(q) ||
          u.childName.toLowerCase().includes(q) ||
          u.parentName.toLowerCase().includes(q) ||
          u.parentEmail.toLowerCase().includes(q) ||
          u.category.toLowerCase().includes(q);

        if (!matchesSearch) return false;
      }

      // 3. Category Filter
      if (categoryFilter !== "All" && u.category !== categoryFilter) {
        return false;
      }

      // 4. Status Filter
      if (statusFilter !== "All" && u.status !== statusFilter) {
        return false;
      }

      return true;
    });
  }, [updates, parentIdParam, searchQuery, categoryFilter, statusFilter]);

  // Pagination
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredUpdates.length / itemsPerPage) || 1;
  const paginatedUpdates = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredUpdates.slice(start, start + itemsPerPage);
  }, [filteredUpdates, currentPage]);

  // Badge Style Helper
  const getStatusBadge = (status: "Delivered" | "Scheduled" | "Failed") => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
      case "Scheduled":
        return "bg-blue-50 text-[#2B7ED4] border border-blue-200/60";
      case "Failed":
      default:
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "Growth & Development":
        return "bg-purple-50 text-purple-700 border border-purple-200/60";
      case "Faith at Home":
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
      case "Infant Care & Milestones":
        return "bg-sky-50 text-sky-700 border border-sky-200/60";
      case "Language & Words":
        return "bg-amber-50 text-amber-700 border border-amber-200/60";
      default:
        return "bg-zinc-100 text-zinc-700 border border-zinc-200/60";
    }
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 2. BREADCRUMB CONTEXT ── */}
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
            <span className="text-[#C8225A] font-extrabold">Updates History</span>
          </>
        ) : (
          <>
            <span>Dashboard</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span>Parent</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
            <span className="text-zinc-900 font-extrabold">Benti Updates</span>
          </>
        )}
      </div>

      {/* ── Page Header ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Benti Updates</h1>
          <p className="text-xs font-semibold text-zinc-500 mt-1">
            Personalized developmental & faith updates delivered to parents.
          </p>
        </div>

        {/* Top Controls: Search & Filters */}
        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          {/* Search */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search updates, children, parents..."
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

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-white border border-zinc-200 rounded-full px-4 py-2.5 text-xs font-extrabold text-zinc-700 outline-none focus:border-[#C8225A] cursor-pointer shadow-xs"
          >
            <option value="All">All Statuses</option>
            <option value="Delivered">Delivered</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </header>

      {/* ── 1. ACTIVE QUERY PARAMETER FILTER CHIP ── */}
      {parentIdParam && filteredParentInfo && (
        <div className="flex items-center gap-3 bg-[#FFF0F2] border border-[#C8225A]/20 rounded-2xl p-4 text-xs">
          <div className="w-8 h-8 rounded-full bg-[#C8225A] text-white flex items-center justify-center font-black shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-zinc-900">
              Filtering by parent: <span className="text-[#C8225A]">{filteredParentInfo.name}</span>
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

      {/* ── Overview Summary Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Bell className="w-4 h-4 text-[#C8225A]" />
            <span>Total Updates</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">{filteredUpdates.length}</p>
          <p className="text-xs text-zinc-400 font-medium">matching current filters</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-[#3DAA5C]" />
            <span>Delivered</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">
            {filteredUpdates.filter((u) => u.status === "Delivered").length}
          </p>
          <p className="text-xs text-[#3DAA5C] font-semibold">successfully sent</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Clock className="w-4 h-4 text-[#2B7ED4]" />
            <span>Scheduled</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">
            {filteredUpdates.filter((u) => u.status === "Scheduled").length}
          </p>
          <p className="text-xs text-zinc-400 font-medium">queued for next cycle</p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-zinc-100 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>Success Rate</span>
          </div>
          <p className="text-3xl font-black text-zinc-900">98.4%</p>
          <p className="text-xs text-emerald-600 font-semibold">high engagement</p>
        </div>
      </section>

      {/* ── Table Card ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        {/* Table Title Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">Benti Updates History</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-xs font-bold">
              {filteredUpdates.length} records
            </span>
          </div>

          {parentIdParam && (
            <button
              onClick={clearParentFilter}
              className="text-xs font-bold text-[#C8225A] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Parent Filter
            </button>
          )}
        </div>

        {/* ── 3. ZERO-STATE ENHANCEMENT ── */}
        {filteredUpdates.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center mx-auto">
              <Bell className="w-7 h-7" />
            </div>

            {parentIdParam ? (
              <div className="space-y-3">
                <h3 className="text-base font-extrabold text-zinc-800">
                  No updates have been sent to this parent yet.
                </h3>
                <p className="text-xs text-zinc-400 max-w-md mx-auto font-medium">
                  Updates generated by Benti for {filteredParentInfo?.name || "this parent"} will appear here once they are scheduled or delivered.
                </p>
                <button
                  onClick={clearParentFilter}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>View all updates</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-base font-extrabold text-zinc-800">No Benti updates found</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto font-medium">
                  Try adjusting your search query or status filters.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("All");
                    setCategoryFilter("All");
                  }}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Table Content */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Update Title & Preview</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Child</th>
                  <th className="py-3.5 px-6">Parent</th>
                  <th className="py-3.5 px-6">Delivered At</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {paginatedUpdates.map((update) => (
                  <tr
                    key={update.id}
                    onClick={() => setSelectedUpdateModal(update)}
                    className="hover:bg-zinc-50/70 transition-colors cursor-pointer group"
                  >
                    {/* Title & Preview */}
                    <td className="py-4 px-6 max-w-xs">
                      <p className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors truncate">
                        {update.title}
                      </p>
                      <p className="text-[11px] font-medium text-zinc-400 truncate mt-0.5">
                        "{update.preview}"
                      </p>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getCategoryBadge(update.category)}`}>
                        {update.category}
                      </span>
                    </td>

                    {/* Child */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <p className="font-extrabold text-zinc-800">{update.childName}</p>
                      <p className="text-[11px] font-semibold text-zinc-400">{update.childAge}</p>
                    </td>

                    {/* Parent */}
                    <td
                      className="py-4 px-6 whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/admin/parents/${update.parentId}`);
                      }}
                    >
                      <p className="font-extrabold text-zinc-900 hover:text-[#C8225A] hover:underline transition-colors cursor-pointer">
                        {update.parentName}
                      </p>
                      <p className="text-[11px] font-medium text-zinc-400">{update.parentEmail}</p>
                    </td>

                    {/* Delivered At */}
                    <td className="py-4 px-6 whitespace-nowrap text-zinc-500 font-medium">
                      {update.deliveredAt}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusBadge(update.status)}`}>
                        {update.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-4 px-6 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedUpdateModal(update)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-[#FFF0F2] hover:text-[#C8225A] text-zinc-700 text-xs font-extrabold transition-all cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredUpdates.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-zinc-100 bg-zinc-50/40 text-xs font-semibold text-zinc-500">
            <div>
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredUpdates.length)}–
              {Math.min(currentPage * itemsPerPage, filteredUpdates.length)} of {filteredUpdates.length} updates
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

      {/* ── View Detail Modal ── */}
      {selectedUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-zinc-100 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${getCategoryBadge(selectedUpdateModal.category)}`}>
                  {selectedUpdateModal.category}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${getStatusBadge(selectedUpdateModal.status)}`}>
                  {selectedUpdateModal.status}
                </span>
              </div>
              <button
                onClick={() => setSelectedUpdateModal(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-black text-zinc-900">{selectedUpdateModal.title}</h3>

              <div className="grid grid-cols-2 gap-3 p-3 bg-[#F7F6FB] rounded-2xl text-xs">
                <div>
                  <span className="text-[10px] font-extrabold text-zinc-400 uppercase block">Child</span>
                  <p className="font-extrabold text-zinc-800">{selectedUpdateModal.childName}</p>
                  <p className="text-[11px] font-semibold text-zinc-400">{selectedUpdateModal.childAge}</p>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-zinc-400 uppercase block">Parent</span>
                  <p className="font-extrabold text-zinc-800">{selectedUpdateModal.parentName}</p>
                  <p className="text-[11px] font-semibold text-zinc-400">{selectedUpdateModal.parentEmail}</p>
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Full Update Content</span>
                <p className="text-xs text-zinc-700 font-medium leading-relaxed bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                  {selectedUpdateModal.fullText}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold pt-1">
                <span>Delivered: {selectedUpdateModal.deliveredAt}</span>
                <span>Frequency: {selectedUpdateModal.frequency}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setSelectedUpdateModal(null)}
                className="px-6 py-2.5 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all cursor-pointer shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page Component (Wrapped in Suspense) ───────────────────────────────

export default function BentiUpdatesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-zinc-400">Loading Benti Updates...</div>}>
      <BentiUpdatesContent />
    </Suspense>
  );
}
