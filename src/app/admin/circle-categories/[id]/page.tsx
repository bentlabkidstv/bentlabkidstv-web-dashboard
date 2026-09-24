"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  Tag,
  Edit2,
  Lock,
  ArrowLeft,
  MessageCircle,
  Clock,
  User,
  X,
  Check,
  ChevronDown,
  Layers,
  Sparkles,
  ArrowRightLeft,
  FolderSync,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  CircleCategory,
  CircleThread,
  INITIAL_CATEGORIES,
  INITIAL_THREADS,
} from "@/lib/circle-data";

export default function CategoryDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "general-parenting";

  // Shared State
  const [categories, setCategories] = useState<CircleCategory[]>(INITIAL_CATEGORIES);
  const [threads, setThreads] = useState<CircleThread[]>(INITIAL_THREADS);

  // Category Info
  const currentCategory = useMemo(() => {
    return (
      categories.find((c) => c.id === rawId || c.slug === rawId) || {
        id: rawId,
        name: rawId === "general-parenting" ? "General Parenting" : "Category Details",
        slug: rawId,
        description: "Discussions assigned under this community category.",
        discussionsCount: 0,
        status: "Active" as const,
        isProtected: rawId === "general-parenting",
      }
    );
  }, [categories, rawId]);

  // Threads assigned to this specific category
  const categoryThreads = useMemo(() => {
    return threads.filter(
      (t) => t.categoryId === currentCategory.id || t.categoryId === currentCategory.slug
    );
  }, [threads, currentCategory]);

  // Reassign Modal State
  const [reassigningThread, setReassigningThread] = useState<CircleThread | null>(null);
  const [destinationCategoryId, setDestinationCategoryId] = useState<string>("");
  const [isEditCategoryModalOpen, setIsEditCategoryModalOpen] = useState<boolean>(false);

  // Edit Form State
  const [editName, setEditName] = useState<string>("");
  const [editDescription, setEditDescription] = useState<string>("");
  const [editStatus, setEditStatus] = useState<"Active" | "Inactive">("Active");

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

  // Available Active Categories for Reassignment (excluding current)
  const activeDestinationCategories = useMemo(() => {
    return categories.filter(
      (c) => c.status === "Active" && c.id !== currentCategory.id && c.slug !== currentCategory.slug
    );
  }, [categories, currentCategory]);

  // Open Reassign Modal
  const handleOpenReassignModal = (thread: CircleThread) => {
    setReassigningThread(thread);
    const firstDest = activeDestinationCategories[0]?.id || "general-parenting";
    setDestinationCategoryId(firstDest);
  };

  // Submit Reassign Thread
  const handleConfirmReassign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassigningThread || !destinationCategoryId) return;

    const targetCat = categories.find(
      (c) => c.id === destinationCategoryId || c.slug === destinationCategoryId
    );

    if (!targetCat) return;

    const targetCatName = targetCat.name;

    // Update threads
    setThreads((prev) =>
      prev.map((t) =>
        t.id === reassigningThread.id ? { ...t, categoryId: targetCat.id } : t
      )
    );

    // Update category discussion counts
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id === currentCategory.id || c.slug === currentCategory.slug) {
          return { ...c, discussionsCount: Math.max(0, c.discussionsCount - 1) };
        }
        if (c.id === targetCat.id || c.slug === targetCat.slug) {
          return { ...c, discussionsCount: c.discussionsCount + 1 };
        }
        return c;
      })
    );

    addToast("success", `Discussion moved to ${targetCatName}`);
    setReassigningThread(null);
  };

  // Open Edit Category Modal
  const handleOpenEditCategory = () => {
    if (currentCategory.isProtected || currentCategory.slug === "general-parenting") return;
    setEditName(currentCategory.name);
    setEditDescription(currentCategory.description || "");
    setEditStatus(currentCategory.status);
    setIsEditCategoryModalOpen(true);
  };

  // Save Category Edit
  const handleSaveCategoryEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = editName.trim();
    if (!cleanName) return;

    setCategories((prev) =>
      prev.map((c) =>
        c.id === currentCategory.id || c.slug === currentCategory.slug
          ? {
              ...c,
              name: cleanName,
              description: editDescription.trim(),
              status: editStatus,
            }
          : c
      )
    );

    addToast("success", `Category "${cleanName}" updated successfully.`);
    setIsEditCategoryModalOpen(false);
  };

  const isGeneralParenting =
    currentCategory.slug === "general-parenting" || currentCategory.isProtected;

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. BREADCRUMBS & HEADER ── */}
      <div className="space-y-4">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 flex-wrap">
          <Link
            href="/admin/circle-categories"
            className="hover:text-[#C8225A] transition-colors cursor-pointer flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Circle Categories</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
          <span className="text-zinc-900 font-extrabold truncate max-w-xs md:max-w-md">
            {currentCategory.name}
          </span>
        </div>

        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3.5 py-1 rounded-full text-xs font-extrabold bg-purple-50 text-purple-700 border border-purple-200/60 inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-purple-600" />
                <span>#{currentCategory.slug}</span>
              </span>

              {isGeneralParenting ? (
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60 inline-flex items-center gap-1.5">
                  ● Active <Lock className="w-3 h-3 text-emerald-600" />
                </span>
              ) : (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                    currentCategory.status === "Active"
                      ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60"
                      : "bg-zinc-100 text-zinc-500 border border-zinc-200"
                  }`}
                >
                  ● {currentCategory.status}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
              {currentCategory.name}
            </h1>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-3 self-end md:self-auto shrink-0">
            {isGeneralParenting ? (
              <span className="px-3.5 py-2 rounded-full text-xs font-extrabold bg-blue-50 text-[#2B7ED4] border border-blue-200/60 inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Default System Category (Permanent)</span>
              </span>
            ) : (
              <button
                onClick={handleOpenEditCategory}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-extrabold transition-all cursor-pointer shadow-xs"
              >
                <Edit2 className="w-4 h-4 text-zinc-500" />
                <span>Edit Category</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 2. CATEGORY SUMMARY CARD ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
            Category Scope & Purpose
          </span>
          <p className="text-sm text-zinc-700 font-medium leading-relaxed">
            {currentCategory.description || "Community discussions organized under this official topic."}
          </p>
        </div>

        <div className="flex items-center gap-4 bg-[#F7F6FB] px-5 py-3.5 rounded-2xl border border-zinc-100 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-black text-zinc-900 block leading-tight">
              {currentCategory.discussionsCount || categoryThreads.length}
            </span>
            <span className="text-xs font-bold text-zinc-400">Total Active Threads</span>
          </div>
        </div>
      </section>

      {/* ── 3. ASSIGNED DISCUSSIONS TABLE ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">Threads in this Category</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200/60">
              {categoryThreads.length} assigned
            </span>
          </div>
        </div>

        {categoryThreads.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
              <MessageCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-extrabold text-zinc-800">
              No discussions assigned to this category yet.
            </h3>
            <p className="text-xs text-zinc-400 font-medium max-w-sm mx-auto">
              Threads created by parents or reassigned by admins will appear in this list.
            </p>
          </div>
        ) : (
          /* Table */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest">
                  <th className="py-3.5 px-6">Discussion Title</th>
                  <th className="py-3.5 px-6">Author / Parent</th>
                  <th className="py-3.5 px-6">Replies</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Last Activity</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 text-xs font-semibold text-zinc-700">
                {categoryThreads.map((thread) => (
                  <tr
                    key={thread.id}
                    className="hover:bg-zinc-50/80 transition-all group"
                  >
                    {/* 1. Discussion Title */}
                    <td className="py-4 px-6 max-w-md">
                      <Link
                        href={`/admin/benti-circle/discussions/${thread.id}`}
                        className="text-sm font-extrabold text-zinc-900 hover:text-[#C8225A] transition-colors line-clamp-1 block cursor-pointer"
                      >
                        {thread.title}
                      </Link>
                    </td>

                    {/* 2. Author / Parent */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <Link
                        href={`/admin/parents/${thread.authorId}`}
                        className="inline-flex items-center gap-2 hover:text-[#C8225A] transition-colors cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-full bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center text-[10px] font-black">
                          {thread.authorInitials || thread.authorName.charAt(0)}
                        </div>
                        <span className="font-bold text-zinc-800 hover:underline">
                          {thread.authorName}
                        </span>
                      </Link>
                    </td>

                    {/* 3. Replies */}
                    <td className="py-4 px-6 font-extrabold text-zinc-900 whitespace-nowrap">
                      {thread.repliesCount} replies
                    </td>

                    {/* 4. Status */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                          thread.status === "Active"
                            ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60"
                            : "bg-rose-50 text-[#C8225A] border border-rose-200/60"
                        }`}
                      >
                        ● {thread.status}
                      </span>
                    </td>

                    {/* 5. Last Activity */}
                    <td className="py-4 px-6 text-zinc-500 font-medium whitespace-nowrap">
                      {thread.lastActivity}
                    </td>

                    {/* 6. Actions */}
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleOpenReassignModal(thread)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-extrabold transition-all cursor-pointer shadow-2xs"
                      >
                        <FolderSync className="w-3.5 h-3.5" />
                        <span>Reassign Category</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── 4. THREAD RE-ASSIGNMENT MODAL (PART 4) ── */}
      {reassigningThread && (
        <div
          onClick={() => setReassigningThread(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-5 animate-in zoom-in-95 duration-150 cursor-default"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center shadow-xs">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <h3 className="text-base font-extrabold text-zinc-900">
                  Reassign Discussion Category
                </h3>
              </div>
              <button
                onClick={() => setReassigningThread(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleConfirmReassign} className="space-y-4">
              {/* Discussion Title Preview */}
              <div className="space-y-1 bg-[#F7F6FB] p-3.5 rounded-2xl border border-zinc-100">
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
                  Target Discussion
                </span>
                <p className="text-xs font-bold text-zinc-900 leading-snug line-clamp-2">
                  "{reassigningThread.title}"
                </p>
              </div>

              {/* Current Category */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700 block">Current Category</label>
                <div className="px-3.5 py-2 rounded-2xl bg-zinc-100 text-zinc-600 text-xs font-extrabold border border-zinc-200/80 inline-block">
                  {currentCategory.name}
                </div>
              </div>

              {/* New Destination Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 block">
                  New Destination Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={destinationCategoryId}
                  onChange={(e) => setDestinationCategoryId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-zinc-200 text-xs font-bold focus:outline-none focus:border-[#C8225A] focus:ring-1 focus:ring-[#C8225A] bg-zinc-50/50 text-zinc-800 cursor-pointer"
                  required
                >
                  {activeDestinationCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.slug})
                    </option>
                  ))}
                </select>
              </div>

              {/* Helper Note */}
              <p className="text-[11px] font-medium text-zinc-400 leading-relaxed bg-purple-50/60 p-3 rounded-xl border border-purple-100 text-purple-800">
                This thread will immediately move to the selected category and update the community feed.
              </p>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setReassigningThread(null)}
                  className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
                >
                  Confirm Reassign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 5. EDIT CATEGORY MODAL ── */}
      {isEditCategoryModalOpen && (
        <div
          onClick={() => setIsEditCategoryModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-base font-extrabold text-zinc-900">Edit Category</h3>
              <button
                onClick={() => setIsEditCategoryModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategoryEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 block">Category Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-zinc-200 text-xs font-semibold focus:outline-none focus:border-[#C8225A] bg-zinc-50/50"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 block">Description</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-2xl border border-zinc-200 text-xs font-semibold focus:outline-none focus:border-[#C8225A] bg-zinc-50/50"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsEditCategoryModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
