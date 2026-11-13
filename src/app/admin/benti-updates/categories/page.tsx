"use client";

import React, { useState, useMemo, Suspense } from "react";
import Link from "next/link";
import {
  Tag,
  Search,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  AlertCircle,
  X,
  Layers,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  BlogCategory,
  INITIAL_BLOG_CATEGORIES,
  INITIAL_BLOG_POSTS,
  generateSlug,
} from "@/lib/benti-updates-data";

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
  const [categories, setCategories] = useState<BlogCategory[]>(INITIAL_BLOG_CATEGORIES);
  const [posts] = useState(INITIAL_BLOG_POSTS);
  const [searchQuery, setSearchQuery] = useState("");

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

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      setFormError("Category name is required.");
      return;
    }

    if (editingCategory) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingCategory.id
            ? {
                ...c,
                name: catName.trim(),
                slug: catSlug.trim() || generateSlug(catName),
                description: catDescription.trim(),
                color: catColor,
              }
            : c
        )
      );
      addToast("success", `Updated category "${catName}"`);
    } else {
      const newCat: BlogCategory = {
        id: `cat-${Date.now()}`,
        name: catName.trim(),
        slug: catSlug.trim() || generateSlug(catName),
        description: catDescription.trim(),
        color: catColor,
        postCount: 0,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setCategories((prev) => [...prev, newCat]);
      addToast("success", `Added new category "${catName}"`);
    }
    setIsModalOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!deletingCategory) return;
    const hasPosts = posts.some((p) => p.categoryId === deletingCategory.id);
    if (hasPosts) {
      addToast("error", `Cannot delete category while articles are assigned to it.`);
      setDeletingCategory(null);
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== deletingCategory.id));
    addToast("info", `Deleted category "${deletingCategory.name}"`);
    setDeletingCategory(null);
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
            <Link href="/admin/benti-updates" className="hover:text-zinc-800 transition-colors">
              Benti Updates
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-900 font-extrabold">Categories</span>
          </nav>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
              Blog Categories
            </h1>
            <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 bg-[#FFF0F2] text-[#B31046] rounded-full">
              {categories.length} Topics
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1">
            Organize Benti Updates articles into clear, meaningful topical collections.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white font-extrabold text-xs shadow-md shadow-[#B31046]/20 transition-all cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Add Category
        </button>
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
            <p className="text-2xl font-black text-zinc-900 mt-0.5">{categories.length}</p>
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
            <p className="text-2xl font-black text-zinc-900 mt-0.5">
              {categories.reduce((acc, c) => acc + c.postCount, 0)}
            </p>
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
            <p className="text-2xl font-black text-zinc-900 mt-0.5">{categories.length}</p>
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

      {/* ── Category Cards Grid ── */}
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
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-bold text-zinc-500 hover:bg-zinc-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#B31046] hover:bg-[#960d3a] text-white text-xs font-black shadow-xs cursor-pointer"
                >
                  {editingCategory ? "Save Category" : "Add Category"}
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
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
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
