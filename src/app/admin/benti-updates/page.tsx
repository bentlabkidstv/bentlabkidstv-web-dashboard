"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  BookOpen,
  Tag,
  Calendar,
  Clock,
  CheckCircle2,
  X,
  ChevronRight,
  LayoutGrid,
  Table as TableIcon,
  RotateCcw,
  Flame,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  BlogPost,
  BlogCategory,
} from "@/lib/benti-updates-data";
import {
  getAdminBlogs,
  getAdminBlog,
  deleteAdminBlog,
  updateAdminBlogStatus,
  getAdminBlogDashboardStats,
  getAdminBlogCategories,
  resolveAssetUrl,
  AdminBlogItem,
  AdminBlogDashboardStats,
  type ApiError,
} from "@/lib/api";

function stripHtml(html: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").trim();
}

function isHtml(content: string): boolean {
  if (!content) return false;
  return /<\/?[a-z][\s\S]*>/i.test(content);
}

function mapApiBlogToUi(b: AdminBlogItem): BlogPost {
  const statusMap: Record<string, "Published" | "Draft" | "Scheduled"> = {
    PUBLISHED: "Published",
    DRAFT: "Draft",
    SCHEDULED: "Scheduled",
  };
  const rawExcerpt = b.excerpt || "";
  const rawContent = ((b as unknown as Record<string, unknown>).content as string) || "";
  const cleanExcerpt = stripHtml(rawExcerpt);

  return {
    id: b.id,
    title: b.title,
    slug: b.slug,
    featuredImage: b.coverImage || PRESET_IMAGES[0].url,
    excerpt: cleanExcerpt || stripHtml(rawContent).slice(0, 160),
    body: rawContent || rawExcerpt || "",
    categoryId: b.category?.id || "cat-1",
    categoryName: b.category?.name || "General",
    authorId: b.author?.id || "author-1",
    authorName: b.author?.name || "Editorial Team",
    authorAvatar: b.author?.image || PRESET_AVATARS[0],
    authorRole: "Author",
    status: statusMap[b.status] || "Draft",
    publishedAt: b.publishedAt
      ? new Date(b.publishedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
      : "",
    scheduledDate: b.status === "SCHEDULED" && b.publishedAt ? b.publishedAt : undefined,
    readTime: b.readTimeMinutes ? `${b.readTimeMinutes} min read` : "3 min read",
    tags: Array.isArray(b.tags) && b.tags.length > 0 ? b.tags : ["Parenting"],
    views: b.readCount || 0,
    createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
  };
}

// ─── Preset Images & Avatars ──────────────────────────────────────────────────

const PRESET_IMAGES = [
  { label: "Play & Discovery", url: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=1000&auto=format&fit=crop&q=80" },
  { label: "Faith & Evening",  url: "https://images.unsplash.com/photo-1544717305-2782549b5136?w=1000&auto=format&fit=crop&q=80" },
  { label: "Healthy Food",     url: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1000&auto=format&fit=crop&q=80" },
  { label: "Morning Joy",      url: "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?w=1000&auto=format&fit=crop&q=80" },
  { label: "DIY Crafts",       url: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=1000&auto=format&fit=crop&q=80" },
  { label: "Mindful Parenting",url: "https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?w=1000&auto=format&fit=crop&q=80" },
];

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
];

const CATEGORY_COLOR_MAP: Record<string, { bg: string; text: string; border: string }> = {
  emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  amber:   { bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200" },
  blue:    { bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200" },
  rose:    { bg: "bg-rose-50",    text: "text-rose-700",    border: "border-rose-200" },
  purple:  { bg: "bg-purple-50",  text: "text-purple-700",  border: "border-purple-200" },
  indigo:  { bg: "bg-indigo-50",  text: "text-indigo-700",  border: "border-indigo-200" },
};

export default function BentiUpdatesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-zinc-400">Loading Benti Updates...</div>}>
      <BentiUpdatesContent />
    </Suspense>
  );
}

function BentiUpdatesContent() {
  // ─── Data State ─────────────────────────────────────────────────────────────
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [dashboardStats, setDashboardStats] = useState<AdminBlogDashboardStats | null>(null);

  // Dynamic authors list (current logged in admin + any authors referenced in posts)
  const authors = useMemo(() => {
    const currentAdminName =
      (typeof window !== "undefined" ? localStorage.getItem("user_name") : null) ||
      "Admin Team";
    const map = new Map<string, { id: string; name: string; role: string; avatar: string }>();
    map.set("admin-self", {
      id: "admin-self",
      name: currentAdminName,
      role: "Administrator",
      avatar: PRESET_AVATARS[0],
    });
    posts.forEach((p) => {
      if (p.authorId && !map.has(p.authorId)) {
        map.set(p.authorId, {
          id: p.authorId,
          name: p.authorName || "Author",
          role: p.authorRole || "Contributor",
          avatar: p.authorAvatar || PRESET_AVATARS[0],
        });
      }
    });
    return Array.from(map.values());
  }, [posts]);

  // ─── Filter & Search State ──────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");
  const [selectedAuthorFilter, setSelectedAuthorFilter] = useState<string>("All");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // ─── Toast Feedback ─────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounterRef = useRef(0);
  const addToast = useCallback((type: "success" | "error" | "info", message: string) => {
    toastCounterRef.current += 1;
    const id = `toast-${toastCounterRef.current}-${type}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ─── Backend Data Fetch on Mount ───────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      try {
        const [blogsRes, categoriesRes, statsRes] = await Promise.allSettled([
          getAdminBlogs(),
          getAdminBlogCategories(),
          getAdminBlogDashboardStats(),
        ]);

        if (!isMounted) return;

        if (blogsRes.status === "fulfilled" && Array.isArray(blogsRes.value?.data)) {
          const mapped = blogsRes.value.data.map(mapApiBlogToUi);
          setPosts(mapped);
        } else if (blogsRes.status === "fulfilled") {
          setPosts([]);
        }

        if (categoriesRes.status === "fulfilled" && Array.isArray(categoriesRes.value?.data)) {
          const colors: Array<"emerald" | "amber" | "blue" | "rose" | "purple" | "indigo"> = [
            "emerald", "amber", "blue", "rose", "purple", "indigo",
          ];
          setCategories(
            categoriesRes.value.data.map((c, idx) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              description: c.description || "",
              color: colors[idx % colors.length],
              postCount: c.blogCount || 0,
              createdAt: c.createdAt || "",
            }))
          );
        } else if (categoriesRes.status === "fulfilled") {
          setCategories([]);
        }

        if (statsRes.status === "fulfilled" && statsRes.value?.data) {
          setDashboardStats(statsRes.value.data);
        }
      } catch {
        setPosts([]);
        setCategories([]);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleManualRefresh = async () => {
    setIsLoading(true);
    try {
      const [blogsRes, categoriesRes, statsRes] = await Promise.allSettled([
        getAdminBlogs(),
        getAdminBlogCategories(),
        getAdminBlogDashboardStats(),
      ]);

      if (blogsRes.status === "fulfilled" && Array.isArray(blogsRes.value?.data)) {
        const mapped = blogsRes.value.data.map(mapApiBlogToUi);
        setPosts(mapped);
      } else if (blogsRes.status === "fulfilled") {
        setPosts([]);
      }

      if (categoriesRes.status === "fulfilled" && Array.isArray(categoriesRes.value?.data)) {
        const colors: Array<"emerald" | "amber" | "blue" | "rose" | "purple" | "indigo"> = [
          "emerald", "amber", "blue", "rose", "purple", "indigo",
        ];
        setCategories(
          categoriesRes.value.data.map((c, idx) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description || "",
            color: colors[idx % colors.length],
            postCount: c.blogCount || 0,
            createdAt: c.createdAt || "",
          }))
        );
      } else if (categoriesRes.status === "fulfilled") {
        setCategories([]);
      }

      if (statsRes.status === "fulfilled" && statsRes.value?.data) {
        setDashboardStats(statsRes.value.data);
      }
      addToast("success", "Refreshed updates and metrics.");
    } catch {
      addToast("error", "Failed to refresh updates.");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Modals State ───────────────────────────────────────────────────────────
  const [deletingPost, setDeletingPost] = useState<BlogPost | null>(null);
  const [previewingPost, setPreviewingPost] = useState<BlogPost | null>(null);

  // ─── Metrics ────────────────────────────────────────────────────────────────
  const totalPublishedPosts =
    dashboardStats?.overview?.publishedBlogs ??
    posts.filter((p) => p.status === "Published").length;
  const totalDraftPosts =
    dashboardStats?.overview?.draftBlogs ??
    posts.filter((p) => p.status === "Draft").length;
  const totalScheduledPosts =
    dashboardStats?.overview?.scheduledBlogs ??
    posts.filter((p) => p.status === "Scheduled").length;
  const totalViews =
    dashboardStats?.overview?.totalReads ??
    posts.reduce((acc, p) => acc + (p.views || 0), 0);

  // ─── Filtered Posts ─────────────────────────────────────────────────────────
  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (selectedCategoryFilter !== "All" && p.categoryId !== selectedCategoryFilter) {
        return false;
      }
      if (selectedAuthorFilter !== "All" && p.authorId !== selectedAuthorFilter) {
        return false;
      }
      if (selectedStatusFilter !== "All" && p.status !== selectedStatusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = p.title.toLowerCase().includes(q);
        const matchesExcerpt = p.excerpt.toLowerCase().includes(q);
        const matchesBody = p.body.toLowerCase().includes(q);
        const matchesAuthor = p.authorName.toLowerCase().includes(q);
        const matchesCategory = p.categoryName.toLowerCase().includes(q);
        const matchesTag = p.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesExcerpt && !matchesBody && !matchesAuthor && !matchesCategory && !matchesTag) {
          return false;
        }
      }
      return true;
    });
  }, [posts, selectedCategoryFilter, selectedAuthorFilter, selectedStatusFilter, searchQuery]);

  const handleDeletePostConfirm = async () => {
    if (!deletingPost) return;
    setIsDeleting(true);
    try {
      await deleteAdminBlog(deletingPost.id);
      setPosts((prev) => prev.filter((p) => p.id !== deletingPost.id));
      addToast("info", `Deleted "${deletingPost.title}"`);
      setDeletingPost(null);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      addToast("error", apiErr?.message || "Failed to delete article");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleTogglePostStatus = async (post: BlogPost) => {
    const nextStatus = post.status === "Published" ? "Draft" : "Published";
    const apiStatus = nextStatus === "Published" ? "PUBLISHED" : "DRAFT";
    try {
      await updateAdminBlogStatus(post.id, apiStatus);
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p))
      );
      addToast(
        "success",
        `"${post.title}" is now ${nextStatus === "Published" ? "Published" : "in Drafts"}`
      );
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      addToast("error", apiErr?.message || "Failed to update article status");
    }
  };

  const handleOpenPreview = async (post: BlogPost) => {
    setPreviewingPost(post);
    try {
      const res = await getAdminBlog(post.id);
      if (res?.data?.content) {
        setPreviewingPost((prev) =>
          prev && prev.id === post.id ? { ...prev, body: res.data.content } : prev
        );
      }
    } catch {
      // keep existing
    }
  };

  return (
    <div className="min-h-full p-6 sm:p-8 lg:p-10 space-y-8 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── Breadcrumbs & Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-zinc-600 font-semibold mb-2">
            <Link href="/admin/parents" className="hover:text-zinc-800 transition-colors">
              Parent Space
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-900 font-extrabold">Benti Updates</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
              Benti Updates
            </h1>
            <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-[#FFF0F2] text-[#B31046] rounded-full border border-[#B31046]/10">
              {posts.length} Articles
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1.5">
            Publish parenting insights, faith devotions, and articles for parents.
          </p>
        </div>

        {/* Primary Action Button */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => void handleManualRefresh()}
            disabled={isLoading}
            title="Refresh articles"
            className="p-2.5 rounded-full bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#B31046]" : ""}`} />
          </button>
          <Link
            href="/admin/benti-updates/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white font-extrabold text-xs shadow-md shadow-[#B31046]/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Create Article
          </Link>
        </div>
      </div>

      {/* ── Metric Overview Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Published Articles */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Published Posts
            </span>
            {isLoading ? (
              <div className="h-7 w-12 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-black text-zinc-900">{totalPublishedPosts}</span>
                <span className="text-xs text-zinc-600 font-semibold">/ {posts.length} total</span>
              </div>
            )}
          </div>
        </div>

        {/* Drafts & Pending */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Drafts & Scheduled
            </span>
            {isLoading ? (
              <div className="h-7 w-12 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-black text-zinc-900">
                  {totalDraftPosts + totalScheduledPosts}
                </span>
                <span className="text-xs text-amber-600 font-semibold font-medium">In review</span>
              </div>
            )}
          </div>
        </div>

        {/* Total Views / Engagement */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FFF0F2] text-[#B31046] flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Article Reads
            </span>
            {isLoading ? (
              <div className="h-7 w-12 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-black text-zinc-900">{totalViews.toLocaleString()}</span>
                <span className="text-xs text-[#B31046] font-semibold">total views</span>
              </div>
            )}
          </div>
        </div>

        {/* Categories Link Card */}
        <Link
          href="/admin/benti-updates/categories"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs hover:border-zinc-200 hover:shadow-md transition-all flex items-center gap-3.5 group cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Tag className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
                Categories
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-blue-600 transition-colors" />
            </div>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-black text-zinc-900">{categories.length}</span>
                <span className="text-xs text-blue-600 font-semibold">Manage &rarr;</span>
              </div>
            )}
          </div>
        </Link>
      </div>

      {/* ── Search, Filters & View Toggle Toolbar ── */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-zinc-100 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
          <input
            type="text"
            placeholder="Search articles by title, excerpt, tag, author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:border-[#B31046] transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns & Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Dropdown */}
          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-700 focus:outline-hidden focus:border-[#B31046] cursor-pointer"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Author Dropdown */}
          <select
            value={selectedAuthorFilter}
            onChange={(e) => setSelectedAuthorFilter(e.target.value)}
            aria-label="Filter by author"
            className="px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-700 focus:outline-hidden focus:border-[#B31046] cursor-pointer"
          >
            <option value="All">All Authors</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-700 focus:outline-hidden focus:border-[#B31046] cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
            <option value="Scheduled">Scheduled</option>
          </select>

          {/* View Toggle */}
          <div className="flex items-center bg-zinc-100 p-0.5 rounded-xl border border-zinc-200">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "grid" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500 hover:text-zinc-700"
              }`}
              title="Card Grid"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "table" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500 hover:text-zinc-700"
              }`}
              title="Table View"
            >
              <TableIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {(searchQuery || selectedCategoryFilter !== "All" || selectedAuthorFilter !== "All" || selectedStatusFilter !== "All") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategoryFilter("All");
                setSelectedAuthorFilter("All");
                setSelectedStatusFilter("All");
              }}
              className="px-2.5 py-2 text-xs font-bold text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 rounded-xl transition-all cursor-pointer"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Posts Listing / Loading / Empty State ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-zinc-100 overflow-hidden shadow-xs animate-pulse"
            >
              <div className="aspect-video w-full bg-zinc-200" />
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-20 bg-zinc-200 rounded-md" />
                  <div className="h-4 w-14 bg-zinc-100 rounded-md" />
                </div>
                <div className="h-5 w-5/6 bg-zinc-200 rounded-md" />
                <div className="h-3.5 w-full bg-zinc-100 rounded-md" />
                <div className="h-3.5 w-2/3 bg-zinc-100 rounded-md" />
                <div className="pt-4 mt-2 border-t border-zinc-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-zinc-200" />
                    <div className="h-3.5 w-20 bg-zinc-100 rounded-md" />
                  </div>
                  <div className="h-4 w-16 bg-zinc-100 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        posts.length === 0 ? (
          /* Completely Empty Database State */
          <div className="bg-white rounded-3xl p-8 sm:p-14 border border-zinc-100 shadow-xs flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
            <div className="w-20 h-20 rounded-3xl bg-[#FFF0F2] border border-[#B31046]/10 flex items-center justify-center text-[#B31046] mb-5 shadow-inner">
              <BookOpen className="w-10 h-10" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 bg-zinc-100 text-zinc-600 rounded-full mb-3">
              Database Empty
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
              No Benti Updates in Database
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-2 max-w-md leading-relaxed">
              There are currently no articles in the database. Share inspiring parenting insights, faith devotions, and activities with parents using BentLab Kids.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 mt-6 w-full sm:w-auto">
              <Link
                href="/admin/benti-updates/new"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#B31046] hover:bg-[#960d3a] text-white rounded-full text-xs font-bold transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Article</span>
              </Link>
              <Link
                href="/admin/benti-updates/categories"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-full text-xs font-bold transition-all cursor-pointer"
              >
                <Tag className="w-4 h-4" />
                <span>Manage Categories</span>
              </Link>
            </div>

            {/* Quick 3-Step Guide */}
            <div className="mt-8 pt-6 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left w-full">
              <div className="bg-zinc-50/70 p-3.5 rounded-2xl border border-zinc-100">
                <span className="text-[10px] font-black text-[#B31046] uppercase tracking-wider block mb-1">Step 1</span>
                <p className="text-xs font-bold text-zinc-800">Set Topics</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Define categories like Faith, Parenting, and Health.</p>
              </div>
              <div className="bg-zinc-50/70 p-3.5 rounded-2xl border border-zinc-100">
                <span className="text-[10px] font-black text-[#B31046] uppercase tracking-wider block mb-1">Step 2</span>
                <p className="text-xs font-bold text-zinc-800">Draft Content</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Write engaging articles with rich Markdown.</p>
              </div>
              <div className="bg-zinc-50/70 p-3.5 rounded-2xl border border-zinc-100">
                <span className="text-[10px] font-black text-[#B31046] uppercase tracking-wider block mb-1">Step 3</span>
                <p className="text-xs font-bold text-zinc-800">Publish or Schedule</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Launch now or set a future release date.</p>
              </div>
            </div>
          </div>
        ) : (
          /* Search Empty State */
          <div className="bg-white rounded-2xl p-12 text-center border border-zinc-100 shadow-xs max-w-md mx-auto">
            <div className="w-14 h-14 bg-zinc-100 text-zinc-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-800">No matching articles found</h3>
            <p className="text-xs text-zinc-500 mt-1">
              No articles match your current search or filter criteria. Try adjusting your query or resetting filters.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategoryFilter("All");
                setSelectedAuthorFilter("All");
                setSelectedStatusFilter("All");
              }}
              className="mt-4 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-full text-xs font-bold transition-all cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        )
      ) : viewMode === "grid" ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post) => {
            const category = categories.find((c) => c.id === post.categoryId);
            const colorConfig = category
              ? CATEGORY_COLOR_MAP[category.color] || CATEGORY_COLOR_MAP.emerald
              : CATEGORY_COLOR_MAP.emerald;

            return (
              <div
                key={post.id}
                className="group bg-white rounded-2xl border border-zinc-100 shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden"
              >
                {/* Featured Image */}
                <div className="relative aspect-video w-full bg-zinc-100 overflow-hidden">
                  <Image
                    src={resolveAssetUrl(post.featuredImage)}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    unoptimized
                  />
                  {/* Status Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-xs backdrop-blur-md ${
                        post.status === "Published"
                          ? "bg-emerald-600/90 text-white"
                          : post.status === "Scheduled"
                          ? "bg-blue-600/90 text-white"
                          : "bg-zinc-800/80 text-white"
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>

                  {/* Quick Preview overlay */}
                  <button
                    onClick={() => void handleOpenPreview(post)}
                    className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1.5 rounded-lg bg-white/95 text-zinc-900 text-[11px] font-extrabold flex items-center gap-1.5 shadow-md backdrop-blur-xs hover:bg-white cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#B31046]" />
                    Preview Post
                  </button>
                </div>

                {/* Card Content */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Category & Read Time */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${colorConfig.bg} ${colorConfig.text} ${colorConfig.border}`}
                      >
                        {post.categoryName}
                      </span>
                      <span className="text-[11px] font-medium text-zinc-600 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-zinc-600" />
                        {post.readTime}
                      </span>
                    </div>

                    {/* Title */}
                    <h3
                      onClick={() => void handleOpenPreview(post)}
                      className="text-sm sm:text-base font-extrabold text-zinc-900 line-clamp-2 hover:text-[#B31046] cursor-pointer transition-colors leading-snug"
                    >
                      {post.title}
                    </h3>

                    {/* Excerpt */}
                    <p className="text-xs text-zinc-500 mt-2 line-clamp-2 leading-relaxed font-medium">
                      {stripHtml(post.excerpt)}
                    </p>
                  </div>

                  {/* Footer: Author & Actions */}
                  <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
                    {/* Author info */}
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative w-7 h-7 rounded-full overflow-hidden shrink-0 border border-zinc-200">
                        <Image
                          src={post.authorAvatar || PRESET_AVATARS[0]}
                          alt={post.authorName}
                          fill
                          sizes="28px"
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-zinc-800 truncate">{post.authorName}</p>
                        <p className="text-[10px] text-zinc-600 truncate">{post.publishedAt}</p>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleTogglePostStatus(post)}
                        title={post.status === "Published" ? "Move to Draft" : "Publish Article"}
                        className="p-1.5 text-zinc-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            post.status === "Published" ? "text-emerald-600" : "text-zinc-600"
                          }`}
                        />
                      </button>
                      <Link
                        href={`/admin/benti-updates/new?edit=${post.id}`}
                        title="Edit Article"
                        className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setDeletingPost(post)}
                        title="Delete Article"
                        className="p-1.5 text-zinc-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-100 text-zinc-600 font-extrabold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Article</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredPosts.map((post) => {
                  const category = categories.find((c) => c.id === post.categoryId);
                  const colorConfig = category
                    ? CATEGORY_COLOR_MAP[category.color] || CATEGORY_COLOR_MAP.emerald
                    : CATEGORY_COLOR_MAP.emerald;

                  return (
                    <tr key={post.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-8 rounded-lg overflow-hidden shrink-0 bg-zinc-100 border border-zinc-200">
                            <Image
                              src={resolveAssetUrl(post.featuredImage)}
                              alt={post.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              onClick={() => void handleOpenPreview(post)}
                              className="font-bold text-zinc-900 truncate hover:text-[#B31046] cursor-pointer"
                            >
                              {post.title}
                            </p>
                            <p className="text-[10px] text-zinc-600 font-mono">/{post.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${colorConfig.bg} ${colorConfig.text} ${colorConfig.border}`}
                        >
                          {post.categoryName}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-zinc-800">{post.authorName}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            post.status === "Published"
                              ? "bg-emerald-100 text-emerald-800"
                              : post.status === "Scheduled"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-600 font-medium">
                        {post.publishedAt}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => void handleOpenPreview(post)}
                            className="p-1.5 text-zinc-600 hover:text-[#B31046] hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                            title="Preview"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/admin/benti-updates/new?edit=${post.id}`}
                            className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => setDeletingPost(post)}
                            className="p-1.5 text-zinc-600 hover:text-rose-600 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modal: Reader Preview ── */}
      {previewingPost && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-zinc-200 shadow-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
            <div className="px-5 py-3 border-b border-zinc-100 flex items-center justify-between bg-zinc-50 shrink-0">
              <span className="text-xs font-black text-zinc-600 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#B31046]" />
                Reader Preview
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/benti-updates/new?edit=${previewingPost.id}`}
                  className="px-3 py-1 bg-[#FFF0F2] text-[#B31046] rounded-lg text-xs font-bold hover:bg-[#ffe3e8] transition-colors cursor-pointer"
                >
                  Edit Article
                </Link>
                <button
                  onClick={() => setPreviewingPost(null)}
                  className="w-7 h-7 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8 space-y-6">
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-md">
                <Image
                  src={resolveAssetUrl(previewingPost.featuredImage)}
                  alt={previewingPost.title}
                  fill
                  sizes="100vw"
                  className="object-cover"
                  unoptimized
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="px-2.5 py-1 bg-[#FFF0F2] text-[#B31046] font-black rounded-lg text-[11px] uppercase tracking-wider">
                  {previewingPost.categoryName}
                </span>
                <span className="text-zinc-600 font-semibold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-zinc-600" />
                  {previewingPost.publishedAt}
                </span>
                <span className="text-zinc-600 font-semibold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-zinc-600" />
                  {previewingPost.readTime}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-zinc-900 leading-tight">
                {previewingPost.title}
              </h1>

              <div className="p-3.5 bg-zinc-50 rounded-2xl border border-zinc-200/80 flex items-center gap-3.5">
                <div className="relative w-11 h-11 rounded-full overflow-hidden shrink-0 border border-zinc-200">
                  <Image
                    src={previewingPost.authorAvatar || PRESET_AVATARS[0]}
                    alt={previewingPost.authorName}
                    fill
                    sizes="44px"
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div>
                  <h4 className="text-xs font-black text-zinc-900">{previewingPost.authorName}</h4>
                  <p className="text-[11px] font-semibold text-emerald-700">{previewingPost.authorRole}</p>
                </div>
              </div>

              {previewingPost.excerpt && (
                <div className="p-4 bg-[#FFF0F2]/60 rounded-2xl border-l-4 border-[#B31046] text-xs sm:text-sm font-semibold text-[#B31046] italic leading-relaxed">
                  &ldquo;{stripHtml(previewingPost.excerpt)}&rdquo;
                </div>
              )}

              {isHtml(previewingPost.body) ? (
                <div
                  className="text-xs sm:text-sm leading-relaxed text-zinc-700 font-sans space-y-3 [&_p]:mb-3 [&_p]:leading-relaxed [&_h1]:text-xl [&_h1]:font-black [&_h1]:text-zinc-900 [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-lg [&_h2]:font-black [&_h2]:text-zinc-900 [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:text-zinc-900 [&_h3]:mt-3 [&_h3]:mb-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#B31046] [&_blockquote]:bg-[#FFF0F2]/40 [&_blockquote]:pl-4 [&_blockquote]:py-2 [&_blockquote]:my-3 [&_blockquote]:italic [&_blockquote]:text-[#B31046] [&_blockquote]:rounded-r-xl [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2.5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2.5 [&_ol]:space-y-1 [&_li]:leading-relaxed [&_img]:rounded-2xl [&_img]:my-3 [&_img]:max-w-full [&_img]:shadow-sm [&_a]:text-[#B31046] [&_a]:underline [&_a]:font-bold [&_strong]:font-black [&_strong]:text-zinc-900"
                  dangerouslySetInnerHTML={{ __html: previewingPost.body }}
                />
              ) : (
                <div className="space-y-4 text-xs sm:text-sm leading-relaxed text-zinc-700 font-sans">
                  {previewingPost.body.split("\n\n").map((paragraph, idx) => {
                    if (paragraph.startsWith("### ")) {
                      return (
                        <h3 key={idx} className="text-base font-extrabold text-zinc-900 pt-2">
                          {paragraph.replace("### ", "")}
                        </h3>
                      );
                    }
                    if (paragraph.startsWith("## ")) {
                      return (
                        <h2 key={idx} className="text-lg font-black text-zinc-900 pt-3">
                          {paragraph.replace("## ", "")}
                        </h2>
                      );
                    }
                    if (paragraph.startsWith("> ")) {
                      return (
                        <blockquote
                          key={idx}
                          className="border-l-4 border-zinc-300 pl-4 my-2 italic text-zinc-600"
                        >
                          {paragraph.replace("> ", "")}
                        </blockquote>
                      );
                    }
                    return (
                      <p key={idx} className="whitespace-pre-line">
                        {paragraph}
                      </p>
                    );
                  })}
                </div>
              )}

              {previewingPost.tags.length > 0 && (
                <div className="pt-4 border-t border-zinc-100 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-zinc-600 mr-1">Tags:</span>
                  {previewingPost.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-700 text-[11px] font-semibold"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Delete Confirmation ── */}
      {deletingPost && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center border border-zinc-200 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900">Confirm Deletion</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Are you sure you want to delete &ldquo;{deletingPost.title}&rdquo;? This cannot be undone.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                disabled={isDeleting}
                onClick={() => setDeletingPost(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={handleDeletePostConfirm}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
