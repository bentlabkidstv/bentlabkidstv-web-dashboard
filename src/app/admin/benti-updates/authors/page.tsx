"use client";

import React, { useState, useMemo, useRef, useCallback, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  User,
  Search,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  X,
  BookOpen,
  Mail,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  BlogAuthor,
  BlogPost,
} from "@/lib/benti-updates-data";
import {
  getAdmins,
  inviteAdmin,
  deleteAdmin,
  getAdminBlogs,
  type ApiError,
} from "@/lib/api";

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80",
];

export default function BlogAuthorsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-zinc-400">Loading Authors...</div>}>
      <BlogAuthorsContent />
    </Suspense>
  );
}

function BlogAuthorsContent() {
  const [authors, setAuthors] = useState<BlogAuthor[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<BlogAuthor | null>(null);
  const [deletingAuthor, setDeletingAuthor] = useState<BlogAuthor | null>(null);

  // Form state
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [authorRole, setAuthorRole] = useState("");
  const [authorAvatar, setAuthorAvatar] = useState("");
  const [authorBio, setAuthorBio] = useState("");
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

  // Fetch authors and articles on mount
  useEffect(() => {
    let isMounted = true;

    const loadAuthors = async () => {
      try {
        const [adminsRes, blogsRes] = await Promise.allSettled([
          getAdmins({ limit: 100 }),
          getAdminBlogs(),
        ]);
        if (!isMounted) return;

        const blogs = blogsRes.status === "fulfilled" && Array.isArray(blogsRes.value?.data) ? blogsRes.value.data : [];
        const admins = adminsRes.status === "fulfilled" && Array.isArray(adminsRes.value?.data) ? adminsRes.value.data : [];

        // Count posts per author
        const postCountMap: Record<string, number> = {};
        blogs.forEach((b) => {
          if (b.author?.id) {
            postCountMap[b.author.id] = (postCountMap[b.author.id] || 0) + 1;
          }
          if (b.author?.name) {
            postCountMap[b.author.name] = (postCountMap[b.author.name] || 0) + 1;
          }
        });

        const authorMap = new Map<string, BlogAuthor>();

        // 1. Map existing admin accounts
        admins.forEach((admin, idx) => {
          const roleLabel = admin.adminType
            ? admin.adminType.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())
            : "Author";
          authorMap.set(admin.id, {
            id: admin.id,
            name: admin.name || "Admin Author",
            email: admin.email || "",
            role: roleLabel,
            avatar: admin.image || PRESET_AVATARS[idx % PRESET_AVATARS.length],
            bio: `${roleLabel} at BentLab Kids`,
            postCount: postCountMap[admin.id] || (admin.name ? postCountMap[admin.name] || 0 : 0),
            createdAt: admin.createdAt ? admin.createdAt.split("T")[0] : "",
          });
        });

        // 2. Map distinct authors from blogs not yet in admins
        blogs.forEach((b, idx) => {
          if (b.author?.id && !authorMap.has(b.author.id)) {
            authorMap.set(b.author.id, {
              id: b.author.id,
              name: b.author.name || "Contributing Author",
              email: "",
              role: "Contributing Author",
              avatar: b.author.image || PRESET_AVATARS[(admins.length + idx) % PRESET_AVATARS.length],
              bio: "Contributing author to Benti Updates",
              postCount: postCountMap[b.author.id] || 0,
              createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
            });
          }
        });

        setAuthors(Array.from(authorMap.values()));
        setPosts(
          blogs.map((b) => ({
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
            status: "Published",
            publishedAt: b.publishedAt || "",
            readTime: "3 min read",
            tags: [],
            views: b.readCount || 0,
            createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
          }))
        );
      } catch {
        setAuthors([]);
        setPosts([]);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadAuthors();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleManualRefresh = async () => {
    setIsLoading(true);
    try {
      const [adminsRes, blogsRes] = await Promise.allSettled([
        getAdmins({ limit: 100 }),
        getAdminBlogs(),
      ]);

      const blogs = blogsRes.status === "fulfilled" && Array.isArray(blogsRes.value?.data) ? blogsRes.value.data : [];
      const admins = adminsRes.status === "fulfilled" && Array.isArray(adminsRes.value?.data) ? adminsRes.value.data : [];

      const postCountMap: Record<string, number> = {};
      blogs.forEach((b) => {
        if (b.author?.id) {
          postCountMap[b.author.id] = (postCountMap[b.author.id] || 0) + 1;
        }
        if (b.author?.name) {
          postCountMap[b.author.name] = (postCountMap[b.author.name] || 0) + 1;
        }
      });

      const authorMap = new Map<string, BlogAuthor>();

      admins.forEach((admin, idx) => {
        const roleLabel = admin.adminType
          ? admin.adminType.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())
          : "Author";
        authorMap.set(admin.id, {
          id: admin.id,
          name: admin.name || "Admin Author",
          email: admin.email || "",
          role: roleLabel,
          avatar: admin.image || PRESET_AVATARS[idx % PRESET_AVATARS.length],
          bio: `${roleLabel} at BentLab Kids`,
          postCount: postCountMap[admin.id] || (admin.name ? postCountMap[admin.name] || 0 : 0),
          createdAt: admin.createdAt ? admin.createdAt.split("T")[0] : "",
        });
      });

      blogs.forEach((b, idx) => {
        if (b.author?.id && !authorMap.has(b.author.id)) {
          authorMap.set(b.author.id, {
            id: b.author.id,
            name: b.author.name || "Contributing Author",
            email: "",
            role: "Contributing Author",
            avatar: b.author.image || PRESET_AVATARS[(admins.length + idx) % PRESET_AVATARS.length],
            bio: "Contributing author to Benti Updates",
            postCount: postCountMap[b.author.id] || 0,
            createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
          });
        }
      });

      setAuthors(Array.from(authorMap.values()));
      setPosts(
        blogs.map((b) => ({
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
          status: "Published",
          publishedAt: b.publishedAt || "",
          readTime: "3 min read",
          tags: [],
          views: b.readCount || 0,
          createdAt: b.createdAt ? b.createdAt.split("T")[0] : "",
        }))
      );
      addToast("success", "Refreshed authors and post counts.");
    } catch {
      addToast("error", "Failed to refresh authors.");
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered authors
  const filteredAuthors = useMemo(() => {
    if (!searchQuery.trim()) return authors;
    const q = searchQuery.toLowerCase();
    return authors.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.bio.toLowerCase().includes(q)
    );
  }, [authors, searchQuery]);

  // Handlers
  const openCreateModal = () => {
    setEditingAuthor(null);
    setAuthorName("");
    setAuthorEmail("");
    setAuthorRole("Content Admin");
    setAuthorAvatar(PRESET_AVATARS[0]);
    setAuthorBio("");
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (auth: BlogAuthor) => {
    setEditingAuthor(auth);
    setAuthorName(auth.name);
    setAuthorEmail(auth.email);
    setAuthorRole(auth.role);
    setAuthorAvatar(auth.avatar);
    setAuthorBio(auth.bio);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSaveAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim()) {
      setFormError("Author name is required.");
      return;
    }
    if (!authorEmail.trim()) {
      setFormError("Author email is required.");
      return;
    }

    setIsSaving(true);
    setFormError("");

    try {
      if (editingAuthor) {
        setAuthors((prev) =>
          prev.map((a) =>
            a.id === editingAuthor.id
              ? {
                  ...a,
                  name: authorName.trim(),
                  email: authorEmail.trim(),
                  role: authorRole.trim(),
                  avatar: authorAvatar.trim() || PRESET_AVATARS[0],
                  bio: authorBio.trim(),
                }
              : a
          )
        );
        addToast("success", `Updated author "${authorName}"`);
      } else {
        const res = await inviteAdmin({
          email: authorEmail.trim().toLowerCase(),
          adminType: "CONTENT_ADMIN",
        });

        const newAuth: BlogAuthor = {
          id: res?.data?.id || `author-${Date.now()}`,
          name: authorName.trim(),
          email: authorEmail.trim(),
          role: authorRole.trim() || "Content Admin",
          avatar: authorAvatar.trim() || PRESET_AVATARS[0],
          bio: authorBio.trim() || "Content Admin at BentLab Kids",
          postCount: 0,
          createdAt: new Date().toISOString().split("T")[0],
        };
        setAuthors((prev) => [...prev, newAuth]);
        addToast("success", `Invited and created author "${authorName}"`);
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setFormError(apiErr?.message || "Failed to save author. Please check your network and privileges.");
      addToast("error", apiErr?.message || "Failed to save author");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingAuthor) return;
    const hasPosts = posts.some((p) => p.authorId === deletingAuthor.id);
    if (hasPosts) {
      addToast("error", `Cannot delete author while articles are assigned to them.`);
      setDeletingAuthor(null);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAdmin(deletingAuthor.id);
      setAuthors((prev) => prev.filter((a) => a.id !== deletingAuthor.id));
      addToast("info", `Removed author "${deletingAuthor.name}"`);
      setDeletingAuthor(null);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      addToast("error", apiErr?.message || "Failed to remove author");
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
            <span className="text-zinc-900 font-extrabold">Authors</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
              Blog Authors
            </h1>
            <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-[#FFF0F2] text-[#B31046] rounded-full border border-[#B31046]/10">
              {authors.length} Contributors
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1.5">
            Manage writer profiles, pediatric specialists, faith counselors, and editorial team members.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => void handleManualRefresh()}
            disabled={isLoading}
            title="Refresh authors"
            className="p-2.5 rounded-full bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#B31046]" : ""}`} />
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B31046] hover:bg-[#960d3a] text-white font-extrabold text-xs shadow-md shadow-[#B31046]/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Add Author
          </button>
        </div>
      </div>

      {/* ── Metric Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FFF0F2] text-[#B31046] flex items-center justify-center shrink-0">
            <User className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Total Authors
            </span>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-black text-zinc-900 mt-0.5">{authors.length}</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Verified Contributors
            </span>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-black text-zinc-900 mt-0.5">{authors.length}</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-zinc-100 shadow-xs flex items-center gap-3.5 col-span-2 sm:col-span-1">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-600">
              Published Articles
            </span>
            {isLoading ? (
              <div className="h-7 w-10 bg-zinc-200 rounded-md mt-1 animate-pulse" />
            ) : (
              <p className="text-2xl font-black text-zinc-900 mt-0.5">{posts.length}</p>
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
            placeholder="Search authors by name, role, email, or bio..."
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

      {/* ── Authors Grid / Loading Skeleton / Empty State ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, n) => (
            <div
              key={n}
              className="bg-white rounded-2xl p-5 border border-zinc-100 shadow-xs flex flex-col sm:flex-row items-start gap-4 animate-pulse"
            >
              <div className="w-16 h-16 rounded-2xl bg-zinc-200 shrink-0" />
              <div className="flex-1 w-full space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-32 bg-zinc-200 rounded-md" />
                  <div className="h-5 w-16 bg-zinc-100 rounded-full" />
                </div>
                <div className="h-4 w-24 bg-zinc-100 rounded-md" />
                <div className="h-3 w-40 bg-zinc-100 rounded-md" />
                <div className="h-3 w-full bg-zinc-100 rounded-md" />
                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <div className="h-3 w-20 bg-zinc-100 rounded-md" />
                  <div className="h-6 w-16 bg-zinc-100 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredAuthors.length === 0 ? (
        authors.length === 0 ? (
          /* Completely Empty Database State */
          <div className="bg-white rounded-3xl p-8 sm:p-14 border border-zinc-100 shadow-xs flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
            <div className="w-20 h-20 rounded-3xl bg-[#FFF0F2] border border-[#B31046]/10 flex items-center justify-center text-[#B31046] mb-5 shadow-inner">
              <User className="w-10 h-10" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 bg-zinc-100 text-zinc-600 rounded-full mb-3">
              Database Empty
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
              No Authors in Database
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-2 max-w-md leading-relaxed">
              There are currently no authors or contributors registered. Add an author or invite a team member to publish Benti Updates.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 mt-6 w-full sm:w-auto">
              <button
                onClick={openCreateModal}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#B31046] hover:bg-[#960d3a] text-white rounded-full text-xs font-bold transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Author</span>
              </button>
              <Link
                href="/admin/benti-updates"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-full text-xs font-bold transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>View Benti Updates</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Search Empty State */
          <div className="bg-white rounded-2xl p-12 text-center border border-zinc-100 shadow-xs max-w-md mx-auto">
            <div className="w-14 h-14 bg-zinc-100 text-zinc-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-800">No authors found</h3>
            <p className="text-xs text-zinc-500 mt-1">
              No authors match &ldquo;{searchQuery}&rdquo;. Try another search term or clear search.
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAuthors.map((auth) => {
            const authorArticles = posts.filter((p) => p.authorId === auth.id);

            return (
              <div
                key={auth.id}
                className="bg-white rounded-2xl p-5 border border-zinc-100 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start gap-4"
              >
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 border-2 border-zinc-100 shadow-xs">
                  <Image
                    src={auth.avatar || PRESET_AVATARS[0]}
                    alt={auth.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                    unoptimized
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 truncate">
                        {auth.name}
                      </h3>
                      <span className="text-[11px] font-black px-2.5 py-0.5 bg-[#FFF0F2] text-[#B31046] rounded-full shrink-0">
                        {authorArticles.length} {authorArticles.length === 1 ? "post" : "posts"}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-emerald-600 mt-0.5">{auth.role}</p>
                    <p className="text-[11px] text-zinc-600 mt-0.5 flex items-center gap-1 font-medium">
                      <Mail className="w-3 h-3 text-zinc-600" />
                      {auth.email}
                    </p>
                    <p className="text-xs text-zinc-600 mt-2.5 line-clamp-2 leading-relaxed">
                      {auth.bio || "No biography provided."}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-zinc-100 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider">
                      Joined {auth.createdAt}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(auth)}
                        className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit author"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingAuthor(auth)}
                        className="p-1.5 text-zinc-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete author"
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
      )}

      {/* ── Modal: Create / Edit Author ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-zinc-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#B31046]" />
                <h3 className="text-sm font-extrabold text-zinc-900">
                  {editingAuthor ? "Edit Author Profile" : "Add New Blog Author"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-zinc-200 text-zinc-400 hover:text-zinc-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAuthor} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Sarah Williams"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold focus:border-[#B31046] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="author@bentlabkids.com"
                  value={authorEmail}
                  onChange={(e) => setAuthorEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs font-medium focus:border-[#B31046] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Title / Specialty</label>
                <input
                  type="text"
                  placeholder="e.g. Pediatric Wellness Consultant"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs focus:border-[#B31046] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Avatar Photo URL</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={authorAvatar}
                  onChange={(e) => setAuthorAvatar(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs font-mono focus:border-[#B31046] focus:outline-hidden"
                />
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-zinc-600 font-bold">Presets:</span>
                  {PRESET_AVATARS.slice(0, 4).map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAuthorAvatar(av)}
                      className="relative w-6 h-6 rounded-full overflow-hidden border border-zinc-300 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Image src={av} alt="Preset avatar" fill sizes="24px" className="object-cover" unoptimized />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-700">Biography</label>
                <textarea
                  rows={2}
                  placeholder="Short author background and specialty..."
                  value={authorBio}
                  onChange={(e) => setAuthorBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-xs focus:border-[#B31046] focus:outline-hidden"
                />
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
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-[#B31046] hover:bg-[#960d3a] text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSaving && <RotateCcw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSaving ? "Saving..." : editingAuthor ? "Save Author" : "Add Author"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Delete Confirmation ── */}
      {deletingAuthor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center border border-zinc-200 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900">Delete Author</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Are you sure you want to delete author &ldquo;{deletingAuthor.name}&rdquo;?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={() => setDeletingAuthor(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {isDeleting && <RotateCcw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isDeleting ? "Deleting..." : "Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
