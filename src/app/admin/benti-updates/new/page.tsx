"use client";

import React, { useState, useEffect, Suspense, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Send,
  Upload,
  FileImage,
  Star,
  Clock,
  AlertCircle,
  X,
  RotateCcw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import RichTextEditor from "@/components/RichTextEditor";
import MediaSelectModal, { MediaFile } from "@/components/MediaSelectModal";
import NavigationGuard from "@/components/NavigationGuard";
import {
  getAdminBlog,
  createAdminBlog,
  updateAdminBlog,
  getAdminBlogCategories,
  resolveAssetUrl,
  AdminBlogCategory,
  CreateAdminBlogPayload,
  UpdateAdminBlogPayload,
  type ApiError,
} from "@/lib/api";
import { generateSlug } from "@/lib/benti-updates-data";

export default function NewBentiUpdatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-full p-8 flex items-center justify-center">
          <div className="flex items-center gap-3 text-zinc-500 font-bold text-sm">
            <RotateCcw className="w-5 h-5 animate-spin text-[#B31046]" />
            <span>Loading editor...</span>
          </div>
        </div>
      }
    >
      <BentiUpdateEditor />
    </Suspense>
  );
}

function BentiUpdateEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  // Form State
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [featuredImage, setFeaturedImage] = useState<MediaFile | null>(null);
  const [statusOpt, setStatusOpt] = useState<"immediately" | "scheduled" | "draft">("immediately");
  const [scheduledDate, setScheduledDate] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [tags, setTags] = useState("Parenting, Faith");

  // UI & Loading States
  const [categories, setCategories] = useState<AdminBlogCategory[]>([]);
  const [isLoadingDetails, setIsLoadingDetails] = useState(!!editId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Media Modal state
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [mediaModalMode, setMediaModalMode] = useState<"featured" | "editor">("featured");
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const editorImageInsert = useRef<((url: string) => void) | null>(null);

  // Dirty state tracking for navigation guard
  const [initialValues, setInitialValues] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    categoryId: "",
    featuredImageUrl: "",
    statusOpt: "immediately",
    isFeatured: false,
    tags: "",
  });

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

  // Fetch Categories
  useEffect(() => {
    let isMounted = true;
    getAdminBlogCategories()
      .then((res) => {
        if (!isMounted) return;
        if (res?.data && Array.isArray(res.data)) {
          setCategories(res.data);
          if (res.data.length > 0 && !editId) {
            setCategoryId(res.data[0].id);
            setInitialValues((prev) => ({ ...prev, categoryId: res.data[0].id }));
          }
        }
      })
      .catch((err) => {
        console.warn("Failed to load categories in article editor", err);
      });

    return () => {
      isMounted = false;
    };
  }, [editId]);

  // Populate form if editing existing article
  useEffect(() => {
    if (!editId) return;

    let isMounted = true;

    getAdminBlog(editId)
      .then((res) => {
        if (!isMounted) return;
        const b = res?.data;
        if (b) {
          setTitle(b.title || "");
          setSlug(b.slug || "");
          setExcerpt(b.excerpt ? b.excerpt.replace(/<[^>]*>/g, "").trim() : "");
          setContent(b.content || "");
          setCategoryId(b.category?.id || "");
          setIsFeatured(!!b.isFeatured);
          setTags(Array.isArray(b.tags) ? b.tags.join(", ") : "");

          if (b.coverImage) {
            const parts = b.coverImage.split("/");
            const filename = parts[parts.length - 1] || "featured-image.jpg";
            setFeaturedImage({
              id: "existing-cover",
              name: filename,
              url: b.coverImage,
            });
          }

          if (b.status === "SCHEDULED") {
            setStatusOpt("scheduled");
            if (b.publishedAt) {
              setScheduledDate(new Date(b.publishedAt).toISOString().slice(0, 16));
            }
          } else if (b.status === "DRAFT") {
            setStatusOpt("draft");
          } else {
            setStatusOpt("immediately");
          }

          setInitialValues({
            title: b.title || "",
            slug: b.slug || "",
            excerpt: b.excerpt || "",
            content: b.content || "",
            categoryId: b.category?.id || "",
            featuredImageUrl: b.coverImage || "",
            statusOpt: b.status === "SCHEDULED" ? "scheduled" : b.status === "DRAFT" ? "draft" : "immediately",
            isFeatured: !!b.isFeatured,
            tags: Array.isArray(b.tags) ? b.tags.join(", ") : "",
          });
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        const apiErr = err as ApiError;
        addToast("error", apiErr?.message || "Failed to load article details.");
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingDetails(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [editId, addToast]);

  // Auto-generate slug when title changes (if user hasn't manually customized slug)
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editId && (!slug || slug === generateSlug(title))) {
      setSlug(generateSlug(val));
    }
  };

  // Estimated read time calculation
  const totalWords = `${title} ${excerpt} ${content}`.trim().split(/\s+/).filter(Boolean).length;
  const readTimeMinutes = Math.max(1, Math.ceil(totalWords / 180));

  // Dirty checking
  const isDirty =
    title !== initialValues.title ||
    slug !== initialValues.slug ||
    excerpt !== initialValues.excerpt ||
    content !== initialValues.content ||
    categoryId !== initialValues.categoryId ||
    statusOpt !== initialValues.statusOpt ||
    isFeatured !== initialValues.isFeatured ||
    (featuredImage?.url || "") !== initialValues.featuredImageUrl;

  // Media Library Selection Handlers
  const openFeaturedImageModal = () => {
    setMediaModalMode("featured");
    setSelectedMediaId(featuredImage?.id || null);
    setIsMediaModalOpen(true);
  };

  const handleEditorImageRequest = (insert: (url: string) => void) => {
    editorImageInsert.current = insert;
    setMediaModalMode("editor");
    setSelectedMediaId(null);
    setIsMediaModalOpen(true);
  };

  const handleMediaConfirm = (media: MediaFile) => {
    if (mediaModalMode === "featured") {
      setFeaturedImage(media);
      setSelectedMediaId(media.id);
    } else if (mediaModalMode === "editor" && editorImageInsert.current && media.url) {
      editorImageInsert.current(resolveAssetUrl(media.url));
      editorImageInsert.current = null;
    }
    setIsMediaModalOpen(false);
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent, forceDraft = false) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Please enter an article title.");
      addToast("error", "Article title is required.");
      return;
    }
    if (!content.trim()) {
      setFormError("Article content cannot be empty.");
      addToast("error", "Please write article content.");
      return;
    }

    const effectiveStatusOpt = forceDraft ? "draft" : statusOpt;
    let backendStatus: "DRAFT" | "PUBLISHED" | "SCHEDULED" = "PUBLISHED";
    if (effectiveStatusOpt === "draft") {
      backendStatus = "DRAFT";
    } else if (effectiveStatusOpt === "scheduled") {
      backendStatus = "SCHEDULED";
    }

    const tagList = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const cleanExcerpt = excerpt.trim()
      ? excerpt.replace(/<[^>]*>/g, "").trim()
      : content
          .replace(/<[^>]*>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 160);

    const payload: CreateAdminBlogPayload | UpdateAdminBlogPayload = {
      title: title.trim(),
      slug: slug.trim() || generateSlug(title),
      excerpt: cleanExcerpt,
      content: content.trim(),
      coverImage: featuredImage?.url || null,
      categoryId: categoryId || null,
      status: backendStatus,
      isFeatured,
      tags: tagList,
      readTimeMinutes,
      publishedAt:
        backendStatus === "SCHEDULED" && scheduledDate
          ? new Date(scheduledDate).toISOString()
          : backendStatus === "PUBLISHED"
          ? new Date().toISOString()
          : undefined,
    };

    setIsSubmitting(true);
    setFormError("");

    try {
      if (editId) {
        await updateAdminBlog(editId, payload);
        addToast("success", "Article updated successfully!");
      } else {
        await createAdminBlog(payload as CreateAdminBlogPayload);
        addToast("success", "Article published successfully!");
      }

      // Allow toast to show briefly before redirecting
      setTimeout(() => {
        router.push("/admin/benti-updates");
      }, 700);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      const message = apiErr?.message || "Failed to save article. Please try again.";
      setFormError(message);
      addToast("error", message);
      setIsSubmitting(false);
    }
  };

  const handleSaveAsDraft = async (): Promise<boolean> => {
    try {
      const tagList = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const cleanExcerpt = excerpt.trim()
        ? excerpt.replace(/<[^>]*>/g, "").trim()
        : content
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 160);

      const payload: CreateAdminBlogPayload | UpdateAdminBlogPayload = {
        title: (title || "Untitled Article").trim(),
        slug: slug.trim() || generateSlug(title || "untitled-article"),
        excerpt: cleanExcerpt,
        content: content.trim() || "<p>Draft article content</p>",
        coverImage: featuredImage?.url || null,
        categoryId: categoryId || null,
        status: "DRAFT",
        isFeatured,
        tags: tagList,
        readTimeMinutes,
      };

      if (editId) {
        await updateAdminBlog(editId, payload);
      } else {
        await createAdminBlog(payload as CreateAdminBlogPayload);
      }
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="min-h-full p-6 sm:p-8 lg:p-10 space-y-6 font-sans relative max-w-7xl mx-auto">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <NavigationGuard
        isDirty={isDirty && !isSubmitting}
        onSaveAsDraft={handleSaveAsDraft}
        onDiscard={() => {}}
      />

      {/* ── Top Header Navigation ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-200">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-zinc-500 font-semibold mb-2">
            <Link href="/admin/parents" className="hover:text-zinc-800 transition-colors">
              Parent Space
            </Link>
            <span className="text-zinc-400">/</span>
            <Link href="/admin/benti-updates" className="hover:text-zinc-800 transition-colors">
              Benti Updates
            </Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-900 font-bold">
              {editId ? "Edit Article" : "New Article"}
            </span>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/benti-updates"
              className="p-2 -ml-2 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
              title="Back to Benti Updates"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
              {editId ? "Edit Article" : "Create New Article"}
            </h1>
            <span className="text-xs font-bold text-zinc-500 bg-zinc-100 px-3 py-1 rounded-full border border-zinc-200">
              {readTimeMinutes} min read
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <Link
            href="/admin/benti-updates"
            className="px-5 py-2.5 rounded-full border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 text-xs font-bold transition-all cursor-pointer"
          >
            Cancel
          </Link>

          <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            disabled={isSubmitting || isLoadingDetails}
            className="px-5 py-2.5 rounded-full border border-[#B31046]/30 bg-white hover:bg-[#FFF0F2] text-[#B31046] text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={(e) => handleSubmit(e, false)}
            disabled={isSubmitting || isLoadingDetails}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white text-xs font-extrabold shadow-md shadow-[#B31046]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <RotateCcw className="w-4 h-4 animate-spin" />
            ) : statusOpt === "scheduled" ? (
              <Clock className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {isSubmitting
                ? "Saving..."
                : editId
                ? "Save Changes"
                : statusOpt === "scheduled"
                ? "Schedule Article"
                : "Publish Article"}
            </span>
          </button>
        </div>
      </div>

      {formError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* ── Main Two-Column Layout ── */}
      {isLoadingDetails ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
              <div className="h-6 w-32 bg-zinc-200 rounded-md" />
              <div className="h-12 w-full bg-zinc-200 rounded-2xl" />
              <div className="h-4 w-40 bg-zinc-100 rounded-md" />
            </div>
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
              <div className="h-6 w-28 bg-zinc-200 rounded-md" />
              <div className="h-72 w-full bg-zinc-100 rounded-2xl" />
            </div>
          </div>
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
              <div className="h-5 w-24 bg-zinc-200 rounded-md" />
              <div className="h-40 w-full bg-zinc-200 rounded-2xl" />
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => handleSubmit(e, false)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Left Column: Article Metadata & Editor (2 Cols) ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title & Slug Card */}
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-2">
                  Article Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 5 Bedtime Routines That Encourage Peaceful Sleep and Faith"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 text-sm font-bold text-zinc-900 placeholder-zinc-400 focus:bg-white focus:outline-hidden focus:border-[#B31046] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                  URL Slug
                </label>
                <div className="flex items-center rounded-2xl bg-zinc-50 border border-zinc-200 overflow-hidden focus-within:border-[#B31046] focus-within:bg-white transition-all">
                  <span className="px-3.5 py-2.5 text-xs font-mono text-zinc-400 bg-zinc-100 border-r border-zinc-200 select-none">
                    /benti-updates/
                  </span>
                  <input
                    type="text"
                    placeholder="article-slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 text-xs font-mono text-zinc-800 bg-transparent focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                  Short Excerpt / Summary
                </label>
                <textarea
                  rows={2}
                  placeholder="A concise summary of the article displayed on cards and search results..."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs font-medium text-zinc-800 placeholder-zinc-400 focus:bg-white focus:outline-hidden focus:border-[#B31046] transition-all resize-none"
                />
              </div>
            </div>

            {/* Rich Content Editor Card */}
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider block">
                  Article Body & Content *
                </label>
                <span className="text-[11px] font-semibold text-zinc-400">
                  {totalWords} words
                </span>
              </div>

              <RichTextEditor
                value={content}
                onChange={setContent}
                onImageRequest={handleEditorImageRequest}
                placeholder="Write inspiring insights, devotions, or parenting guidance here..."
              />
            </div>
          </div>

          {/* ── Right Column: Settings & Featured Image (1 Col) ── */}
          <div className="space-y-6">
            {/* Publish Settings Card */}
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-900 border-b border-zinc-100 pb-3">
                Publish Status
              </h3>

              <div className="space-y-2">
                <label
                  onClick={() => setStatusOpt("immediately")}
                  className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                    statusOpt === "immediately"
                      ? "bg-[#FFF0F2]/40 border-[#B31046]/30 text-[#B31046]"
                      : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  <input
                    type="radio"
                    name="statusOpt"
                    checked={statusOpt === "immediately"}
                    onChange={() => setStatusOpt("immediately")}
                    className="mt-0.5 accent-[#B31046]"
                  />
                  <div>
                    <span className="text-xs font-extrabold block">Publish Immediately</span>
                    <span className="text-[11px] text-zinc-500 font-medium">Visible to all parents right away</span>
                  </div>
                </label>

                <label
                  onClick={() => setStatusOpt("scheduled")}
                  className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                    statusOpt === "scheduled"
                      ? "bg-[#FFF0F2]/40 border-[#B31046]/30 text-[#B31046]"
                      : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  <input
                    type="radio"
                    name="statusOpt"
                    checked={statusOpt === "scheduled"}
                    onChange={() => setStatusOpt("scheduled")}
                    className="mt-0.5 accent-[#B31046]"
                  />
                  <div>
                    <span className="text-xs font-extrabold block">Schedule for Later</span>
                    <span className="text-[11px] text-zinc-500 font-medium">Release automatically at a future date</span>
                  </div>
                </label>

                {statusOpt === "scheduled" && (
                  <div className="pl-6 pt-1 animate-in fade-in">
                    <input
                      type="datetime-local"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-800 bg-white"
                    />
                  </div>
                )}

                <label
                  onClick={() => setStatusOpt("draft")}
                  className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                    statusOpt === "draft"
                      ? "bg-[#FFF0F2]/40 border-[#B31046]/30 text-[#B31046]"
                      : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  <input
                    type="radio"
                    name="statusOpt"
                    checked={statusOpt === "draft"}
                    onChange={() => setStatusOpt("draft")}
                    className="mt-0.5 accent-[#B31046]"
                  />
                  <div>
                    <span className="text-xs font-extrabold block">Save as Draft</span>
                    <span className="text-[11px] text-zinc-500 font-medium">Keep hidden while drafting content</span>
                  </div>
                </label>
              </div>

              {/* Featured toggle */}
              <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className={`w-4 h-4 ${isFeatured ? "text-amber-500 fill-amber-500" : "text-zinc-400"}`} />
                  <span className="text-xs font-bold text-zinc-800">Highlight as Featured</span>
                </div>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded-md accent-[#B31046] cursor-pointer"
                />
              </div>
            </div>

            {/* Category Card */}
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-zinc-900 block">
                  Category *
                </label>
                <Link
                  href="/admin/benti-updates/categories"
                  className="text-[11px] font-bold text-[#B31046] hover:underline"
                >
                  + Add Category
                </Link>
              </div>

              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs font-bold text-zinc-800 focus:bg-white focus:outline-hidden focus:border-[#B31046] transition-all cursor-pointer"
              >
                {categories.length === 0 ? (
                  <option value="">No categories created yet</option>
                ) : (
                  categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Featured Image Card (Media Library Only) */}
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-zinc-900 block">
                  Featured Image *
                </label>
                <span className="text-[10px] font-bold text-zinc-400">Media Library</span>
              </div>

              {featuredImage ? (
                <div className="relative rounded-2xl aspect-[16/9] bg-zinc-100 border border-zinc-200 overflow-hidden flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveAssetUrl(featuredImage.url || "")}
                    alt={featuredImage.name || "Featured Image"}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-xs px-3.5 py-2.5 flex items-center justify-between text-white z-10">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FileImage className="w-3.5 h-3.5 shrink-0 text-white/80" />
                      <span className="text-[11px] font-bold truncate max-w-[140px]">
                        {featuredImage.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={openFeaturedImageModal}
                        className="px-2.5 py-1 bg-white hover:bg-zinc-100 text-zinc-800 text-[10px] font-extrabold rounded-lg transition-colors cursor-pointer"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeaturedImage(null)}
                        className="p-1 bg-[#B31046] hover:bg-[#960d3a] text-white rounded-lg transition-colors cursor-pointer"
                        title="Remove image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onClick={openFeaturedImageModal}
                  className="border-2 border-dashed border-[#B31046]/20 hover:border-[#B31046]/40 bg-[#FFF0F2]/10 hover:bg-[#FFF0F2]/25 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all space-y-2"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF0F2] text-[#B31046] flex items-center justify-center shadow-inner">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-[#B31046] block">
                      Choose from Media Gallery
                    </span>
                    <span className="text-[11px] text-zinc-400 font-semibold block mt-0.5">
                      Select or upload PNG, JPG, or WEBP
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Tags Card */}
            <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-3">
              <label className="text-xs font-black uppercase tracking-wider text-zinc-900 block">
                Article Tags
              </label>
              <input
                type="text"
                placeholder="Parenting, Faith, Bedtime, Sleep"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full px-3.5 py-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 placeholder-zinc-400 focus:bg-white focus:outline-hidden focus:border-[#B31046] transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["Parenting", "Faith", "Devotions", "Toddlers", "Sleep", "Activities"].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      if (!tags.includes(suggestion)) {
                        setTags((prev) => (prev ? `${prev}, ${suggestion}` : suggestion));
                      }
                    }}
                    className="px-2 py-0.5 rounded-full bg-zinc-100 hover:bg-[#FFF0F2] hover:text-[#B31046] text-[10px] font-bold text-zinc-600 transition-colors cursor-pointer"
                  >
                    + {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ── Reusable Media Library Modal (Same as Bible Stories & Prayers) ── */}
      <MediaSelectModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        onConfirm={handleMediaConfirm}
        selectedId={selectedMediaId}
        title={mediaModalMode === "editor" ? "Insert Image into Article" : "Select Featured Image"}
        type="image"
      />
    </div>
  );
}
