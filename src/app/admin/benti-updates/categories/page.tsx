"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import {
  Tag,
  Search,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  X,
  Layers,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  BlogCategory,
  BlogPost,
  generateSlug,
} from "@/lib/benti-updates-data";
import {
  getAdminBlogCategories,
  getAdminBlogs,
  createAdminBlogCategory,
  updateAdminBlogCategory,
  deleteAdminBlogCategory,
  type ApiError,
} from "@/lib/api";

const CATEGORY_COLOR_MAP: Record<string, { bg: string; text: string; border: string }> = {
  emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  amber:   { bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200" },
  blue:    { bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200" },
  rose:    { bg: "bg-rose-50",    text: "text-rose-700",    border: "border-rose-200" },
  purple:  { bg: "bg-purple-50",  text: "text-purple-700",  border: "border-purple-200" },
  indigo:  { bg: "bg-indigo-50",  text: "text-indigo-700",  border: "border-indigo-200" },
};

export default function BlogCategoriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-zinc-400">Loading Categories...</div>}>
      <BlogCategoriesContent />
    </Suspense>
  );
}

function BlogCategoriesContent() {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BlogCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<BlogCategory | null>(null);

  // Form state
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catColor, setCatColor] = useState<BlogCategory["color"]>("emerald");
  const [formError, setFormError] = useState("");

  // Toasts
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

  // Fetch from backend on Mount
  useEffect(() => {
    let isMounted = true;

    const loadInitialCategories = async () => {
      try {
        const [catRes, blogRes] = await Promise.allSettled([
          getAdminBlogCategories(),
          getAdminBlogs(),
        ]);
        if (!isMounted) return;

        if (catRes.status === "fulfilled" && Array.isArray(catRes.value?.data)) {
          const colors: Array<BlogCategory["color"]> = ["emerald", "amber", "blue", "rose", "purple", "indigo"];
          setCategories(
            catRes.value.data.map((c, idx) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              description: c.description || "",
              color: colors[idx % colors.length],
              postCount: c.blogCount || 0,
              createdAt: c.createdAt ? c.createdAt.split("T")[0] : "",
            }))
          );
        } else if (catRes.status === "fulfilled") {
          setCategories([]);
        }

        if (blogRes.status === "fulfilled" && Array.isArray(blogRes.value?.data)) {
          setPosts(
            blogRes.value.data.map((b) => ({
              id: b.id,
              title: b.title,
              slug: b.slug,
              featuredImage: b.coverImage || "",
              excerpt: b.excerpt || "",
              body: "",
              categoryId: b.category?.id || "",
              categoryName: b.category?.name || "",
              authorId: b.author?.id || "",
              authorName: b.author?.name || "",
              authorAvatar: b.author?.image || "",
              authorRole: "Author",
              status: (b.status === "PUBLISHED" ? "Published" : b.status === "SCHEDULED" ? "Scheduled" : "Draft") as "Published" | "Draft" | "Scheduled",
              publishedAt: b.publishedAt || "",
              readTime: b.readTimeMinutes ? `${b.readTimeMinutes} min read` : "3 min read",
              tags: Array.isArray(b.tags) ? b.tags : [],
              views: b.readCount || 0,
              createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
            }))
          );
        } else if (blogRes.status === "fulfilled") {
          setPosts([]);
        }
      } catch {
        setCategories([]);
        setPosts([]);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadInitialCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleManualRefresh = async () => {
    setIsLoading(true);
    try {
      const [catRes, blogRes] = await Promise.allSettled([
        getAdminBlogCategories(),
        getAdminBlogs(),
      ]);

      if (catRes.status === "fulfilled" && Array.isArray(catRes.value?.data)) {
        const colors: Array<BlogCategory["color"]> = ["emerald", "amber", "blue", "rose", "purple", "indigo"];
        setCategories(
          catRes.value.data.map((c, idx) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description || "",
            color: colors[idx % colors.length],
            postCount: c.blogCount || 0,
            createdAt: c.createdAt ? c.createdAt.split("T")[0] : "",
          }))
        );
      } else if (catRes.status === "fulfilled") {
        setCategories([]);
      }

      if (blogRes.status === "fulfilled" && Array.isArray(blogRes.value?.data)) {
        setPosts(
          blogRes.value.data.map((b) => ({
            id: b.id,
            title: b.title,
            slug: b.slug,
            featuredImage: b.coverImage || "",
            excerpt: b.excerpt || "",
            body: "",
            categoryId: b.category?.id || "",
            categoryName: b.category?.name || "",
            authorId: b.author?.id || "",
            authorName: b.author?.name || "",
            authorAvatar: b.author?.image || "",
            authorRole: "Author",
            status: (b.status === "PUBLISHED" ? "Published" : b.status === "SCHEDULED" ? "Scheduled" : "Draft") as "Published" | "Draft" | "Scheduled",
            publishedAt: b.publishedAt || "",
            readTime: b.readTimeMinutes ? `${b.readTimeMinutes} min read` : "3 min read",
            tags: Array.isArray(b.tags) ? b.tags : [],
            views: b.readCount || 0,
            createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
          }))
        );
      } else if (blogRes.status === "fulfilled") {
        setPosts([]);
      }

      addToast("success", "Refreshed categories.");
    } catch {
      addToast("error", "Failed to refresh categories.");
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered categories
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.toLowerCase();
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  // Handlers
  const openCreateModal = () => {
    setEditingCategory(null);
    setCatName("");
    setCatSlug("");
    setCatDescription("");
    setCatColor("emerald");
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (cat: BlogCategory) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatDescription(cat.description);
    setCatColor(cat.color);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      setFormError("Category name is required.");
      return;
    }

    setIsSaving(true);
    setFormError("");

    try {
      if (editingCategory) {
        const res = await updateAdminBlogCategory(editingCategory.id, {
          name: catName.trim(),
          slug: catSlug.trim() || generateSlug(catName),
          description: catDescription.trim(),
        });
        setCategories((prev) =>
          prev.map((c) =>
            c.id === editingCategory.id
              ? {
                  ...c,
                  name: res?.data?.name || catName.trim(),
                  slug: res?.data?.slug || catSlug.trim() || generateSlug(catName),
                  description: res?.data?.description ?? catDescription.trim(),
                  color: catColor,
                }
              : c
          )
        );
        addToast("success", `Updated category "${catName}"`);
      } else {
        const res = await createAdminBlogCategory({
          name: catName.trim(),
          slug: catSlug.trim() || generateSlug(catName),
          description: catDescription.trim(),
        });
        const newCat: BlogCategory = {
          id: res?.data?.id || `cat-${Date.now()}`,
          name: res?.data?.name || catName.trim(),
          slug: res?.data?.slug || catSlug.trim() || generateSlug(catName),
          description: res?.data?.description ?? catDescription.trim(),
          color: catColor,
          postCount: 0,
          createdAt: new Date().toISOString().split("T")[0],
        };
        setCategories((prev) => [...prev, newCat]);
        addToast("success", `Added new category "${catName}"`);
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setFormError(apiErr?.message || "Failed to save category. Please try again.");
      addToast("error", apiErr?.message || "Failed to save category");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    const hasPosts = posts.some((p) => p.categoryId === deletingCategory.id);
    if (hasPosts) {
      addToast("error", `Cannot delete category while articles are assigned to it.`);
      setDeletingCategory(null);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAdminBlogCategory(deletingCategory.id);
      setCategories((prev) => prev.filter((c) => c.id !== deletingCategory.id));
      addToast("info", `Deleted category "${deletingCategory.name}"`);
      setDeletingCategory(null);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      addToast("error", apiErr?.message || "Failed to delete category");
    } finally {
      setIsDeleting(false);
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
            <Link href="/admin/benti-updates" className="hover:text-zinc-800 transition-colors">
              Benti Updates
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-900 font-extrabold">Categories</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
              Blog Categories
            </h1>
            <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-[#FFF0F2] text-[#B31046] rounded-full border border-[#B31046]/10">
              {categories.length} Topics
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1.5">
            Organize Benti Updates articles into clear, meaningful topical collections.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => void handleManualRefresh()}
            disabled={isLoading}
            title="Refresh categories"
            className="p-2.5 rounded-full bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#B31046]" : ""}`} />
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white font-extrabold text-xs shadow-md shadow-[#B31046]/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Add Category
          </button>
        </div>
      </div>

      {/* ── Metric Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FFF0F2] text-[#B31046] flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Total Categories
            </span>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-black text-zinc-900 mt-0.5">{categories.length}</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Assigned Articles
            </span>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-black text-zinc-900 mt-0.5">
                {categories.reduce((acc, c) => acc + c.postCount, 0)}
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5 col-span-2 sm:col-span-1">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Active Topics
            </span>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-black text-zinc-900 mt-0.5">{categories.length}</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <div className="bg-white rounded-2xl p-3.5 border border-zinc-100 shadow-xs flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
          <input
            type="text"
            placeholder="Search categories by name, slug or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:border-[#B31046]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Category Cards Grid / Loading / Empty State ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, n) => (
            <div
              key={n}
              className="bg-white rounded-2xl p-5 border border-zinc-100 shadow-xs space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-20 bg-zinc-200 rounded-md" />
                <div className="h-5 w-16 bg-zinc-100 rounded-full" />
              </div>
              <div className="h-5 w-36 bg-zinc-200 rounded-md" />
              <div className="h-3.5 w-24 bg-zinc-100 rounded-md" />
              <div className="space-y-1.5 pt-1">
                <div className="h-3 w-full bg-zinc-100 rounded-md" />
                <div className="h-3 w-3/4 bg-zinc-100 rounded-md" />
              </div>
              <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
                <div className="h-4 w-24 bg-zinc-100 rounded-md" />
                <div className="h-6 w-16 bg-zinc-100 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredCategories.length === 0 ? (
        categories.length === 0 ? (
          /* Completely Empty Database State */
          <div className="bg-white rounded-3xl p-8 sm:p-14 border border-zinc-100 shadow-xs flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
            <div className="w-20 h-20 rounded-3xl bg-[#FFF0F2] border border-[#B31046]/10 flex items-center justify-center text-[#B31046] mb-5 shadow-inner">
              <Tag className="w-10 h-10" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 bg-zinc-100 text-zinc-600 rounded-full mb-3">
              Database Empty
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
              No Blog Categories in Database
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-2 max-w-md leading-relaxed">
              There are currently no categories in the database. Categories help parents discover and filter Benti Updates articles by topics such as Faith, Parenting, and Health.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 mt-6 w-full sm:w-auto">
              <button
                onClick={openCreateModal}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#B31046] hover:bg-[#960d3a] text-white rounded-full text-xs font-bold transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Category</span>
              </button>
              <Link
                href="/admin/benti-updates"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-full text-xs font-bold transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>View Benti Updates</span>
              </Link>
            </div>

            {/* Quick Inspiration Pills */}
            <div className="mt-8 pt-6 border-t border-zinc-100 w-full text-center">
              <span className="text-xs font-bold text-zinc-700 block mb-3">
                Suggested category ideas to create:
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {["Faith & Devotions", "Positive Parenting", "Kids Health & Nutrition", "Bedtime Stories", "Fun Family Activities"].map(
                  (idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => {
                        openCreateModal();
                        setCatName(idea);
                        setCatSlug(generateSlug(idea));
                      }}
                      className="px-3 py-1.5 rounded-full bg-zinc-50 hover:bg-[#FFF0F2] hover:text-[#B31046] border border-zinc-200 text-xs font-semibold text-zinc-600 transition-colors cursor-pointer"
                    >
                      + {idea}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Search Empty State */
          <div className="bg-white rounded-2xl p-12 text-center border border-zinc-100 shadow-xs max-w-md mx-auto">
            <div className="w-14 h-14 bg-zinc-100 text-zinc-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-800">No categories found</h3>
            <p className="text-xs text-zinc-500 mt-1">
              No categories match &ldquo;{searchQuery}&rdquo;. Try another search term or clear the search.
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="mt-4 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-full text-xs font-bold transition-all cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => {
            const colorConfig = CATEGORY_COLOR_MAP[cat.color] || CATEGORY_COLOR_MAP.emerald;
            const postCount = posts.filter((p) => p.categoryId === cat.id).length;

            return (
              <div
                key={cat.id}
                className="bg-white rounded-2xl p-5 border border-zinc-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border ${colorConfig.bg} ${colorConfig.text} ${colorConfig.border}`}
                    >
                      {cat.name}
                    </span>
                    <span className="text-xs font-extrabold text-zinc-600 bg-zinc-100 px-2.5 py-0.5 rounded-full">
                      {postCount} {postCount === 1 ? "article" : "articles"}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-zinc-900">{cat.name}</h3>
                  <code className="text-[11px] text-zinc-600 block mt-0.5 font-mono">
                    /{cat.slug}
                  </code>
                  <p className="text-xs text-zinc-500 mt-2.5 leading-relaxed font-medium">
                    {cat.description || "No description provided."}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-600">
                    Created {cat.createdAt}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(cat)}
                      className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                      title="Edit category"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingCategory(cat)}
                      className="p-1.5 text-zinc-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Modal: Create / Edit Category ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-zinc-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#B31046]" />
                <h3 className="text-sm font-extrabold text-zinc-900">
                  {editingCategory ? "Edit Category" : "Add New Blog Category"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-zinc-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Toddler Milestones"
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (!editingCategory) setCatSlug(generateSlug(e.target.value));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold focus:border-[#B31046] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">URL Slug</label>
                <input
                  type="text"
                  placeholder="toddler-milestones"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs font-mono text-zinc-600 focus:border-[#B31046] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Description</label>
                <textarea
                  rows={2}
                  placeholder="Short description for what this category covers..."
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs focus:border-[#B31046] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Badge Theme</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["emerald", "amber", "blue", "rose", "purple", "indigo"] as const).map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setCatColor(color)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border text-center transition-all cursor-pointer ${
                        catColor === color
                          ? "bg-zinc-900 text-white border-zinc-900 shadow-xs"
                          : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-bold text-zinc-500 hover:bg-zinc-100 rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-[#B31046] hover:bg-[#960d3a] text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSaving ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingCategory ? "Save Category" : "Add Category"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Delete Confirmation ── */}
      {deletingCategory && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center border border-zinc-200 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900">Delete Category</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Are you sure you want to delete category &ldquo;{deletingCategory.name}&rdquo;?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                disabled={isDeleting}
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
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
