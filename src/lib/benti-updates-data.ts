// ─── Benti Updates (Blog CMS) Data & Interfaces ──────────────────────────────

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: "emerald" | "amber" | "blue" | "rose" | "purple" | "indigo";
  postCount: number;
  createdAt: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  bio: string;
  postCount: number;
  createdAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  featuredImage: string;
  excerpt: string;
  body: string;
  categoryId: string;
  categoryName: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorRole: string;
  status: "Published" | "Draft" | "Scheduled";
  publishedAt: string;
  scheduledDate?: string;
  readTime: string;
  tags: string[];
  views: number;
  createdAt: string;
}

// ─── Initial Categories ───────────────────────────────────────────────────────

export const INITIAL_BLOG_CATEGORIES: BlogCategory[] = [
  {
    id: "cat-1",
    name: "Early Learning & Play",
    slug: "early-learning-play",
    description: "Milestones, cognitive games, sensory exploration, and interactive learning for little minds.",
    color: "emerald",
    postCount: 1,
    createdAt: "2026-08-10",
  },
  {
    id: "cat-2",
    name: "Faith & Character",
    slug: "faith-character",
    description: "Bedtime devotions, scripture memory routines, family prayer, and godly values at home.",
    color: "amber",
    postCount: 1,
    createdAt: "2026-08-12",
  },
  {
    id: "cat-3",
    name: "Parenting & Family Life",
    slug: "parenting-family-life",
    description: "Practical parent wisdom, positive discipline, emotional connection, and work-life harmony.",
    color: "blue",
    postCount: 2,
    createdAt: "2026-08-15",
  },
  {
    id: "cat-4",
    name: "Health & Nutrition",
    slug: "health-nutrition",
    description: "Pediatric wellness tips, healthy meal prep for toddlers, bedtime hygiene, and sleep habits.",
    color: "rose",
    postCount: 1,
    createdAt: "2026-08-20",
  },
  {
    id: "cat-5",
    name: "Creative Arts & Crafts",
    slug: "creative-arts-crafts",
    description: "DIY weekend activities, finger painting, music appreciation, and creative storytelling.",
    color: "purple",
    postCount: 1,
    createdAt: "2026-08-25",
  },
];

// ─── Initial Authors ──────────────────────────────────────────────────────────

export const INITIAL_BLOG_AUTHORS: BlogAuthor[] = [
  {
    id: "author-1",
    name: "Dr. Sarah Williams",
    email: "dr.sarah@bentlabkids.com",
    role: "Child Psychologist & Parenting Lead",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
    bio: "Passionate about cognitive development in early childhood, empathetic discipline, and joyful parent-child connections.",
    postCount: 3,
    createdAt: "2026-07-01",
  },
  {
    id: "author-2",
    name: "Pastor David Okafor",
    email: "david.o@bentlabkids.com",
    role: "Family Faith Director",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
    bio: "Equipping young families to weave scripture, gentle prayers, and gratitude into everyday home life.",
    postCount: 1,
    createdAt: "2026-07-15",
  },
  {
    id: "author-3",
    name: "Nurse Grace Adeyemi",
    email: "grace.a@bentlabkids.com",
    role: "Pediatric Wellness Consultant",
    avatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&auto=format&fit=crop&q=80",
    bio: "Registered pediatric nurse helping parents navigate toddler nutrition, sound sleep, and developmental milestones.",
    postCount: 1,
    createdAt: "2026-08-01",
  },
  {
    id: "author-4",
    name: "Benti Editorial Team",
    email: "editorial@bentlabkids.com",
    role: "Bentlab Kids Staff Writer",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
    bio: "Curating uplifting stories, fun seasonal printables, and creative family projects for the Bentlab community.",
    postCount: 1,
    createdAt: "2026-08-10",
  },
];

// ─── Initial Blog Posts ───────────────────────────────────────────────────────

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: "post-1",
    title: "Fostering Early Imagination Through Sensory Play & Storytelling",
    slug: "fostering-early-imagination-sensory-play",
    featuredImage: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=1000&auto=format&fit=crop&q=80",
    excerpt: "Discover how everyday household textures and shared stories ignite creative thinking and neural pathways in children aged 2-6.",
    body: `Childhood imagination is not just charming playtime make-believe—it is the neurological foundation for future problem-solving, emotional regulation, and abstract thinking.

### Why Sensory Play Matters
When a toddler squishes playdough, splashes in warm water, or sorts dried beans by color, their brain builds thousands of new synaptic bridges every second. Sensory exploration bridges what children feel with the words they use to describe the world.

### 3 Simple Ways to Spark Imagination at Home:
1. **The Mystery Box**: Place 3 different objects (a pinecone, a soft scarf, a wooden block) into a small shoebox. Let your child reach in without looking and guess the texture!
2. **Interactive Story Prompts**: While reading before bedtime, pause before turning the page and ask: *"What do you think our little hero should do next?"*
3. **Cardboard Kingdom**: Don't discard packaging boxes! With child-safe crayons and a little tape, a plain cardboard box becomes a spaceship, a castle, or Noah's ark.

> "Children learn as they play. Most importantly, in play children learn how to learn." — O. Fred Donaldson

Encourage curiosity over perfection, and remember that messy play is frequently where the deepest learning takes place.`,
    categoryId: "cat-1",
    categoryName: "Early Learning & Play",
    authorId: "author-1",
    authorName: "Dr. Sarah Williams",
    authorAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
    authorRole: "Child Psychologist & Parenting Lead",
    status: "Published",
    publishedAt: "Oct 02, 2026",
    readTime: "4 min read",
    tags: ["Sensory Play", "Early Learning", "Toddlers", "Creativity"],
    views: 342,
    createdAt: "2026-10-02",
  },
  {
    id: "post-2",
    title: "Nighttime Gratitude: 5 Sweet Bedtime Routines for Little Hearts",
    slug: "nighttime-gratitude-bedtime-routines-little-hearts",
    featuredImage: "https://images.unsplash.com/photo-1544717305-2782549b5136?w=1000&auto=format&fit=crop&q=80",
    excerpt: "Transform frantic bedtime resistance into peaceful moments of spiritual bonding with simple 3-minute gratitude habits.",
    body: `Bedtime in a lively household can often feel like a marathon of water cups, missing pajamas, and pleas for just one more cartoon. Yet bedtime also presents the most fertile soil for planting seeds of peace and thankfulness.

### The Power of Evening Reflections
When children wind down, their subconscious processes the security and love they felt during the day. Ending the evening with gratitude anchors their minds in peace and helps alleviate nighttime fears.

### 5 Routines to Try Tonight:
1. **The Three Blessings Question**: Ask: *"What are three sweet things God gave us today?"* Even funny answers like *"my warm socks"* or *"banana pancakes"* build a thankful heart.
2. **Bedside Whisper Prayer**: Speak a short 30-second blessing over your child: *"Lord, bless and keep [Child's Name]. May they rest in Your love tonight and wake up with joy."*
3. **Soft Praise Lullabies**: Put away screens 45 minutes before sleep and play gentle, instrumental worship melodies or praise lullabies.
4. **Thank-You Hugs**: Have your child give a hug to siblings or family members with a specific *"Thank you for..."*
5. **The Pillow Talk Minute**: Spend 60 seconds listening quietly to anything on their mind without correcting or rushing them.

Consistency matters more than length. Even two quiet minutes of prayer together leaves an imprint that lasts a lifetime.`,
    categoryId: "cat-2",
    categoryName: "Faith & Character",
    authorId: "author-2",
    authorName: "Pastor David Okafor",
    authorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
    authorRole: "Family Faith Director",
    status: "Published",
    publishedAt: "Sep 28, 2026",
    readTime: "3 min read",
    tags: ["Bedtime Prayers", "Faith at Home", "Gratitude", "Peace"],
    views: 518,
    createdAt: "2026-09-28",
  },
  {
    id: "post-3",
    title: "Nutrition Hacks for Picky Toddlers: Colors, Shapes & Smiles",
    slug: "nutrition-hacks-picky-toddlers-colors-shapes",
    featuredImage: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1000&auto=format&fit=crop&q=80",
    excerpt: "Struggling with veggies at the dinner table? Pediatric nurse Grace shares gentle techniques to make wholesome foods inviting without tears.",
    body: `Every parent has faced the toddler culinary standoff: the pursed lips, the dramatic plate push, or the proclamation that anything green is inedible. 

First, take heart—picky eating is a completely normal developmental phase as toddlers test autonomy and new textures!

### Strategies That Truly Work:
* **The Rainbow Plate**: Turn lunch into a game where every color is a superpower. Orange carrots give eagle eyes; green spinach gives superhero muscles!
* **Cookie-Cutter Magic**: Cutting sandwiches, melon slices, or cucumbers into stars, hearts, or animal shapes makes them instantly approachable.
* **Dip It!**: Toddlers love autonomy. Offering small ramekins of yogurt dip, hummus, or mild fruit puree gives them tactile control over their food.
* **Involve Them in the Kitchen**: When a 3-year-old washes cherry tomatoes or tears lettuce leaves with their own hands, they are five times more likely to taste the finished salad!

Avoid turning mealtimes into negotiations. Offer wholesome options calmly, let them choose how much they eat, and celebrate the small wins.`,
    categoryId: "cat-4",
    categoryName: "Health & Nutrition",
    authorId: "author-3",
    authorName: "Nurse Grace Adeyemi",
    authorAvatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&auto=format&fit=crop&q=80",
    authorRole: "Pediatric Wellness Consultant",
    status: "Published",
    publishedAt: "Sep 22, 2026",
    readTime: "5 min read",
    tags: ["Nutrition", "Toddler Meals", "Health", "Picky Eaters"],
    views: 420,
    createdAt: "2026-09-22",
  },
  {
    id: "post-4",
    title: "The Power of Positive Words: Speaking Life Over Your Child Every Morning",
    slug: "power-of-positive-words-speaking-life-morning",
    featuredImage: "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?w=1000&auto=format&fit=crop&q=80",
    excerpt: "Children absorb the atmosphere we create at dawn. Learn how intentional morning declarations set an enduring foundation of safety.",
    body: `The first fifteen minutes of a child's morning set the tone for their whole day. Rushing out the door with frantic barking of orders breeds tension, while a calm, spoken blessing fosters confidence and joy.

### What Children Hear vs. What They Internalize
When we speak words of affirmation, we are actively shaping our child's internal monologue. In a world full of performance pressures, home must be the harbor of unconditional acceptance.

### 4 Morning Affirmations to Say Together:
1. *"You are dearly loved by God and by our family."*
2. *"You are brave, kind, and ready to learn new things today."*
3. *"Mistakes help our brains grow bigger and stronger."*
4. *"Your smile brings sunshine into our home."*

Try whispering an encouraging word as your child wakes up before asking them to brush their teeth or get dressed. Watch how their countenance changes!`,
    categoryId: "cat-3",
    categoryName: "Parenting & Family Life",
    authorId: "author-1",
    authorName: "Dr. Sarah Williams",
    authorAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
    authorRole: "Child Psychologist & Parenting Lead",
    status: "Published",
    publishedAt: "Sep 15, 2026",
    readTime: "3 min read",
    tags: ["Parenting", "Affirmations", "Morning Routine", "Emotional Health"],
    views: 610,
    createdAt: "2026-09-15",
  },
  {
    id: "post-5",
    title: "Weekend DIY: Crafting Noah's Ark with Recycled Cardboard",
    slug: "weekend-diy-crafting-noahs-ark-recycled-cardboard",
    featuredImage: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=1000&auto=format&fit=crop&q=80",
    excerpt: "A fun, low-cost weekend project the entire family can do together while retelling the story of God's promise and faithfulness.",
    body: `Turn recycled packaging into an interactive biblical adventure! This weekend DIY project is tailored for little hands with adult guidance.

### Materials You Will Need:
* 1 medium rectangular delivery cardboard box
* Non-toxic paints or crayons (brown, blue, rainbow hues)
* Child-safe glue or double-sided tape
* Pair of scissors (adult use)
* Toy plastic animals or paper cutouts

### Step-by-Step Guide:
1. **Shape the Hull**: Cut off the top flaps of the box. Notch the front and rear ends to create the pointed bow and stern of an ark.
2. **Paint the Rainbow**: On a curved strip of leftover cardboard, paint a radiant rainbow and tape it arching over the top deck.
3. **Animal Boarding Time**: Have your little ones match pairs of toy animals and parade them two-by-two into the ark.
4. **Story Connection**: Re-read Genesis 9:13 together and remind your children that God's rainbow is an everlasting sign of His love and faithfulness!`,
    categoryId: "cat-5",
    categoryName: "Creative Arts & Crafts",
    authorId: "author-4",
    authorName: "Benti Editorial Team",
    authorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
    authorRole: "Bentlab Kids Staff Writer",
    status: "Draft",
    publishedAt: "Oct 10, 2026",
    readTime: "4 min read",
    tags: ["DIY Crafts", "Bible Stories", "Weekend Fun", "Ark"],
    views: 0,
    createdAt: "2026-10-04",
  },
  {
    id: "post-6",
    title: "Navigating Screen Time: Finding the Healthy Digital Balance",
    slug: "navigating-screen-time-healthy-digital-balance",
    featuredImage: "https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?w=1000&auto=format&fit=crop&q=80",
    excerpt: "Pediatric guidelines, healthy device boundaries, and actionable alternatives to replace passive screen gazing with active exploration.",
    body: `Screens are ubiquitous, and modern parenting requires intentional wisdom rather than extreme panic or unchecked indulgence.

### Quality Over Just Quantity
Not all screen time is equal. Co-viewing an edifying Christian animation or engaging with interactive educational phonics games is vastly different from endless passive video reels.

### 3 Family Tech Boundaries:
* **Screen-Free Zones**: Keep dining tables and children's bedrooms completely device-free.
* **The 1-Hour Buffer**: Power down all glowing screens at least 60 minutes before bedtime to allow natural melatonin production.
* **The "Outside First" Rule**: Encourage at least 45 minutes of fresh-air movement and physical play before tablet permissions are granted.

When screens are treated as occasional tools rather than babysitters, children thrive both intellectually and emotionally.`,
    categoryId: "cat-3",
    categoryName: "Parenting & Family Life",
    authorId: "author-1",
    authorName: "Dr. Sarah Williams",
    authorAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
    authorRole: "Child Psychologist & Parenting Lead",
    status: "Scheduled",
    publishedAt: "Oct 12, 2026",
    scheduledDate: "2026-10-12",
    readTime: "5 min read",
    tags: ["Digital Health", "Screen Time", "Parenting Tips", "Wellness"],
    views: 0,
    createdAt: "2026-10-05",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
}
