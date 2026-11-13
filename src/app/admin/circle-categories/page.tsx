"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Tag,
  Plus,
  MessageSquare,
  Edit2,
  Trash2,
  Lock,
  Layers,
  X,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ShieldAlert,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  CircleCategory,
} from "@/lib/circle-data";
import {
  getAdminForumCategories,
  createAdminForumCategory,
  updateAdminForumCategory,
  deleteAdminForumCategory,
  AdminForumCategory,
} from "@/lib/api";

// ─── Helper Functions ────────────────────────────────────────────────────────

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapApiCategoryToCircleCategory(c: AdminForumCategory): CircleCategory {
  const isGeneral = c.slug === "general-parenting" || c.name.toLowerCase() === "general parenting";
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description || "",
    discussionsCount: c._count?.posts ?? 0,
    status: c.status === "ACTIVE" ? "Active" : "Inactive",
    isProtected: isGeneral,
  };
}

export default function CircleCategoriesDirectoryPage() {
  const router = useRouter();

  // State
  const [categories, setCategories] = useState<CircleCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<CircleCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<CircleCategory | null>(null);

  // Form State
  const [formName, setFormName] = useState<string>("");
  const [formDescription, setFormDescription] = useState<string>("");
  const [formStatus, setFormStatus] = useState<"Active" | "Inactive">("Active");
  const [formError, setFormError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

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

  // Fetch from backend
  const loadCategories = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await getAdminForumCategories();
      if (res && Array.isArray(res.data)) {
        const mapped = res.data.map(mapApiCategoryToCircleCategory);
        setCategories(mapped);
      } else {
        setCategories([]);
      }
    } catch (err: any) {
      console.error("[CircleCategories] fetch error:", err);
      setFetchError(err?.message || "Failed to load categories from backend.");
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [categories.length]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Metrics
  const activeCategoriesCount = useMemo(
    () => categories.filter((c) => c.status === "Active").length,
    [categories]
  );

  const totalCategorizedDiscussions = useMemo(
    () => categories.reduce((sum, c) => sum + (c.discussionsCount || 0), 0),
    [categories]
  );

  const generalParentingCount = useMemo(() => {
    const gen = categories.find((c) => c.slug === "general-parenting" || c.name.toLowerCase() === "general parenting");
    return gen ? gen.discussionsCount : 0;
  }, [categories]);

  // Sorted Categories: Pinned system category ("General Parenting") ALWAYS at the bottom
  const sortedCategories = useMemo(() => {
    const custom = categories.filter(
      (c) => c.slug !== "general-parenting" && !c.isProtected
    );
    const pinned = categories.filter(
      (c) => c.slug === "general-parenting" || c.isProtected
    );
    return [...custom, ...pinned];
  }, [categories]);

  // Modal Handlers
  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setFormName("");
    setFormDescription("");
    setFormStatus("Active");
    setFormError("");
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (cat: CircleCategory, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent row click navigation
    if (cat.isProtected || cat.slug === "general-parenting") return;
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormDescription(cat.description || "");
    setFormStatus(cat.status);
    setFormError("");
    setIsAddModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) {
      setFormError("Category name is required.");
      return;
    }

    const slug = generateSlug(cleanName);

    // Duplicate check
    const duplicate = categories.find(
      (c) => c.slug === slug && c.id !== editingCategory?.id
    );
    if (duplicate) {
      setFormError(`A category with slug "${slug}" already exists.`);
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      if (editingCategory) {
        // Edit mode (PATCH /api/v1/admin/forum-categories/{id})
        const res = await updateAdminForumCategory(editingCategory.id, {
          name: cleanName,
          slug,
          description: formDescription.trim(),
          status: formStatus === "Active" ? "ACTIVE" : "INACTIVE",
        });

        const updated = res.data
          ? mapApiCategoryToCircleCategory(res.data)
          : {
              ...editingCategory,
              name: cleanName,
              slug,
              description: formDescription.trim(),
              status: formStatus,
            };

        setCategories((prev) =>
          prev.map((c) => (c.id === editingCategory.id ? updated : c))
        );
        addToast("success", `Category "${cleanName}" updated successfully.`);
      } else {
        // Add mode (POST /api/v1/admin/forum-categories)
        const res = await createAdminForumCategory({
          name: cleanName,
          slug,
          description: formDescription.trim(),
          status: formStatus === "Active" ? "ACTIVE" : "INACTIVE",
          sortOrder: categories.length,
        });

        const newCat = res.data
          ? mapApiCategoryToCircleCategory(res.data)
          : {
              id: slug,
              name: cleanName,
              slug,
              description: formDescription.trim(),
              discussionsCount: 0,
              status: formStatus,
              isProtected: false,
            };

        setCategories((prev) => [...prev, newCat]);
        addToast("success", `Category "${cleanName}" created successfully.`);
      }

      setIsAddModalOpen(false);
    } catch (err: any) {
      console.error("[CircleCategories] save error:", err);
      setFormError(err?.message || "Failed to save category to backend.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Category Status (Active / Inactive)
  const handleToggleStatus = async (cat: CircleCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    if (cat.isProtected || cat.slug === "general-parenting") {
      addToast("info", "Default system category 'General Parenting' cannot be deactivated.");
      return;
    }

    const nextStatus = cat.status === "Active" ? "Inactive" : "Active";
    
    // Optimistic UI update
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, status: nextStatus } : c))
    );

    try {
      await updateAdminForumCategory(cat.id, {
        status: nextStatus === "Active" ? "ACTIVE" : "INACTIVE",
      });
      addToast(
        nextStatus === "Active" ? "success" : "info",
        `Category "${cat.name}" is now ${nextStatus}.`
      );
    } catch (err: any) {
      console.error("[CircleCategories] status toggle error:", err);
      // Revert on error
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, status: cat.status } : c))
      );
      addToast("error", err?.message || "Failed to update category status on server.");
    }
  };

  // Delete Category Handler
  const handleConfirmDeleteCategory = async () => {
    if (!deletingCategory) return;
    if (deletingCategory.isProtected || deletingCategory.slug === "general-parenting") {
      addToast("error", "Default system category cannot be deleted.");
      setDeletingCategory(null);
      return;
    }

    if (deletingCategory.discussionsCount > 0) {
      addToast(
        "error",
        "Cannot delete category with active discussions. Reassign discussions first."
      );
      setDeletingCategory(null);
      return;
    }

    const targetCat = deletingCategory;
    try {
      await deleteAdminForumCategory(targetCat.id);
      setCategories((prev) => prev.filter((c) => c.id !== targetCat.id));
      addToast("info", `Category "${targetCat.name}" deleted successfully.`);
    } catch (err: any) {
      console.error("[CircleCategories] delete error:", err);
      addToast("error", err?.message || "Failed to delete category on backend.");
    } finally {
      setDeletingCategory(null);
    }
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. PAGE HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center shadow-xs">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
                Circle Categories
              </h1>
              <p className="text-xs font-semibold text-zinc-400">
                Manage community discussion categories synced live with the backend.
              </p>
            </div>
          </div>
        </div>

        {/* Top-Right Action */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadCategories}
            title="Refresh Categories"
            className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? "animate-spin text-[#C8225A]" : ""}`} />
          </button>
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold transition-all cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Error Alert if any */}
      {fetchError && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900 font-semibold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Notice: {fetchError} (Showing cached/fallback view)</span>
          </div>
          <button
            onClick={loadCategories}
            className="px-3 py-1 bg-amber-600 text-white rounded-full text-[11px] font-bold hover:bg-amber-700 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── 2. STAT METRIC CARDS ── */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 1: Active Categories */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
              Active Categories
            </span>
            <span className="text-3xl font-black text-zinc-900 tracking-tight">
              {loading ? "..." : activeCategoriesCount}
            </span>
            <p className="text-xs font-semibold text-zinc-400">
              Of {categories.length} total categories
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#3DAA5C] flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2: Total Categorized Discussions */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
              Total Categorized Discussions
            </span>
            <span className="text-3xl font-black text-zinc-900 tracking-tight">
              {loading ? "..." : totalCategorizedDiscussions}
            </span>
            <p className="text-xs font-semibold text-zinc-400">Assigned across all categories</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3: Discussions in General Parenting */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
              Discussions in General Parenting
            </span>
            <span className="text-3xl font-black text-zinc-900 tracking-tight">
              {loading ? "..." : generalParentingCount}
            </span>
            <p className="text-xs font-semibold text-zinc-400">Default fallback category</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2B7ED4] flex items-center justify-center shrink-0">
            <Tag className="w-6 h-6" />
          </div>
        </div>
      </section>

      {/* ── 3. CATEGORIES TABLE ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">All Categories</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-xs font-bold">
              {loading ? "Loading..." : `${categories.length} categories`}
            </span>
          </div>
        </div>

        {/* Categories Table */}
        <div className="overflow-x-auto">
          {loading && categories.length === 0 ? (
            <div className="p-12 text-center text-xs font-bold text-zinc-400 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#C8225A]" />
              <span>Loading forum categories from server...</span>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Category Name</th>
                  <th className="py-3.5 px-6">Slug / Key</th>
                  <th className="py-3.5 px-6">Discussions Count</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {sortedCategories.map((cat) => {
                  const isGeneralParenting =
                    cat.slug === "general-parenting" || cat.isProtected;

                  return (
                    <tr
                      key={cat.id}
                      onClick={() => router.push(`/admin/circle-categories/${cat.id}`)}
                      className="hover:bg-zinc-50/80 transition-colors group cursor-pointer"
                    >
                      {/* 1. Category Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-zinc-900 group-hover:text-[#C8225A] transition-colors flex items-center gap-2">
                              <span>{cat.name}</span>
                              {isGeneralParenting && (
                                <span className="text-[10px] font-extrabold bg-blue-50 text-[#2B7ED4] border border-blue-200/60 px-2 py-0.5 rounded-full">
                                  Default System Category
                                </span>
                              )}
                            </p>
                            {cat.description && (
                              <p className="text-[11px] font-medium text-zinc-400 truncate max-w-sm mt-0.5">
                                {cat.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 2. Slug / Key */}
                      <td className="py-4 px-6 font-mono text-zinc-500 font-bold">
                        <span className="bg-zinc-100 px-2.5 py-1 rounded-md text-[11px]">
                          #{cat.slug}
                        </span>
                      </td>

                      {/* 3. Discussions Count */}
                      <td className="py-4 px-6 font-extrabold text-zinc-900 whitespace-nowrap">
                        {cat.discussionsCount} discussions
                      </td>

                      {/* 4. Status */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        {isGeneralParenting ? (
                          <span
                            className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60 inline-flex items-center gap-1.5 cursor-not-allowed opacity-90"
                            title="Default system category - permanently Active"
                          >
                            ● Active <Lock className="w-3 h-3 text-emerald-600" />
                          </span>
                        ) : (
                          <button
                            onClick={(e) => handleToggleStatus(cat, e)}
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition-all cursor-pointer ${
                              cat.status === "Active"
                                ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60 hover:bg-emerald-100"
                                : "bg-zinc-100 text-zinc-500 border border-zinc-200/60 hover:bg-zinc-200"
                            }`}
                            title={`Click to make ${cat.status === "Active" ? "Inactive" : "Active"}`}
                          >
                            ● {cat.status}
                          </button>
                        )}
                      </td>

                      {/* 5. Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        {isGeneralParenting ? (
                          <span className="text-zinc-400 font-extrabold text-sm select-none px-4">—</span>
                        ) : (
                          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => handleOpenEditModal(cat, e)}
                              className="px-3 py-1.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                            >
                              Edit
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingCategory(cat);
                              }}
                              disabled={cat.discussionsCount > 0}
                              className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                                cat.discussionsCount > 0
                                  ? "border-zinc-100 text-zinc-300 bg-zinc-50 cursor-not-allowed"
                                  : "border-rose-200 text-[#C8225A] hover:bg-rose-50 cursor-pointer shadow-2xs"
                              }`}
                              title={
                                cat.discussionsCount > 0
                                  ? "Cannot delete category with active discussions. Reassign discussions first."
                                  : "Delete Category"
                              }
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* ── 4. ADD / EDIT CATEGORY MODAL ── */}
      {isAddModalOpen && (
        <div
          onClick={() => !isSubmitting && setIsAddModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-5 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-base font-extrabold text-zinc-900">
                {editingCategory ? "Edit Category" : "Add New Category"}
              </h3>
              <button
                disabled={isSubmitting}
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-[#C8225A] text-xs font-bold rounded-2xl flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Category Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 block">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    setFormError("");
                  }}
                  placeholder="e.g. Toddler Bedtime Routines"
                  className="w-full px-4 py-2.5 rounded-2xl border border-zinc-200 text-xs font-semibold focus:outline-none focus:border-[#C8225A] focus:ring-1 focus:ring-[#C8225A] bg-zinc-50/50"
                  required
                />
                {formName && (
                  <p className="text-[11px] font-mono text-zinc-400">
                    Generated Slug: <span className="text-zinc-600 font-bold">#{generateSlug(formName)}</span>
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 block">
                  Description <span className="text-zinc-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Briefly describe what parents can discuss under this category..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-2xl border border-zinc-200 text-xs font-semibold focus:outline-none focus:border-[#C8225A] focus:ring-1 focus:ring-[#C8225A] bg-zinc-50/50"
                />
              </div>

              {/* Status Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                <div>
                  <span className="text-xs font-bold text-zinc-900 block">Status</span>
                  <span className="text-[11px] text-zinc-400 font-medium">
                    Active categories appear in the parent mobile app.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormStatus(formStatus === "Active" ? "Inactive" : "Active")}
                  className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                    formStatus === "Active"
                      ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200"
                      : "bg-zinc-100 text-zinc-500 border border-zinc-200"
                  }`}
                >
                  ● {formStatus}
                </button>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer flex items-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCategory ? "Save Changes" : "Create Category"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 5. CONFIRMATION MODAL: DELETE CATEGORY ── */}
      {deletingCategory && (
        <div
          onClick={() => setDeletingCategory(null)}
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
                <h3 className="text-base font-extrabold text-zinc-900">Delete Category?</h3>
              </div>
              <button
                onClick={() => setDeletingCategory(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              Are you sure you want to delete category{" "}
              <span className="font-extrabold text-zinc-900">"{deletingCategory.name}"</span>?
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setDeletingCategory(null)}
                className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteCategory}
                className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
