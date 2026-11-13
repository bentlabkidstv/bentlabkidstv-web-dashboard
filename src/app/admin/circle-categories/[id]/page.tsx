"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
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
  RotateCcw,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  CircleCategory,
  CircleThread,
} from "@/lib/circle-data";
import {
  getAdminForumCategories,
  getAdminForumPosts,
  updateAdminForumCategory,
  AdminForumCategory,
  AdminForumPost,
} from "@/lib/api";

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "Recently";
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (isNaN(diffSec) || diffSec < 0) return "Recently";
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 172800) return "Yesterday";
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
}

function mapApiCategory(c: AdminForumCategory): CircleCategory {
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

function mapApiPostToThread(p: AdminForumPost): CircleThread {
  const authorName =
    p.author?.displayName ||
    p.author?.user?.name ||
    p.author?.user?.email?.split("@")[0] ||
    "Parent";
  const initials = authorName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

  return {
    id: p.id,
    title: p.title || "Untitled Discussion",
    authorId: p.authorId || p.author?.id || "",
    authorName,
    authorEmail: p.author?.user?.email || "",
    authorInitials: initials,
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    repliesCount: p.replyCount ?? 0,
    status: p.isLocked ? "Closed" : "Active",
    lastActivity: formatRelativeTime(p.updatedAt || p.createdAt),
    createdAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : undefined,
    openingContent: p.content,
    categoryId: p.categoryId,
  };
}

export default function CategoryDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "general-parenting";

  // Shared State
  const [categories, setCategories] = useState<CircleCategory[]>([]);
  const [threads, setThreads] = useState<CircleThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Reassign Modal State
  const [reassigningThread, setReassigningThread] = useState<CircleThread | null>(null);
  const [destinationCategoryId, setDestinationCategoryId] = useState<string>("");
  const [isEditCategoryModalOpen, setIsEditCategoryModalOpen] = useState<boolean>(false);
  const [isSavingCategory, setIsSavingCategory] = useState<boolean>(false);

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

  // Load category and discussions from backend
  const loadData = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      // 1. Fetch categories
      const catRes = await getAdminForumCategories();
      const mappedCats = (catRes?.data || []).map(mapApiCategory);
      setCategories(mappedCats);

      // Find matching category ID or slug
      const matched = mappedCats.find((c) => c.id === rawId || c.slug === rawId);
      const catQueryId = matched ? matched.id : rawId;

      // 2. Fetch posts in this category
      const postsRes = await getAdminForumPosts({
        categoryId: catQueryId !== "general-parenting" ? catQueryId : undefined,
      });

      if (postsRes && Array.isArray(postsRes.data)) {
        const mappedPosts = postsRes.data
          .filter((p) => {
            if (!matched) return true;
            return p.categoryId === matched.id || p.category?.slug === matched.slug;
          })
          .map(mapApiPostToThread);
        setThreads(mappedPosts);
      }
    } catch (err: any) {
      console.error("[CategoryDetails] load error:", err);
      setFetchError(err?.message || "Failed to load category details from server.");
      setCategories([]);
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, [rawId, categories.length]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Category Info
  const currentCategory = useMemo(() => {
    return (
      categories.find((c) => c.id === rawId || c.slug === rawId) || {
        id: rawId,
        name: rawId === "general-parenting" ? "General Parenting" : "Category Details",
        slug: rawId,
        description: "Discussions assigned under this community category.",
        discussionsCount: threads.length,
        status: "Active" as const,
        isProtected: rawId === "general-parenting",
      }
    );
  }, [categories, rawId, threads.length]);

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

    // Update threads locally
    setThreads((prev) => prev.filter((t) => t.id !== reassigningThread.id));
    addToast("success", `Discussion reassigned to ${targetCat.name}`);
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
  const handleSaveCategoryEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = editName.trim();
    if (!cleanName) return;

    setIsSavingCategory(true);
    try {
      await updateAdminForumCategory(currentCategory.id, {
        name: cleanName,
        description: editDescription.trim(),
        status: editStatus === "Active" ? "ACTIVE" : "INACTIVE",
      });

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
    } catch (err: any) {
      console.error("[CategoryDetails] edit error:", err);
      addToast("error", err?.message || "Failed to update category on backend.");
    } finally {
      setIsSavingCategory(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. HEADER & BREADCRUMBS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs">
        <div className="space-y-1.5">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-400">
            <Link
              href="/admin/circle-categories"
              className="hover:text-zinc-600 transition-colors flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Circle Categories</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#C8225A] font-extrabold truncate max-w-[200px]">
              {currentCategory.name}
            </span>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
              {currentCategory.name}
            </h1>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                currentCategory.status === "Active"
                  ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60"
                  : "bg-zinc-100 text-zinc-500 border border-zinc-200/60"
              }`}
            >
              ● {currentCategory.status}
            </span>
            {currentCategory.isProtected && (
              <span className="text-[10px] font-extrabold bg-blue-50 text-[#2B7ED4] border border-blue-200/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-3 h-3" /> System Default
              </span>
            )}
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadData}
            title="Refresh"
            className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? "animate-spin text-[#C8225A]" : ""}`} />
          </button>
          {!currentCategory.isProtected && (
            <button
              onClick={handleOpenEditCategory}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Category</span>
            </button>
          )}
        </div>
      </div>

      {fetchError && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900 font-semibold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Notice: {fetchError}</span>
          </div>
          <button
            onClick={loadData}
            className="px-3 py-1 bg-amber-600 text-white rounded-full text-[11px] font-bold hover:bg-amber-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── 2. CATEGORY META OVERVIEW CARD ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">
            Category Description & Scope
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
              {loading ? "..." : threads.length}
            </span>
            <span className="text-xs font-bold text-zinc-400">Total Assigned Threads</span>
          </div>
        </div>
      </section>

      {/* ── 3. ASSIGNED DISCUSSIONS TABLE ── */}
      <section className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/40">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-zinc-900">Threads in this Category</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200/60">
              {loading ? "Loading..." : `${threads.length} assigned`}
            </span>
          </div>
        </div>

        {loading && threads.length === 0 ? (
          <div className="p-12 text-center text-xs font-bold text-zinc-400 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#C8225A]" />
            <span>Loading category discussions...</span>
          </div>
        ) : threads.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
              <MessageCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-extrabold text-zinc-800">
              No discussions assigned to this category yet.
            </h3>
            <p className="text-xs text-zinc-400 font-medium max-w-sm mx-auto">
              Threads created by parents in the mobile app will automatically appear in this list.
            </p>
          </div>
        ) : (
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
                {threads.map((thread) => (
                  <tr
                    key={thread.id}
                    className="hover:bg-zinc-50/80 transition-all group"
                  >
                    {/* 1. Discussion Title */}
                    <td className="py-4 px-6 max-w-md">
                      <Link
                        href={`/admin/benti-circle/${thread.id}`}
                        className="text-sm font-extrabold text-zinc-900 hover:text-[#C8225A] transition-colors line-clamp-1 block cursor-pointer"
                      >
                        {thread.title}
                      </Link>
                    </td>

                    {/* 2. Author / Parent */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      {thread.authorId ? (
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
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-zinc-100 text-zinc-600 flex items-center justify-center text-[10px] font-black">
                            {thread.authorInitials || thread.authorName.charAt(0)}
                          </div>
                          <span className="font-bold text-zinc-800">
                            {thread.authorName}
                          </span>
                        </div>
                      )}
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
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/benti-circle/${thread.id}`}
                          className="px-3 py-1.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                        >
                          Inspect
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── 4. MODAL: EDIT CATEGORY DETAILS ── */}
      {isEditCategoryModalOpen && (
        <div
          onClick={() => !isSavingCategory && setIsEditCategoryModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-base font-extrabold text-zinc-900">Edit Category</h3>
              <button
                disabled={isSavingCategory}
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

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                <span className="text-xs font-bold text-zinc-900">Category Status</span>
                <button
                  type="button"
                  onClick={() => setEditStatus(editStatus === "Active" ? "Inactive" : "Active")}
                  className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                    editStatus === "Active"
                      ? "bg-emerald-50 text-[#3DAA5C] border border-emerald-200"
                      : "bg-zinc-100 text-zinc-500 border border-zinc-200"
                  }`}
                >
                  ● {editStatus}
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  disabled={isSavingCategory}
                  onClick={() => setIsEditCategoryModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-700 text-xs font-bold hover:bg-zinc-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="px-5 py-2.5 rounded-full bg-[#C8225A] hover:bg-[#a61a48] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs flex items-center gap-2 cursor-pointer"
                >
                  {isSavingCategory && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
