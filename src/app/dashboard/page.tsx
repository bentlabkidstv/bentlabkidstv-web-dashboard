"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  HandHeart,
  Video,
  ShoppingBag,
  Package,
  TrendingUp,
  Search,
  Bell,
  CircleUserRound,
  Plus,
  Play,
  Tv,
  Headphones,
  Pencil,
} from "lucide-react";
import {
  getAdminStats,
  AdminStatsResponse,
  getStories,
  getPrayers,
  getVideoContents,
} from "@/lib/api";
import { getStoredTickets, SupportTicket } from "@/lib/support-data";
import DashboardSkeleton from "@/components/DashboardSkeleton";
import { useAuth } from "@/lib/auth-context";
import { Permission } from "@/lib/permissions";

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus = "Pending" | "Processing" | "Delivered";
type StoryStatus = "Published" | "Draft" | "Scheduled";

interface StatCard {
  label: string;
  value: number;
  change?: number;
  note?: string;
  attention?: boolean;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}

interface Story {
  id: string;
  title: string;
  ageRange: string;
  book: string;
  status: StoryStatus;
  avatarBg: string;
  initials: string;
}

interface PrayerItem {
  id: string;
  title: string;
  subtitle: string;
  status: StoryStatus;
  avatarBg: string;
  initials: string;
}

interface VideoItem {
  id: string;
  title: string;
  meta: string;
  status: string;
  avatarBg: string;
}

interface Order {
  id: string;
  customer: string;
  product: string;
  status: OrderStatus;
}

// ─── Static Data ─────────────────────────────────────────────────────────────

interface QuickAction {
  label: string;
  href: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  permissions: Permission[];
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "New Story",
    href: "/bible-stories/new",
    icon: BookOpen,
    iconBg: "bg-rose-50",
    iconColor: "text-rose-500",
    permissions: ["MANAGE_CONTENT"],
  },
  {
    label: "Add Prayer",
    href: "/prayers/new",
    icon: HandHeart,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-500",
    permissions: ["MANAGE_CONTENT"],
  },
  {
    label: "Upload Video",
    href: "/videos/new",
    icon: Play,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-500",
    permissions: ["MANAGE_CONTENT"],
  },
  /* SHOP FEATURE TEMPORARILY DISABLED
  {
    label: "Add Product",
    href: "/products/new",
    icon: ShoppingBag,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-500",
    permissions: ["MANAGE_PRODUCTS"],
  },
  */
  {
    label: "Upload Media",
    href: "/media",
    icon: Tv,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-500",
    permissions: ["MANAGE_CONTENT"],
  },
];

const RECENT_ORDERS: Order[] = [
  {
    id: "0841",
    customer: "Adaeze Obi",
    product: "Kids Faith Tote Bag x2",
    status: "Pending",
  },
  {
    id: "0840",
    customer: "Emeka Williams",
    product: "Bible Story Book Set",
    status: "Processing",
  },
  {
    id: "0839",
    customer: "Chioma Balogun",
    product: "Jesus Loves Me Socks x3",
    status: "Delivered",
  },
  {
    id: "0838",
    customer: "Funke Adeyemi",
    product: "Armour of God T-shirt",
    status: "Delivered",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAgeGroupLabel(group?: string) {
  if (!group) return "All Ages";
  switch (group.toUpperCase()) {
    case "TODDLER": return "Ages 1–3";
    case "PRESCHOOL": return "Ages 3–5";
    case "EARLY": return "Ages 6–8";
    case "KIDS": return "Ages 9–12";
    default: return group;
  }
}

function getAvatarBg(title: string) {
  const colors = [
    "bg-orange-400",
    "bg-zinc-600",
    "bg-slate-400",
    "bg-amber-700",
    "bg-rose-500",
    "bg-blue-500",
    "bg-emerald-500",
    "bg-purple-500",
    "bg-sky-500",
  ];
  let sum = 0;
  for (let i = 0; i < title.length; i++) {
    sum += title.charCodeAt(i);
  }
  return colors[sum % colors.length];
}

function storyStatusStyle(status: StoryStatus) {
  switch (status) {
    case "Published":
      return "bg-emerald-50 text-emerald-600 border border-emerald-200";
    case "Scheduled":
      return "bg-blue-50 text-blue-600 border border-blue-200";
    case "Draft":
    default:
      return "bg-zinc-100 text-zinc-500 border border-zinc-200";
  }
}

function videoStatusStyle(status: string) {
  switch (status.toUpperCase()) {
    case "READY":
    case "PUBLISHED":
      return "bg-emerald-50 text-emerald-600 border border-emerald-200";
    case "PROCESSING":
    case "UPLOADING":
    case "QUEUED":
      return "bg-amber-50 text-amber-600 border border-amber-200";
    case "FAILED":
    default:
      return "bg-rose-50 text-rose-600 border border-rose-200";
  }
}

function ticketPriorityStyle(priority: string) {
  switch (priority) {
    case "High":
      return "bg-rose-50 text-rose-600 border border-rose-200";
    case "Medium":
      return "bg-amber-50 text-amber-600 border border-amber-200";
    case "Low":
    default:
      return "bg-blue-50 text-blue-600 border border-blue-200";
  }
}

function orderStatusStyle(status: OrderStatus) {
  switch (status) {
    case "Pending":
      return "bg-amber-50 text-amber-600 border border-amber-200";
    case "Processing":
      return "bg-blue-50 text-blue-600 border border-blue-200";
    case "Delivered":
      return "bg-emerald-50 text-emerald-600 border border-emerald-200";
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user, can } = useAuth();
  const userName = (() => {
    if (user?.name && user.name.trim()) {
      return user.name.split(" ")[0];
    }
    if (user?.email) {
      return user.email.split("@")[0];
    }
    return "Admin";
  })();
  const [statsData, setStatsData] = useState<AdminStatsResponse | null>(null);
  const [recentStories, setRecentStories] = useState<Story[]>([]);
  const [recentPrayers, setRecentPrayers] = useState<PrayerItem[]>([]);
  const [recentVideos, setRecentVideos] = useState<VideoItem[]>([]);
  const [recentTickets, setRecentTickets] = useState<SupportTicket[]>([]);
  const [totalCreatedVideos, setTotalCreatedVideos] = useState<number | null>(null);

  const [loadingStories, setLoadingStories] = useState<boolean>(true);
  const [loadingPrayers, setLoadingPrayers] = useState<boolean>(true);
  const [loadingVideos, setLoadingVideos] = useState<boolean>(true);
  const [loadingTickets, setLoadingTickets] = useState<boolean>(true);
  const [loadingStats, setLoadingStats] = useState<boolean>(true);

  useEffect(() => {
    // 1. Stats
    getAdminStats()
      .then((res) => {
        if (res && res.bibleStories) {
          setStatsData(res);
        }
      })
      .catch((err) => {
        console.warn("Could not retrieve live dashboard stats. Dashboard is in empty state.", err);
      })
      .finally(() => {
        setLoadingStats(false);
      });

    // 2. Recent Bible Stories
    setLoadingStories(true);
    getStories()
      .then((res) => {
        if (res?.success && res.data) {
          const sorted = [...res.data]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 4);

          const mapped: Story[] = sorted.map((item) => {
            const initials = item.title ? item.title.charAt(0).toUpperCase() : "?";
            const avatarBg = getAvatarBg(item.title || "");
            
            let status: StoryStatus = "Draft";
            if (item.status === "PUBLISHED") status = "Published";
            if (item.status === "SCHEDULED") status = "Scheduled";

            return {
              id: item.id,
              title: item.title,
              ageRange: getAgeGroupLabel(item.ageGroup || undefined),
              book: item.verseReference || item.category?.name || "Bible Story",
              status,
              avatarBg,
              initials,
            };
          });
          setRecentStories(mapped);
        }
      })
      .catch((err) => {
        console.warn("Could not retrieve live recent stories.", err);
      })
      .finally(() => {
        setLoadingStories(false);
      });

    // 3. Recent Prayers
    setLoadingPrayers(true);
    getPrayers()
      .then((res) => {
        if (res?.success && res.data) {
          const sorted = [...res.data]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 4);

          const mapped: PrayerItem[] = sorted.map((item) => {
            let status: StoryStatus = "Draft";
            if (item.status === "PUBLISHED") status = "Published";
            if (item.status === "SCHEDULED") status = "Scheduled";

            return {
              id: item.id,
              title: item.title,
              subtitle: item.prayerWhen || item.category?.name || "Daily Prayer",
              status,
              avatarBg: getAvatarBg(item.title || ""),
              initials: item.title ? item.title.charAt(0).toUpperCase() : "P",
            };
          });
          setRecentPrayers(mapped);
        }
      })
      .catch((err) => {
        console.warn("Could not retrieve live recent prayers.", err);
      })
      .finally(() => {
        setLoadingPrayers(false);
      });

    // 4. Recent Videos
    setLoadingVideos(true);
    getVideoContents({ limit: 4 })
      .then((res) => {
        const total = res?.meta?.total ?? (Array.isArray(res?.data) ? res.data.length : (res?.data as any)?.total ?? null);
        if (typeof total === "number") {
          setTotalCreatedVideos(total);
        }
        const videoList = Array.isArray(res?.data) ? res.data : (res?.data as any)?.data || [];
        if (res?.success && videoList.length > 0) {
          const sorted = [...videoList]
            .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 4);

          const mapped: VideoItem[] = sorted.map((item) => ({
            id: item.id,
            title: item.title,
            meta: item.duration ? `${Math.floor(item.duration / 60)}m ${item.duration % 60}s` : getAgeGroupLabel(item.ageGroup || undefined),
            status: item.videoAsset?.processingStatus || "READY",
            avatarBg: getAvatarBg(item.title || ""),
          }));
          setRecentVideos(mapped);
        }
      })
      .catch((err) => {
        console.warn("Could not retrieve live recent videos.", err);
      })
      .finally(() => {
        setLoadingVideos(false);
      });

    // 5. Recent Support Tickets
    setLoadingTickets(true);
    try {
      const tickets = getStoredTickets().slice(0, 4);
      setRecentTickets(tickets);
    } catch (e) {
      console.warn("Could not retrieve recent support tickets.", e);
    } finally {
      setLoadingTickets(false);
    }

  }, []);

  const isReady = !loadingStats && !loadingStories;

  if (!isReady) {
    return <DashboardSkeleton />;
  }

  // Filter stat cards and quick actions by role
  const allStats = [
    {
      label: "Bible Stories",
      value: statsData?.bibleStories?.count ?? 0,
      icon: BookOpen,
      iconBg: "bg-rose-50",
      iconColor: "text-rose-500",
      permissions: ["MANAGE_CONTENT"] as Permission[],
    },
    {
      label: "Prayers",
      value: statsData?.prayers?.count ?? 0,
      icon: HandHeart,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-500",
      permissions: ["MANAGE_CONTENT"] as Permission[],
    },
    {
      label: "Videos",
      value: totalCreatedVideos ?? statsData?.videos?.count ?? 0,
      icon: Play,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-500",
      permissions: ["MANAGE_CONTENT"] as Permission[],
    },
    /* SHOP FEATURE TEMPORARILY DISABLED
    {
      label: "Products",
      value: (statsData as any)?.products?.count ?? 12,
      icon: ShoppingBag,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-500",
      permissions: ["MANAGE_PRODUCTS"] as Permission[],
    },
    {
      label: "Orders",
      value: RECENT_ORDERS.length,
      icon: Package,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-500",
      permissions: ["MANAGE_PRODUCTS"] as Permission[],
    },
    */
    {
      label: "App Users",
      value: statsData?.users?.count ?? 0,
      icon: CircleUserRound,
      iconBg: "bg-pink-50",
      iconColor: "text-pink-500",
      permissions: ["MANAGE_USERS", "MANAGE_SYSTEM"] as Permission[],
    },
  ];

  const statsList = allStats.filter((s) => can(s.permissions));
  const visibleActions = QUICK_ACTIONS.filter((a) => can(a.permissions));

  return (
    <div className="min-h-full p-8 space-y-8 font-sans">

      {/* ── Header ── */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#B31046] tracking-tight">Dashboard</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Welcome back, {userName}.</p>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 md:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search content..."
              className="pl-9 pr-4 py-2 text-sm bg-[#FFF0F2]/60 border border-zinc-200 rounded-full focus:outline-none focus:border-[#B31046]/40 focus:bg-white transition-all w-full md:w-52 placeholder-zinc-400"
            />
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Bell */}
            <button className="relative p-2 rounded-full hover:bg-zinc-100 transition-colors">
              <Bell className="w-5 h-5 text-zinc-500" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#B31046] rounded-full" />
            </button>

            {/* Avatar */}
            <div className="w-9 h-9 rounded-full bg-[#FFF0F2] flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-[#B31046]/30 transition-all">
              <CircleUserRound className="w-6 h-6 text-[#B31046]" />
            </div>
          </div>
        </div>
      </header>

      {/* ── Stats Row ── */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statsList.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-5 shadow-sm border border-zinc-100 space-y-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${stat.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${stat.iconColor}`} />
                </div>
                <span className="text-sm font-semibold text-zinc-600">{stat.label}</span>
              </div>

              <div>
                <p className="text-3xl font-extrabold text-zinc-900">{stat.value}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-zinc-400">all time</span>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* ── Quick Actions ── */}
      {visibleActions.length > 0 && (
        <section>
          <h2 className="text-base font-bold text-zinc-800 mb-4">Quick Actions</h2>
          <div className={`grid grid-cols-2 sm:grid-cols-3 ${visibleActions.length >= 5 ? "lg:grid-cols-5" : visibleActions.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-4`}>
            {visibleActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="bg-white rounded-2xl p-6 flex flex-col items-center gap-4 border border-zinc-100 shadow-sm hover:shadow-md hover:border-[#B31046]/20 active:scale-[0.98] transition-all group"
                >
                  <div className={`w-14 h-14 rounded-2xl ${action.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    <Icon className={`w-7 h-7 ${action.iconColor}`} />
                  </div>
                  <span className="text-sm font-semibold text-zinc-700">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Bottom Grid: Content & Support Overview ── */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-8">

        {/* 1. Recent Bible Stories */}
        {can(["MANAGE_CONTENT"]) && (
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-50">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-rose-500" />
                <h2 className="text-base font-bold text-zinc-800">Recent Bible Stories</h2>
              </div>
              <Link
                href="/bible-stories"
                className="text-sm font-semibold text-[#B31046] hover:underline"
              >
                View All
              </Link>
            </div>

            <ul className="divide-y divide-zinc-50">
              {loadingStories ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  Loading recent stories...
                </li>
              ) : recentStories.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  No recent stories found.
                </li>
              ) : (
                recentStories.map((story) => (
                  <li key={story.id} className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-50 transition-colors">
                    <div className={`w-10 h-10 rounded-full ${story.avatarBg} flex items-center justify-center shrink-0 text-white font-bold text-sm`}>
                      {story.initials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 truncate">{story.title}</p>
                      <p className="text-xs text-zinc-400">{story.book}</p>
                    </div>

                    <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${storyStatusStyle(story.status)}`}>
                      {story.status}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        {/* 2. Recent Prayers */}
        {can(["MANAGE_CONTENT"]) && (
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-50">
              <div className="flex items-center gap-2">
                <HandHeart className="w-4 h-4 text-blue-500" />
                <h2 className="text-base font-bold text-zinc-800">Recent Prayers</h2>
              </div>
              <Link
                href="/prayers"
                className="text-sm font-semibold text-[#B31046] hover:underline"
              >
                View All
              </Link>
            </div>

            <ul className="divide-y divide-zinc-50">
              {loadingPrayers ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  Loading recent prayers...
                </li>
              ) : recentPrayers.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  No recent prayers found.
                </li>
              ) : (
                recentPrayers.map((prayer) => (
                  <li key={prayer.id} className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-50 transition-colors">
                    <div className={`w-10 h-10 rounded-full ${prayer.avatarBg} flex items-center justify-center shrink-0 text-white font-bold text-sm`}>
                      {prayer.initials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 truncate">{prayer.title}</p>
                      <p className="text-xs text-zinc-400">{prayer.subtitle}</p>
                    </div>

                    <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${storyStatusStyle(prayer.status)}`}>
                      {prayer.status}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        {/* 3. Recent Videos */}
        {can(["MANAGE_CONTENT"]) && (
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-50">
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-emerald-500 fill-emerald-500" />
                <h2 className="text-base font-bold text-zinc-800">Recent Videos</h2>
              </div>
              <Link
                href="/videos"
                className="text-sm font-semibold text-[#B31046] hover:underline"
              >
                View All
              </Link>
            </div>

            <ul className="divide-y divide-zinc-50">
              {loadingVideos ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  Loading recent videos...
                </li>
              ) : recentVideos.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  No recent videos found.
                </li>
              ) : (
                recentVideos.map((video) => (
                  <li key={video.id} className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-50 transition-colors">
                    <div className={`w-10 h-10 rounded-full ${video.avatarBg} flex items-center justify-center shrink-0 text-white font-bold text-sm`}>
                      <Play className="w-4 h-4 fill-white text-white" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 truncate">{video.title}</p>
                      <p className="text-xs text-zinc-400">{video.meta}</p>
                    </div>

                    <Link
                      href={`/videos/new?edit=${video.id}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-200 hover:border-[#B31046] hover:bg-[#FFF0F2] text-zinc-600 hover:text-[#B31046] text-xs font-semibold transition-all shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        {/* 4. Recent Support Tickets */}
        {can(["MANAGE_SYSTEM", "MANAGE_ADMINS"]) && (
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-50">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-purple-500" />
                <h2 className="text-base font-bold text-zinc-800">Recent Support Tickets</h2>
              </div>
              <Link
                href="/support"
                className="text-sm font-semibold text-[#B31046] hover:underline"
              >
                View All
              </Link>
            </div>

            <ul className="divide-y divide-zinc-50">
              {loadingTickets ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  Loading recent tickets...
                </li>
              ) : recentTickets.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-zinc-400">
                  No recent tickets found.
                </li>
              ) : (
                recentTickets.map((ticket) => (
                  <li key={ticket.id} className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-50 transition-colors">
                    <div className={`w-10 h-10 rounded-full ${ticket.avatarColorBg} flex items-center justify-center shrink-0 ${ticket.avatarColorText} font-extrabold text-xs`}>
                      {ticket.avatarInitials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 truncate">{ticket.customerName}</p>
                      <p className="text-xs text-zinc-400 truncate">{ticket.title}</p>
                    </div>

                    <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${ticketPriorityStyle(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

      </section>
    </div>
  );
}
