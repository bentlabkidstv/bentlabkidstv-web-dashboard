export interface CircleCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  discussionsCount: number;
  status: "Active" | "Inactive";
  isProtected?: boolean; // System default (General Parenting)
}

export interface CircleThread {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  authorEmail?: string;
  authorInitials?: string;
  authorAvatarBg?: string;
  authorAvatarText?: string;
  repliesCount: number;
  status: "Active" | "Closed" | "Reported";
  lastActivity: string;
  createdAt?: string;
  openingContent?: string;
  categoryId: string;
}

export const INITIAL_CATEGORIES: CircleCategory[] = [
  {
    id: "faith-prayer",
    name: "Faith & Prayer at Home",
    slug: "faith-prayer",
    description: "Bedtime prayer routines, family devotionals, and early faith milestone ideas.",
    discussionsCount: 34,
    status: "Active",
    isProtected: false,
  },
  {
    id: "sleep-routines",
    name: "Sleep & Routines",
    slug: "sleep-routines",
    description: "Discussions covering toddler sleep schedules, bedtime routines, and sleep training.",
    discussionsCount: 52,
    status: "Active",
    isProtected: false,
  },
  {
    id: "toddler-behavior",
    name: "Toddler Behavior",
    slug: "toddler-behavior",
    description: "Managing tantrums, gentle discipline techniques, and emotional regulation for toddlers.",
    discussionsCount: 41,
    status: "Active",
    isProtected: false,
  },
  {
    id: "milestones-learning",
    name: "Milestones & Learning",
    slug: "milestones-learning",
    description: "Speech development, motor skills, sensory play, and early learning milestones.",
    discussionsCount: 28,
    status: "Active",
    isProtected: false,
  },
  {
    id: "nutrition-feeding",
    name: "Nutrition & Feeding",
    slug: "nutrition-feeding",
    description: "Healthy meal plans, handling picky eaters, and baby weaning advice.",
    discussionsCount: 19,
    status: "Active",
    isProtected: false,
  },
  {
    id: "general-parenting",
    name: "General Parenting",
    slug: "general-parenting",
    description: "System default category for general family parenting topics and open community questions.",
    discussionsCount: 63,
    status: "Active",
    isProtected: true, // Permanent system default
  },
];

export const INITIAL_THREADS: CircleThread[] = [
  {
    id: "disc-101",
    title: "How do you encourage your child to pray before bedtime?",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorInitials: "SJ",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    repliesCount: 12,
    status: "Active",
    lastActivity: "2 hours ago",
    createdAt: "September 20, 2026 at 4:30 PM",
    openingContent:
      "We've been struggling to keep our 3-year-old focused during evening prayers. She often gets distracted by toys or bedtime stories. Any creative tips, simple prayer routines, or bedtime habits that worked for your family?",
    categoryId: "general-parenting",
  },
  {
    id: "disc-201",
    title: "Any tips for long road trips with a 3-year-old?",
    authorId: "parent-2",
    authorName: "David Williams",
    authorEmail: "david.williams@email.com",
    authorInitials: "DW",
    authorAvatarBg: "bg-blue-50",
    authorAvatarText: "text-[#2B7ED4]",
    repliesCount: 8,
    status: "Closed",
    lastActivity: "Yesterday",
    createdAt: "September 21, 2026 at 10:15 AM",
    openingContent:
      "We are planning an 8-hour drive with our toddler next weekend. What travel activities, snacks, and audiobooks keep your kids engaged without motion sickness?",
    categoryId: "general-parenting",
  },
  {
    id: "disc-202",
    title: "Encouragement for days when you feel exhausted?",
    authorId: "parent-3",
    authorName: "Grace Okafor",
    authorEmail: "grace.okafor@email.com",
    authorInitials: "GO",
    authorAvatarBg: "bg-emerald-50",
    authorAvatarText: "text-[#3DAA5C]",
    repliesCount: 15,
    status: "Active",
    lastActivity: "3 days ago",
    createdAt: "September 18, 2026 at 8:00 PM",
    openingContent:
      "Some days parenting feels overwhelming. How do you find small moments of peace and rest during busy toddler seasons?",
    categoryId: "general-parenting",
  },
  {
    id: "disc-102",
    title: "Establishing a peaceful 7 PM bedtime routine",
    authorId: "parent-1",
    authorName: "Sarah Johnson",
    authorEmail: "sarah.johnson@email.com",
    authorInitials: "SJ",
    authorAvatarBg: "bg-[#FFF0F2]",
    authorAvatarText: "text-[#C8225A]",
    repliesCount: 6,
    status: "Active",
    lastActivity: "4 hours ago",
    createdAt: "September 22, 2026 at 7:00 PM",
    openingContent: "What step-by-step evening sequence works best to help your toddler wind down peacefully?",
    categoryId: "sleep-routines",
  },
  {
    id: "disc-103",
    title: "Sensory Bible story crafts for toddlers",
    authorId: "parent-5",
    authorName: "Esther Brown",
    authorEmail: "esther.brown@email.com",
    authorInitials: "EB",
    authorAvatarBg: "bg-amber-50",
    authorAvatarText: "text-amber-700",
    repliesCount: 7,
    status: "Active",
    lastActivity: "Yesterday",
    createdAt: "September 19, 2026 at 2:00 PM",
    openingContent: "Looking for simple hands-on crafts to introduce Bible stories to 2-year-olds.",
    categoryId: "faith-prayer",
  },
];
