"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Baby,
  User,
  Calendar,
  Clock,
  Sparkles,
  Heart,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  BookOpen,
  Shield,
  Layers,
  Mail,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import { getAdminChildById } from "@/lib/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ChildProfileDetail {
  id: string;
  name: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  dateOfBirthOrDue: string;
  currentAge: string;
  stage: "Pregnancy" | "Infant" | "Toddler" | "Early Childhood" | "Older Kids";
  avatarBg: string;
  avatarText: string;
  avatarInitials: string;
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
    avatarBg: "bg-purple-100",
    avatarText: "text-purple-700",
    avatarInitials: "AJ",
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
    avatarBg: "bg-blue-100",
    avatarText: "text-[#2B7ED4]",
    avatarInitials: "DJ",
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
    avatarBg: "bg-rose-100",
    avatarText: "text-[#C8225A]",
    avatarInitials: "BW",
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
    avatarBg: "bg-amber-100",
    avatarText: "text-amber-700",
    avatarInitials: "ZA",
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
  avatarBg: "bg-purple-100",
  avatarText: "text-purple-700",
  avatarInitials: "AJ",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ChildProfileDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.id as string) || "child-1";

  // State
  const [child, setChild] = useState<ChildProfileDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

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
    let isMounted = true;
    setIsLoading(true);

    async function loadData() {
      try {
        const res = await getAdminChildById(rawId);
        if (isMounted && res && res.success && res.data) {
          const d = res.data;
          const rawStage = (d.stage || "").toUpperCase();
          const mappedStage =
            rawStage === "PREGNANCY"
              ? "Pregnancy"
              : rawStage === "NEWBORN" || rawStage === "INFANT"
              ? "Infant"
              : rawStage === "TODDLER"
              ? "Toddler"
              : rawStage === "PRESCHOOL" || rawStage === "EARLY_SCHOOL"
              ? "Early Childhood"
              : "Older Kids";

          const style =
            rawStage === "PREGNANCY"
              ? { bg: "bg-rose-100", text: "text-[#C8225A]" }
              : rawStage === "INFANT" || rawStage === "NEWBORN"
              ? { bg: "bg-blue-100", text: "text-[#2B7ED4]" }
              : rawStage === "TODDLER"
              ? { bg: "bg-[#FFF0F2]", text: "text-[#C8225A]" }
              : rawStage === "PRESCHOOL" || rawStage === "EARLY_SCHOOL"
              ? { bg: "bg-purple-100", text: "text-purple-700" }
              : { bg: "bg-emerald-100", text: "text-[#3DAA5C]" };

          const mappedChild: ChildProfileDetail = {
            id: d.id,
            name: d.name || d.nickname || "Child Profile",
            parentId: d.parentId || d.parent?.id || "parent-1",
            parentName: d.parentName || d.parent?.name || "Parent",
            parentEmail: d.parentEmail || d.parent?.email || "",
            dateOfBirthOrDue: d.birthDate
              ? new Date(d.birthDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
              : d.dueDate
              ? `Due ${new Date(d.dueDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
              : "Not provided",
            currentAge: d.age || (d.ageInMonths ? `${d.ageInMonths} months` : "Baby"),
            stage: mappedStage as any,
            avatarBg: style.bg,
            avatarText: style.text,
            avatarInitials: ((d.name || d.nickname || "C").slice(0, 2)).toUpperCase(),
          };

          setChild(mappedChild);
          setIsLoading(false);
          return;
        }
      } catch (err: any) {
        console.warn("Backend child lookup failed, using local database fallback:", err?.message || err);
      }

      if (isMounted) {
        const found = CHILD_DATABASE[rawId] || {
          ...FALLBACK_CHILD,
          id: rawId,
          name: rawId.startsWith("child-") ? `Child ${rawId.split("-")[1]}` : "Child Profile",
        };
        setChild(found);
        setIsLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [rawId]);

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

  const getStageOverview = (stage: string) => {
    switch (stage) {
      case "Pregnancy":
        return {
          description: "Prenatal bonding and preparation stage. Focus on parental readiness, family prayers, and nursery milestones.",
          focusAreas: ["Prenatal Bonding & Music", "Maternal Wellbeing", "Family Prayer Habits", "Preparation Checklists"],
        };
      case "Infant":
        return {
          description: "Early infancy development focused on sensory exploration, feeding rhythms, responsive communication, and motor milestones.",
          focusAreas: ["Sensory Stimulation", "Motor Skill Development", "Sleep & Feeding Rhythms", "Gentle Praise & Lullabies"],
        };
      case "Toddler":
        return {
          description: "Active toddlerhood featuring rapid language acquisition, emotional expression, curiosity, and initial independence.",
          focusAreas: ["Speech & Early Words", "Fine & Gross Motor Play", "Social Emotional Bonding", "Bedtime Gratitude Habits"],
        };
      case "Early Childhood":
        return {
          description: "Early childhood stage fostering creative storytelling, foundational learning, interactive play, and faith routines.",
          focusAreas: ["Creative Thinking & Storytelling", "Curiosity & Exploration", "Peer Interaction & Sharing", "Family Devotionals"],
        };
      case "Older Kids":
      default:
        return {
          description: "Independent thinking, character building, academic discovery, and strong personal faith foundations.",
          focusAreas: ["Character & Values", "Critical Thinking & Reading", "Community & Friendship", "Personal Devotional Habits"],
        };
    }
  };

  const stageInfo = getStageOverview(child.stage);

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
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-black text-zinc-900 tracking-tight">{child.name}</h1>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${getStageBadge(child.stage)}`}>
                  {child.stage}
                </span>
              </div>
              <p className="text-xs font-semibold text-zinc-500 mt-1">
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
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/admin/child-profiles")}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-full font-extrabold text-xs transition-all cursor-pointer shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Profiles</span>
            </button>
            <button
              onClick={() => router.push(`/admin/parents/${child.parentId}`)}
              className="inline-flex items-center gap-2 px-5 py-2 bg-white hover:bg-[#FFF0F2] text-[#C8225A] border border-[#C8225A]/30 rounded-full font-extrabold text-xs transition-all cursor-pointer shadow-xs"
            >
              <User className="w-4 h-4" />
              <span>View Parent Account</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. CHILD MILESTONE & METADATA CARD ── */}
      <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5">
        <h2 className="text-base font-extrabold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
          <Baby className="w-4 h-4 text-[#C8225A]" />
          <span>Profile & Milestone Information</span>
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

          {/* Linked Parent */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Linked Parent</span>
            <button
              onClick={() => router.push(`/admin/parents/${child.parentId}`)}
              className="font-extrabold text-[#C8225A] hover:underline cursor-pointer block truncate text-left"
              title={child.parentName}
            >
              {child.parentName}
            </button>
          </div>

          {/* Parent Email */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Parent Email</span>
            <p className="font-bold text-zinc-700 truncate" title={child.parentEmail || "Not provided"}>
              {child.parentEmail || "Not provided"}
            </p>
          </div>

          {/* Profile Status */}
          <div className="bg-[#F7F6FB] rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">Profile Status</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-[#3DAA5C] border border-emerald-200/60">
              <CheckCircle2 className="w-3 h-3" />
              <span>Active Profile</span>
            </span>
          </div>
        </div>
      </section>

      {/* ── 3. DEVELOPMENTAL OVERVIEW & LINKED PARENT CARDS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Stage Overview */}
        <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <h2 className="text-base font-extrabold text-zinc-900">
                Stage Overview & Focus
              </h2>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${getStageBadge(child.stage)}`}>
              {child.stage}
            </span>
          </div>

          <p className="text-xs font-medium text-zinc-600 leading-relaxed">
            {stageInfo.description}
          </p>

          <div className="space-y-2 pt-1">
            <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-wider block">
              Key Developmental Focal Points
            </span>
            <div className="flex flex-wrap gap-2">
              {stageInfo.focusAreas.map((area, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-xl text-xs font-bold bg-[#F7F6FB] text-zinc-700 border border-zinc-100"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Card 2: Parent Profile Connection */}
        <section className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#C8225A]" />
              <h2 className="text-base font-extrabold text-zinc-900">
                Parent Account Details
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-[#2B7ED4]">
              <Shield className="w-3 h-3" />
              <span>Verified Account</span>
            </span>
          </div>

          <div className="flex items-center gap-4 bg-[#F7F6FB] p-4 rounded-2xl border border-zinc-100">
            <div className="w-12 h-12 rounded-xl bg-[#FFF0F2] text-[#C8225A] flex items-center justify-center font-black text-sm shrink-0">
              {child.parentName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-zinc-900 truncate">{child.parentName}</p>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium mt-0.5">
                <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">{child.parentEmail || "No email available"}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-[11px] text-zinc-400 font-medium">
              Profile registered and managed in Parent Space.
            </p>
            <button
              onClick={() => router.push(`/admin/parents/${child.parentId}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C8225A] hover:bg-[#a61a48] text-white text-xs font-extrabold rounded-full transition-all cursor-pointer shadow-xs"
            >
              <span>Manage Parent</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

// ─── Skeleton Component ───────────────────────────────────────────────────────

function ChildDetailsSkeleton() {
  return (
    <div className="min-h-full bg-[#F7F6FB] p-4 sm:p-6 md:p-8 space-y-6 font-sans">
      {/* Breadcrumb skeleton */}
      <div className="flex items-center gap-2">
        <div className="h-4 w-24 bg-zinc-200 rounded-md animate-pulse" />
        <div className="h-3 w-3 bg-zinc-200 rounded animate-pulse" />
        <div className="h-4 w-28 bg-zinc-200 rounded-md animate-pulse" />
      </div>

      {/* Header bar skeleton */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs animate-pulse">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-zinc-200 shrink-0" />
          <div className="space-y-2">
            <div className="h-6 w-44 bg-zinc-200 rounded-lg" />
            <div className="h-4 w-32 bg-zinc-200 rounded-lg" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-32 bg-zinc-200 rounded-full" />
          <div className="h-10 w-44 bg-zinc-200 rounded-full" />
        </div>
      </div>

      {/* Milestone & Stage Information Grid skeleton */}
      <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-5 animate-pulse">
        <div className="h-5 w-56 bg-zinc-200 rounded-lg" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-[#F7F6FB] rounded-2xl p-4 space-y-2">
              <div className="h-3 w-16 bg-zinc-200 rounded" />
              <div className="h-5 w-24 bg-zinc-200 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* 2-column Stage & Parent section skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
        <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
            <div className="h-5 w-48 bg-zinc-200 rounded-lg" />
            <div className="h-5 w-20 bg-zinc-200 rounded-full" />
          </div>
          <div className="h-4 w-full bg-zinc-200 rounded" />
          <div className="h-4 w-3/4 bg-zinc-200 rounded" />
          <div className="flex gap-2 pt-2">
            <div className="h-7 w-28 bg-zinc-200 rounded-xl" />
            <div className="h-7 w-32 bg-zinc-200 rounded-xl" />
            <div className="h-7 w-24 bg-zinc-200 rounded-xl" />
          </div>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
            <div className="h-5 w-40 bg-zinc-200 rounded-lg" />
            <div className="h-5 w-24 bg-zinc-200 rounded-full" />
          </div>
          <div className="flex items-center gap-3 bg-[#F7F6FB] p-4 rounded-2xl">
            <div className="w-12 h-12 rounded-xl bg-zinc-200 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-36 bg-zinc-200 rounded" />
              <div className="h-3 w-48 bg-zinc-200 rounded" />
            </div>
          </div>
          <div className="flex justify-between items-center pt-2">
            <div className="h-3 w-48 bg-zinc-200 rounded" />
            <div className="h-9 w-32 bg-zinc-200 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
