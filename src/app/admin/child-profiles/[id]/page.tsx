"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Baby,
  User,
  Calendar,
  Clock,
  Sparkles,
  Heart,
  Eye,
  CheckCircle2,
  ChevronRight,
  X,
  ExternalLink,
  BookOpen,
  Bell,
  Shield,
  Layers,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ChildUpdateLog {
  id: string;
  pillar: "Growth & Development" | "Faith at Home" | "Infant Care & Milestones" | "Language & Words" | "Family Prayer";
  excerpt: string;
  fullContent: string;
  status: "Delivered" | "Scheduled" | "Failed";
  sentAt: string;
}

export interface ChildProfileDetail {
  id: string;
  name: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  dateOfBirthOrDue: string;
  currentAge: string;
  stage: "Pregnancy" | "Infant" | "Toddler" | "Early Childhood" | "Older Kids";
  bentiCadence: "Daily" | "Weekly";
  lastDeliveredUpdate: string;
  nextScheduledUpdate: string;
  avatarBg: string;
  avatarText: string;
  avatarInitials: string;
  updatesHistory: ChildUpdateLog[];
}

// ─── Demo Children Database ───────────────────────────────────────────────────

const CHILD_DATABASE: Record<string, ChildProfileDetail> = {
  "child-1": {
    id: "child-1",
    name: "Amara Johnson",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    dateOfBirthOrDue: "May 20, 2023",
    currentAge: "3 years, 4 months",
    stage: "Early Childhood",
    bentiCadence: "Weekly",
    lastDeliveredUpdate: "September 23, 2026",
    nextScheduledUpdate: "September 30, 2026",
    avatarBg: "bg-purple-100",
    avatarText: "text-purple-700",
    avatarInitials: "AJ",
    updatesHistory: [
      {
        id: "up-101",
        pillar: "Growth & Development",
        excerpt: "At this stage, children are continuing to develop fine motor skills, curiosity, and imaginative storytelling during daily play...",
        fullContent: "At 3 years and 4 months, your child's brain is rapidly connecting spatial awareness with creative expression. Encourage drawing with thick crayons and building block towers together.",
        status: "Delivered",
        sentAt: "Sep 23, 2026 · 7:00 PM",
      },
      {
        id: "up-102",
        pillar: "Faith at Home",
        excerpt: "Today's family activity focuses on gratitude and simple bedtime prayers to build early faith routines together...",
        fullContent: "Build a sweet nighttime habit by asking your child to name 3 things they are thankful for today before reciting a short prayer together.",
        status: "Delivered",
        sentAt: "Sep 20, 2026 · 7:00 PM",
      },
    ],
  },
  "child-2": {
    id: "child-2",
    name: "Daniel Johnson",
    parentId: "parent-1",
    parentName: "Sarah Johnson",
    parentEmail: "sarah.johnson@email.com",
    dateOfBirthOrDue: "January 15, 2026",
    currentAge: "8 months",
    stage: "Infant",
    bentiCadence: "Weekly",
    lastDeliveredUpdate: "September 23, 2026",
    nextScheduledUpdate: "September 30, 2026",
    avatarBg: "bg-blue-100",
    avatarText: "text-[#2B7ED4]",
    avatarInitials: "DJ",
    updatesHistory: [
      {
        id: "up-103",
        pillar: "Infant Care & Milestones",
        excerpt: "Your baby is exploring soft textures and babbling new sound combinations during interactive tummy time...",
        fullContent: "At 8 months, infants love tactile exploration. Let your baby feel soft fabrics and listen to cheerful praise lullabies.",
        status: "Delivered",
        sentAt: "Sep 23, 2026 · 7:00 PM",
      },
    ],
  },
  "child-3": {
    id: "child-3",
    name: "Baby Williams",
    parentId: "parent-7",
    parentName: "Grace Williams",
    parentEmail: "grace.williams@email.com",
    dateOfBirthOrDue: "Due January 30, 2027",
    currentAge: "Week 20",
    stage: "Pregnancy",
    bentiCadence: "Daily",
    lastDeliveredUpdate: "September 24, 2026",
    nextScheduledUpdate: "September 25, 2026",
    avatarBg: "bg-rose-100",
    avatarText: "text-[#C8225A]",
    avatarInitials: "BW",
    updatesHistory: [
      {
        id: "up-301",
        pillar: "Growth & Development",
        excerpt: "At Week 20, your baby's hearing is developing rapidly. Gentle music and calm spoken words create early comfort...",
        fullContent: "Your baby is about the size of a banana! Hearing is developing well, so speaking softly and playing calming lullabies can help bond with your baby.",
        status: "Delivered",
        sentAt: "Sep 24, 2026 · 8:00 AM",
      },
    ],
  },
  "child-4": {
    id: "child-4",
    name: "Zion Adeyemi",
    parentId: "parent-4",
    parentName: "Michael Adeyemi",
    parentEmail: "michael.adeyemi@email.com",
    dateOfBirthOrDue: "August 10, 2024",
    currentAge: "2 years, 1 month",
    stage: "Toddler",
    bentiCadence: "Daily",
    lastDeliveredUpdate: "September 24, 2026",
    nextScheduledUpdate: "September 25, 2026",
    avatarBg: "bg-amber-100",
    avatarText: "text-amber-700",
    avatarInitials: "ZA",
    updatesHistory: [],
  },
};

// Default Fallback Generator
const FALLBACK_CHILD: ChildProfileDetail = {
  id: "child-fallback",
  name: "Amara Johnson",
  parentId: "parent-1",
  parentName: "Sarah Johnson",
  parentEmail: "sarah.johnson@email.com",
  dateOfBirthOrDue: "May 20, 2023",
  currentAge: "3 years, 4 months",
  stage: "Early Childhood",
  bentiCadence: "Weekly",
  lastDeliveredUpdate: "September 23, 2026",
  nextScheduledUpdate: "September 30, 2026",
  avatarBg: "bg-purple-100",
  avatarText: "text-purple-700",
  avatarInitials: "AJ",
  updatesHistory: [],
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ChildProfileDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "child-1";

  // State
  const [child, setChild] = useState<ChildProfileDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedUpdateModal, setSelectedUpdateModal] = useState<ChildUpdateLog | null>(null);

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

  // Load Child Data
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      const found = CHILD_DATABASE[rawId] || {
        ...FALLBACK_CHILD,
        id: rawId,
        name: rawId.startsWith("child-") ? `Child ${rawId.split("-")[1]}` : "Child Profile",
      };
      setChild(found);
      setIsLoading(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [rawId]);

  // Escape Key Handler for Modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedUpdateModal(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (isLoading || !child) {
    return <ChildDetailsSkeleton />;
  }

  const getStageBadge = (stage: string) => {
    switch (stage) {
      case "Pregnancy":
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
      case "Infant":
        return "bg-sky-50 text-sky-700 border border-sky-200/60";
      case "Toddler":
        return "bg-amber-50 text-amber-700 border border-amber-200/60";
      case "Early Childhood":
        return "bg-purple-50 text-purple-700 border border-purple-200/60";
      case "Older Kids":
      default:
        return "bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60";
    }
  };

  const getPillarBadge = (pillar: string) => {
    switch (pillar) {
      case "Growth & Development":
        return "bg-purple-50 text-purple-700 border border-purple-200/60";
      case "Faith at Home":
        return "bg-rose-50 text-[#C8225A] border border-rose-200/60";
      case "Infant Care & Milestones":
        return "bg-sky-50 text-sky-700 border border-sky-200/60";
      default:
        return "bg-blue-50 text-[#2B7ED4] border border-blue-200/60";
    }
  };

  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── 1. BREADCRUMBS & HEADER ── */}
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 flex-wrap">
          <button
            onClick={() => router.push("/admin/child-profiles")}
            className="hover:text-[#C8225A] transition-colors cursor-pointer"
          >
            Child Profiles
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
          <span className="text-zinc-900 font-extrabold">{child.name}</span>
        </div>

        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs">
          {/* Identity */}
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl ${child.avatarBg} ${child.avatarText} flex items-center justify-center font-black text-lg shadow-xs shrink-0`}
            >
              {child.avatarInitials}
            </div>
            <div>
              <h1 className="text-2xl font-black text-zinc-900 tracking-tight">{child.name}</h1>
              <p className="text-xs font-semibold text-zinc-500 mt-0.5">
                Parent:{" "}
                <button
                  onClick={() => router.push(`/admin/parents/${child.parentId}`)}
                  className="font-extrabold text-[#C8225A] hover:underline cursor-pointer"
                >
                  {child.parentName}
                </button>
              </p>
            </div>
          </div>

          {/* Right Action */}
          <div>
            <button
              onClick={() => router.push(`/admin/parents/${child.parentId}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-[#FFF0F2] text-[#C8225A] border border-[#C8225A]/30 rounded-full font-extrabold text-xs transition-all cursor-pointer shadow-xs"
            >
              <User className="w-4 h-4" />
              <span>View Parent Account</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. CHILD MILESTONE & METADATA CARD ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
        <h2 className="text-base font-extrabold text-zinc-900 border-b border-zinc-100 pb-3">
          Milestone & Stage Information
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          {/* DOB / Due Date */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">
              {child.stage === "Pregnancy" ? "Expected Due Date" : "Date of Birth"}
            </span>
            <p className="font-extrabold text-zinc-900">{child.dateOfBirthOrDue}</p>
          </div>

          {/* Current Age */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Current Age</span>
            <p className="font-extrabold text-zinc-900">{child.currentAge}</p>
          </div>

          {/* Stage */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Developmental Stage</span>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${getStageBadge(child.stage)}`}>
              {child.stage}
            </span>
          </div>

          {/* Cadence */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Benti Cadence</span>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-50 text-[#2B7ED4]">
              {child.bentiCadence}
            </span>
          </div>

          {/* Last Update */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Last Delivered</span>
            <p className="font-bold text-zinc-700">{child.lastDeliveredUpdate}</p>
          </div>

          {/* Next Update */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Next Scheduled</span>
            <p className="font-bold text-purple-700">{child.nextScheduledUpdate}</p>
          </div>
        </div>
      </section>

      {/* ── 3. BENTI PERSONALIZATION LOG FOR THIS CHILD ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-base font-extrabold text-zinc-900">
              Personalized Updates for {child.name}
            </h2>
            <p className="text-xs font-semibold text-zinc-400 mt-0.5">
              History of milestone, activity, and faith content generated for this profile.
            </p>
          </div>

          <span className="px-3 py-1 bg-zinc-100 text-zinc-600 rounded-full text-xs font-bold self-start sm:self-auto">
            {child.updatesHistory.length} updates logged
          </span>
        </div>

        {/* ── 4. EMPTY STATE OR UPDATES LIST ── */}
        {child.updatesHistory.length === 0 ? (
          <div className="p-12 text-center space-y-3 border border-dashed border-zinc-200 rounded-2xl">
            <Bell className="w-8 h-8 text-zinc-300 mx-auto" />
            <h3 className="text-base font-extrabold text-zinc-800">
              No Benti updates generated yet.
            </h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto font-medium">
              The first update is scheduled for <span className="font-bold text-purple-700">{child.nextScheduledUpdate}</span>.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {child.updatesHistory.map((log) => (
              <div
                key={log.id}
                onClick={() => setSelectedUpdateModal(log)}
                className="p-5 rounded-2xl bg-[#F7F6FB] border border-zinc-100 hover:border-purple-200 transition-colors space-y-3 cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${getPillarBadge(log.pillar)}`}>
                    {log.pillar}
                  </span>

                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60">
                      ● {log.status}
                    </span>
                    <span className="text-xs font-semibold text-zinc-400">{log.sentAt}</span>
                  </div>
                </div>

                <p className="text-xs font-medium text-zinc-700 leading-relaxed italic group-hover:text-zinc-900 transition-colors">
                  "{log.excerpt}"
                </p>

                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => setSelectedUpdateModal(log)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C8225A] hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Full Update</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── View Full Update Modal ── */}
      {selectedUpdateModal && (
        <div
          onClick={() => setSelectedUpdateModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-zinc-100 space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${getPillarBadge(selectedUpdateModal.pillar)}`}>
                  {selectedUpdateModal.pillar}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-50 text-[#3DAA5C]">
                  {selectedUpdateModal.status}
                </span>
              </div>
              <button
                onClick={() => setSelectedUpdateModal(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-full hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-black text-zinc-900">
                Personalized Update for {child.name}
              </h3>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Generated Content</span>
                <p className="text-xs text-zinc-700 font-medium leading-relaxed bg-[#F7F6FB] p-4 rounded-2xl border border-zinc-100">
                  {selectedUpdateModal.fullContent}
                </p>
              </div>

              <div className="text-xs text-zinc-400 font-semibold pt-1">
                Delivery Timestamp: {selectedUpdateModal.sentAt}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                onClick={() => setSelectedUpdateModal(null)}
                className="px-6 py-2 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all cursor-pointer shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Skeleton Component ───────────────────────────────────────────────────────

function ChildDetailsSkeleton() {
  return (
    <div className="min-h-full bg-[#F7F6FB] p-8 space-y-6 animate-pulse">
      <div className="bg-white rounded-3xl p-6 h-28 bg-zinc-100" />
      <div className="bg-white rounded-3xl p-6 h-40 bg-zinc-100" />
      <div className="bg-white rounded-3xl p-6 h-64 bg-zinc-100" />
    </div>
  );
}
