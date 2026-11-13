"use client";

import React, { useState, useMemo, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Newspaper,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  BookOpen,
  Tag,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronRight,
  Sparkles,
  Bold,
  Italic,
  List,
  Quote,
  LayoutGrid,
  Table as TableIcon,
  RotateCcw,
  Image as ImageIcon,
  Flame,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  BlogPost,
  INITIAL_BLOG_POSTS,
  INITIAL_BLOG_CATEGORIES,
  INITIAL_BLOG_AUTHORS,
  generateSlug,
  estimateReadTime,
} from "@/lib/benti-updates-data";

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
  const [posts, setPosts] = useState<BlogPost[]>(INITIAL_BLOG_POSTS);
  const [categories] = useState(INITIAL_BLOG_CATEGORIES);
  const [authors] = useState(INITIAL_BLOG_AUTHORS);

  // ─── Filter & Search State ──────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");
  const [selectedAuthorFilter, setSelectedAuthorFilter] = useState<string>("All");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // ─── Toast Feedback ─────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const addToast = (type: "success" | "error" | "info", message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };
  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // ─── Modals State ───────────────────────────────────────────────────────────
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<BlogPost | null>(null);
  const [previewingPost, setPreviewingPost] = useState<BlogPost | null>(null);

  // Form State
  const [postTitle, setPostTitle] = useState("");
  const [postSlug, setPostSlug] = useState("");
  const [postFeaturedImage, setPostFeaturedImage] = useState("");
  const [postCategoryId, setPostCategoryId] = useState("");
  const [postAuthorId, setPostAuthorId] = useState("");
  const [postExcerpt, setPostExcerpt] = useState("");
  const [postBody, setPostBody] = useState("");
  const [postStatus, setPostStatus] = useState<"Published" | "Draft" | "Scheduled">("Published");
  const [postScheduledDate, setPostScheduledDate] = useState("");
  const [postTags, setPostTags] = useState("");
  const [postBodyTab, setPostBodyTab] = useState<"edit" | "preview">("edit");
  const [postFormError, setPostFormError] = useState("");

  // ─── Metrics ────────────────────────────────────────────────────────────────
  const totalPublishedPosts = useMemo(
    () => posts.filter((p) => p.status === "Published").length,
    [posts]
  );
  const totalDraftPosts = useMemo(
    () => posts.filter((p) => p.status === "Draft").length,
    [posts]
  );
  const totalScheduledPosts = useMemo(
    () => posts.filter((p) => p.status === "Scheduled").length,
    [posts]
  );
  const totalViews = useMemo(
    () => posts.reduce((acc, p) => acc + (p.views || 0), 0),
    [posts]
  );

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

  // ─── Modal Handlers ─────────────────────────────────────────────────────────
  const openCreatePostModal = () => {
    setEditingPost(null);
    setPostTitle("");
    setPostSlug("");
    setPostFeaturedImage(PRESET_IMAGES[0].url);
    setPostCategoryId(categories[0]?.id || "");
    setPostAuthorId(authors[0]?.id || "");
    setPostExcerpt("");
    setPostBody("");
    setPostStatus("Published");
    setPostScheduledDate("");
    setPostTags("Parenting, Faith, Learning");
    setPostBodyTab("edit");
    setPostFormError("");
    setIsPostModalOpen(true);
  };

  const openEditPostModal = (post: BlogPost) => {
    setEditingPost(post);
    setPostTitle(post.title);
    setPostSlug(post.slug);
    setPostFeaturedImage(post.featuredImage);
    setPostCategoryId(post.categoryId);
    setPostAuthorId(post.authorId);
    setPostExcerpt(post.excerpt);
    setPostBody(post.body);
    setPostStatus(post.status);
    setPostScheduledDate(post.scheduledDate || "");
    setPostTags(post.tags.join(", "));
    setPostBodyTab("edit");
    setPostFormError("");
    setIsPostModalOpen(true);
  };

  const handlePostTitleChange = (val: string) => {
    setPostTitle(val);
    if (!editingPost || !postSlug) {
      setPostSlug(generateSlug(val));
    }
  };

  const insertBodyFormatting = (prefix: string, suffix: string = "") => {
    setPostBody((prev) => `${prev}\n${prefix}Text${suffix}\n`);
  };

  const handleSavePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim()) {
      setPostFormError("Please enter an article title.");
      return;
    }
    if (!postFeaturedImage.trim()) {
      setPostFormError("Please provide a featured image URL.");
      return;
    }
    if (!postBody.trim()) {
      setPostFormError("Article body content cannot be empty.");
      return;
    }

    const selectedCategory = categories.find((c) => c.id === postCategoryId) || categories[0];
    const selectedAuthor = authors.find((a) => a.id === postAuthorId) || authors[0];
    const generatedExcerpt =
      postExcerpt.trim() ||
      postBody
        .replace(/[#*>\-_`]/g, "")
        .trim()
        .slice(0, 160) + "...";

    const parsedTags = postTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const todayStr = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(new Date());

    if (editingPost) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === editingPost.id
            ? {
                ...p,
                title: postTitle.trim(),
                slug: postSlug.trim() || generateSlug(postTitle),
                featuredImage: postFeaturedImage.trim(),
                categoryId: selectedCategory?.id || "cat-1",
                categoryName: selectedCategory?.name || "General",
                authorId: selectedAuthor?.id || "author-1",
                authorName: selectedAuthor?.name || "Staff",
                authorAvatar: selectedAuthor?.avatar || "",
                authorRole: selectedAuthor?.role || "Writer",
                excerpt: generatedExcerpt,
                body: postBody,
                status: postStatus,
                scheduledDate: postStatus === "Scheduled" ? postScheduledDate : undefined,
                readTime: estimateReadTime(postBody),
                tags: parsedTags.length > 0 ? parsedTags : ["General"],
              }
            : p
        )
      );
      addToast("success", `Updated article "${postTitle}"`);
    } else {
      const newPost: BlogPost = {
        id: `post-${Date.now()}`,
        title: postTitle.trim(),
        slug: postSlug.trim() || generateSlug(postTitle),
        featuredImage: postFeaturedImage.trim(),
        categoryId: selectedCategory?.id || "cat-1",
        categoryName: selectedCategory?.name || "General",
        authorId: selectedAuthor?.id || "author-1",
        authorName: selectedAuthor?.name || "Staff",
        authorAvatar: selectedAuthor?.avatar || "",
        authorRole: selectedAuthor?.role || "Writer",
        excerpt: generatedExcerpt,
        body: postBody,
        status: postStatus,
        publishedAt: todayStr,
        scheduledDate: postStatus === "Scheduled" ? postScheduledDate : undefined,
        readTime: estimateReadTime(postBody),
        tags: parsedTags.length > 0 ? parsedTags : ["General"],
        views: 0,
        createdAt: new Date().toISOString().split("T")[0],
      };

      setPosts((prev) => [newPost, ...prev]);
      addToast("success", `Created new article "${postTitle}"`);
    }

    setIsPostModalOpen(false);
  };

  const handleDeletePostConfirm = () => {
    if (!deletingPost) return;
    setPosts((prev) => prev.filter((p) => p.id !== deletingPost.id));
    addToast("info", `Deleted "${deletingPost.title}"`);
    setDeletingPost(null);
  };

  const handleTogglePostStatus = (post: BlogPost) => {
    const nextStatus = post.status === "Published" ? "Draft" : "Published";
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p))
    );
    addToast(
      "success",
      `"${post.title}" is now ${nextStatus === "Published" ? "Published" : "in Drafts"}`
    );
  };

  return (
    <div className="space-y-6">
      {/* ── Breadcrumbs & Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-zinc-600 font-semibold mb-1">
            <Link href="/admin/parents" className="hover:text-zinc-800 transition-colors">
              Parent Space
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-900 font-extrabold">Benti Updates</span>
          </nav>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
              Benti Updates
            </h1>
            <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 bg-[#FFF0F2] text-[#B31046] rounded-full">
              {posts.length} Articles
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1">
            Publish parenting insights, faith devotions, and articles for parents.
          </p>
        </div>

        {/* Primary Action Button */}
        <button
          onClick={openCreatePostModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white font-extrabold text-xs shadow-md shadow-[#B31046]/20 transition-all cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Create Article
        </button>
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
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-zinc-900">{totalPublishedPosts}</span>
              <span className="text-xs text-zinc-600 font-semibold">/ {posts.length} total</span>
            </div>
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
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-zinc-900">
                {totalDraftPosts + totalScheduledPosts}
              </span>
              <span className="text-xs text-amber-600 font-semibold font-medium">In review</span>
            </div>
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
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-zinc-900">{totalViews.toLocaleString()}</span>
              <span className="text-xs text-[#B31046] font-semibold">total views</span>
            </div>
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
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-zinc-900">{categories.length}</span>
              <span className="text-xs text-blue-600 font-semibold">Manage &rarr;</span>
            </div>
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

      {/* ── Posts Listing ── */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-zinc-100 shadow-xs">
          <div className="w-14 h-14 bg-zinc-100 text-zinc-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Newspaper className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-zinc-800">No blog posts found</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
            No articles match your search or filter criteria. Try clearing filters or create a new article.
          </p>
          <button
            onClick={openCreatePostModal}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#B31046] hover:bg-[#960d3a] text-white rounded-full text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Write First Article
          </button>
        </div>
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
                    src={post.featuredImage}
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
                    onClick={() => setPreviewingPost(post)}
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
                      onClick={() => setPreviewingPost(post)}
                      className="text-sm sm:text-base font-extrabold text-zinc-900 line-clamp-2 hover:text-[#B31046] cursor-pointer transition-colors leading-snug"
                    >
                      {post.title}
                    </h3>

                    {/* Excerpt */}
                    <p className="text-xs text-zinc-500 mt-2 line-clamp-2 leading-relaxed font-medium">
                      {post.excerpt}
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
                      <button
                        onClick={() => openEditPostModal(post)}
                        title="Edit Article"
                        className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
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
                              src={post.featuredImage}
                              alt={post.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              onClick={() => setPreviewingPost(post)}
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
                            onClick={() => setPreviewingPost(post)}
                            className="p-1.5 text-zinc-600 hover:text-[#B31046] hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                            title="Preview"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openEditPostModal(post)}
                            className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* ── Modal: Create / Edit Article ── */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full border border-zinc-200 shadow-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FFF0F2] text-[#B31046] flex items-center justify-center">
                  <Newspaper className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-zinc-900">
                    {editingPost ? "Edit Blog Article" : "Create New Blog Article"}
                  </h3>
                  <p className="text-[11px] text-zinc-500 font-medium">
                    Configure featured image, category, author, and rich content.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPostModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePost} className="p-6 overflow-y-auto space-y-5 flex-1">
              {postFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {postFormError}
                </div>
              )}

              {/* Title & Slug */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-zinc-700">Article Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5 Bedtime Routines That Encourage Peaceful Sleep"
                    value={postTitle}
                    onChange={(e) => handlePostTitleChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 focus:outline-hidden focus:border-[#B31046]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700">URL Slug</label>
                  <input
                    type="text"
                    placeholder="article-slug"
                    value={postSlug}
                    onChange={(e) => setPostSlug(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-mono text-zinc-600 focus:outline-hidden focus:border-[#B31046]"
                  />
                </div>
              </div>

              {/* Category & Author */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700">Category *</label>
                  <select
                    value={postCategoryId}
                    onChange={(e) => setPostCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 focus:outline-hidden focus:border-[#B31046]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700">Author *</label>
                  <select
                    value={postAuthorId}
                    onChange={(e) => setPostAuthorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 focus:outline-hidden focus:border-[#B31046]"
                  >
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Featured Image */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#B31046]" />
                    Featured Image URL *
                  </label>
                  <span className="text-[11px] text-zinc-600 font-semibold">Recommended: 16:9 ratio</span>
                </div>

                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/photo-..."
                  value={postFeaturedImage}
                  onChange={(e) => setPostFeaturedImage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-mono text-zinc-700 focus:outline-hidden focus:border-[#B31046]"
                />

                {/* Preset image suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-zinc-600">Presets:</span>
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPostFeaturedImage(preset.url)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                        postFeaturedImage === preset.url
                          ? "bg-[#FFF0F2] border-[#B31046] text-[#B31046]"
                          : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Live Preview Box */}
                {postFeaturedImage && (
                  <div className="relative aspect-video max-h-48 w-full rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100 mt-2 shadow-inner">
                    <Image
                      src={postFeaturedImage}
                      alt="Featured image preview"
                      fill
                      sizes="100vw"
                      className="object-cover"
                      unoptimized
                    />
                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-bold backdrop-blur-xs">
                      Live Image Preview
                    </div>
                  </div>
                )}
              </div>

              {/* Excerpt */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-700">Summary / Excerpt</label>
                  <span className="text-[11px] text-zinc-600 font-semibold">Shown in preview cards</span>
                </div>
                <textarea
                  rows={2}
                  placeholder="A short summary that appears on the blog cards..."
                  value={postExcerpt}
                  onChange={(e) => setPostExcerpt(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-hidden focus:border-[#B31046]"
                />
              </div>

              {/* Body Content with Formatting Toolbar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-700">Body Content *</label>
                  <div className="flex items-center gap-1 bg-zinc-100 p-0.5 rounded-lg text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setPostBodyTab("edit")}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        postBodyTab === "edit" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500"
                      }`}
                    >
                      Editor
                    </button>
                    <button
                      type="button"
                      onClick={() => setPostBodyTab("preview")}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        postBodyTab === "preview" ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-500"
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {postBodyTab === "edit" ? (
                  <div className="rounded-2xl border border-zinc-200 overflow-hidden focus-within:border-[#B31046]">
                    {/* Toolbar */}
                    <div className="bg-zinc-50 px-3 py-1.5 border-b border-zinc-200 flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertBodyFormatting("## ")}
                        className="p-1 hover:bg-zinc-200 rounded text-xs font-black text-zinc-700 cursor-pointer"
                        title="Heading 2"
                      >
                        H2
                      </button>
                      <button
                        type="button"
                        onClick={() => insertBodyFormatting("### ")}
                        className="p-1 hover:bg-zinc-200 rounded text-xs font-black text-zinc-700 cursor-pointer"
                        title="Heading 3"
                      >
                        H3
                      </button>
                      <div className="w-px h-4 bg-zinc-300 mx-1" />
                      <button
                        type="button"
                        onClick={() => insertBodyFormatting("**", "**")}
                        className="p-1 hover:bg-zinc-200 rounded text-zinc-700 cursor-pointer"
                        title="Bold"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertBodyFormatting("*", "*")}
                        className="p-1 hover:bg-zinc-200 rounded text-zinc-700 cursor-pointer"
                        title="Italic"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertBodyFormatting("- ")}
                        className="p-1 hover:bg-zinc-200 rounded text-zinc-700 cursor-pointer"
                        title="Bullet List"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertBodyFormatting("> ")}
                        className="p-1 hover:bg-zinc-200 rounded text-zinc-700 cursor-pointer"
                        title="Quote"
                      >
                        <Quote className="w-3.5 h-3.5" />
                      </button>
                      <div className="ml-auto text-[11px] text-zinc-600 font-mono">
                        {estimateReadTime(postBody)}
                      </div>
                    </div>

                    <textarea
                      rows={8}
                      required
                      placeholder="Write your article body here... Use markdown or plain text with headings and lists."
                      value={postBody}
                      onChange={(e) => setPostBody(e.target.value)}
                      className="w-full p-3.5 text-xs font-mono leading-relaxed text-zinc-800 placeholder-zinc-400 focus:outline-hidden"
                    />
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50 max-h-60 overflow-y-auto">
                    <p className="whitespace-pre-line text-xs text-zinc-700 leading-relaxed font-sans">
                      {postBody || "Nothing written yet..."}
                    </p>
                  </div>
                )}
              </div>

              {/* Status & Tags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700">Publication Status</label>
                  <select
                    value={postStatus}
                    onChange={(e) => setPostStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 focus:outline-hidden focus:border-[#B31046]"
                  >
                    <option value="Published">Published (Live immediately)</option>
                    <option value="Draft">Draft (Save privately)</option>
                    <option value="Scheduled">Scheduled (Future publish)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-700">Tags (comma separated)</label>
                  <input
                    type="text"
                    placeholder="Parenting, Faith, Toddlers"
                    value={postTags}
                    onChange={(e) => setPostTags(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-hidden focus:border-[#B31046]"
                  />
                </div>
              </div>

              {postStatus === "Scheduled" && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
                  <label className="text-xs font-bold text-blue-900">Scheduled Date</label>
                  <input
                    type="date"
                    value={postScheduledDate}
                    onChange={(e) => setPostScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-blue-200 text-xs bg-white text-zinc-800"
                  />
                </div>
              )}

              {/* Footer */}
              <div className="pt-4 border-t border-zinc-100 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#B31046] hover:bg-[#960d3a] text-white text-xs font-black shadow-md shadow-[#B31046]/20 transition-all cursor-pointer"
                >
                  {editingPost ? "Save Changes" : "Publish Article"}
                </button>
              </div>
            </form>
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
                <button
                  onClick={() => {
                    const p = previewingPost;
                    setPreviewingPost(null);
                    openEditPostModal(p);
                  }}
                  className="px-3 py-1 bg-[#FFF0F2] text-[#B31046] rounded-lg text-xs font-bold hover:bg-[#ffe3e8] transition-colors cursor-pointer"
                >
                  Edit Article
                </button>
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
                  src={previewingPost.featuredImage}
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
                  &ldquo;{previewingPost.excerpt}&rdquo;
                </div>
              )}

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
                onClick={() => setDeletingPost(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeletePostConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
