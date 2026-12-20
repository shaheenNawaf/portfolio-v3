export type Category = 'software' | 'marketing' | 'systems';

export interface Project {
  id: string;
  category: Category;
  results?: string;
  deliverables?: string[];
  gallery?: string[];
  title: string;
  date: string;
  role: string;
  color: string;
  tags?: readonly string[];
  description: string;
  media?: { type: 'video' | 'image'; url: string; thumbnail?: string };
  liveUrl?: string;
  repoUrl?: string;
  problem?: string;
  solution?: string;
  impact?: string;
  draft?: boolean;
}

export interface Experience {
  id: string;
  category: Category;
  title: string;
  company: string;
  date: string;
  location: string;
  color: string;
  description: string;
  details: readonly string[];
  gallery?: readonly string[];
  video?: string;
  tech?: readonly string[];
}

export const name = "Shaheen Al Adwani";

/** Calendar booking link (Cal.com / Google Appointments). Empty = no booking; CTAs say "Get in touch". */
const appointmentUrl = "" as string;

/** Conversion funnel copy + booking config */
export const hub = {
  position: "Growth Marketer × Software Engineer",
  subtext:
    "Full-stack engineer and growth operator. Two live SaaS products, $355K+ in campaign volume, 4:1 ROAS, 22K-member communities. Open to full-time roles and select freelance.",
  status: "Open to SWE & MKT roles · Project work",
  /** Plain-text availability shown beside the location (no joke layer). */
  availability: "GMT+8 · Open to remote roles",
  /** Only promise a booking when there is a calendar to book on. */
  ctaPrimary: appointmentUrl ? "Book a call" : "Get in touch",
  submitLabel: appointmentUrl ? "Send & pick a time" : "Send message",
  appointmentUrl,
};

export const contact = {
  email: "contact.shaheenaladwani@gmail.com",
  phone: "+63 917 786 5315",
  location: "Davao, Philippines",
  linkedin: "linkedin.com/in/aladwani",
  github: "github.com/shaheenNawaf",
  profileImage: "/og-image.jpg",
};

export const resumes = {
  software:
    "https://docs.google.com/document/d/1fegmtrlKvyum3vJwKF9Vs8ELC9p7o4DuK4RyrKNJpno/export?format=pdf",
  marketing:
    "https://docs.google.com/document/d/1yOaGJtXkOTe59ygH9QrlcFg2VB70k6qNKo0e-Hc_Aeg/export?format=pdf",
};

/** The two lanes the hero switch and the work strip filter by. */
export const lanes = [
  { id: "software", verb: "build software", short: "Software", hire: "engineering", openTo: "Open to part-time and freelance dev work", resume: resumes.software, resumeLabel: "Software résumé" },
  { id: "marketing", verb: "grow products", short: "Growth", hire: "growth", openTo: "Open to part-time and freelance growth work", resume: resumes.marketing, resumeLabel: "Growth résumé" },
] as const;

/**
 * Work-strip captions, keyed by project id. The CMS title/results are long
 * (made for case studies); the strip wants a name, a few words and one
 * number. `shape` sets the frame: wide = desktop shot, phone = phone shot.
 * Projects missing here fall back to their CMS fields.
 */
export const workStrip: Record<
  string,
  { name: string; what: string; metric: string; year: string; cover?: string; shape?: "wide" | "phone"; icon?: string }
> = {
  "proj-typed": { name: "Typed", what: "Notes, tasks and money", metric: "In testing", year: "2026", shape: "phone", icon: "/icons/typed.svg" },
  "proj-cardforge": { name: "CardForge", what: "Valorant account marketplace", metric: "167 live listings", year: "2026", cover: "/cardforge/storefront.jpg", shape: "wide", icon: "/icons/cardforge.svg" },
  "proj-gymeasy": { name: "GymEasy", what: "SaaS gym management", metric: "67% less front-desk staff", year: "2025", cover: "/gymeasy/member.jpg", shape: "wide", icon: "/icons/gymeasy.svg" },
  "proj-agripinoy": { name: "Agri-Pinoy", what: "RAG chatbot for farmers", metric: "Lead front-end", year: "2026" },
  "proj-staysafe": { name: "StaySafe", what: "Airbnb clone in Flutter", metric: "Full stack", year: "2024" },
  "proj-JCSD": { name: "JCSD", what: "Inventory & HR system", metric: "Full stack", year: "2025" },
  "campaign-rivalry-tribe-main": { name: "Rivalry Tribe", what: "Gated D2C community", metric: "12–16K peak DAU", year: "2021–24", icon: "/logos/rivalry.png" },
  "campaign-kuyanic-ti": { name: "Rivalry × KuyaNic", what: "TI11 watch party", metric: "1,000+ verified users in 5 days", year: "2022", icon: "/logos/rivalry.png" },
  "campaign-rivalry-evergreen": { name: "Tribe Evergreen", what: "KYC & education content", metric: "60% reg-to-KYC conversion", year: "2023–24", icon: "/logos/rivalry.png" },
  "campaign-slamdunk-slips": { name: "Slamdunk Slips", what: "NBA seasonal campaign", metric: "+$7.5K daily profit", year: "2023–24", icon: "/logos/rivalry.png" },
  "campaign-sgc-launch": { name: "Same Game Combos", what: "Feature go-to-market", metric: "+20% MoM volume", year: "Launch", icon: "/logos/rivalry.png" },
  "campaign-rampage-report": { name: "Rampage Report", what: "Weekly Dota 2 show", metric: "+15% market activity", year: "Weekly", icon: "/logos/rivalry.png" },
  "campaign-valentines-parlay": { name: "The Parlay That Got Away", what: "Valentine’s activation", metric: "+$1K daily NGR", year: "2024", icon: "/logos/rivalry.png" },
};

/** Full-bleed brand tiles for the experience rows (public/logos/tiles, 128px). */
export const companyLogos: Record<string, string> = {
  "Content Lab": "/logos/tiles/content-lab.png",
  "Yohoho": "/logos/tiles/yohoho.png",
  "Rivalry.com": "/logos/tiles/rivalry.png",
  "gamatek": "/logos/tiles/gamatek.png",
  "JairoSoft": "/logos/tiles/jairosoft.png",
  "Ateneo de Davao University": "/logos/tiles/addu.png",
};

/** Proof metrics shown in the hero proof band. `num`/`prefix`/`suffix` drive the count-up; `value` is the no-JS fallback. */
export const hubStats = [
  {
    value: "$355K+",
    num: 355,
    prefix: "$",
    suffix: "K+",
    label: "Transaction volume (4 mo)",
    sub: "Grew from $6K/mo to $355K total in just 4 months",
    lane: "mkt",
  },
  {
    value: "22K+",
    num: 22,
    prefix: "",
    suffix: "K+",
    label: "Community members",
    sub: "Acquired and retained, KYC-gated",
    lane: "mkt",
  },
  {
    value: "25+",
    num: 25,
    prefix: "",
    suffix: "+",
    label: "Influencer partners",
    sub: "SEA macro-creators managed end-to-end",
    lane: "mkt",
  },
  {
    value: "4:1",
    num: 4,
    prefix: "",
    suffix: ":1",
    label: "Validated ROAS",
    sub: "Across every creator onboarded",
    lane: "mkt",
  },
  {
    value: "2",
    num: 2,
    prefix: "",
    suffix: "",
    label: "Live SaaS products",
    sub: "In paid beta with real users",
    lane: "sw",
  },
] as const;

export const softwareFit = [
  "Full-stack / product engineering roles",
  "SaaS and internal tools that need shipping owners",
  "Hybrid builder seats (eng + growth adjacency)",
] as const;

export const marketingFit = [
  "Growth, performance, and creator partnerships",
  "SEA market operators who need systems, not just plays",
  "Hybrid seats that pair marketing with product sense",
] as const;

export const trustLogos = [
  { src: "/logos/rivalry.png", alt: "Rivalry" },
  { src: "/logos/yohoho.png", alt: "Yohoho" },
  { src: "/logos/epulze.png", alt: "Epulze" },
  { src: "/logos/ncgc.png", alt: "NCGC" },
  { src: "/logos/content-lab.png", alt: "Content Lab" },
] as const;

/** Categorized skills for the homepage Skills section (ATS-friendly) */
export const skillGroups = {
  engineering: {
    Backend: ["Java", "Spring Boot", "Python", "REST APIs"],
    Frontend: ["Flutter", "Dart", "Riverpod", "Next.js", "TypeScript"],
    "Data & cloud": ["PostgreSQL", "Supabase", "Firebase", "Docker", "AWS"],
  },
  marketing: {
    Growth: ["Influencer Marketing", "Creator Partnerships", "Paid Ads", "Product Growth", "Community Building"],
    Automation: ["Growth Systems", "Automation", "CRM", "n8n"],
    Tools: ["Meta Business Suite", "HubSpot", "Notion", "Airtable", "Google Workspace"],
  },
} as const;

/** Per-experience tech chips shown in the experience timeline */
export const experienceTech: Record<string, readonly string[]> = {
  "exp-gymeasy-dev": ["Spring Boot", "Next.js", "Supabase", "PostgreSQL", "AWS"],
  "exp-jairosoft-intern": ["Bubble.io", "Figma"],
  "exp-addu-cs": ["Flutter", "Python", "Supabase", "Figma"],
  "exp-yohoho-lead": ["HubSpot", "n8n", "Meta Business Suite", "Telegram"],
  "exp-yohoho-influ": ["HubSpot", "n8n", "Meta Business Suite"],
  "exp-rivalry-partnerships": ["Meta Business Suite", "Telegram", "HubSpot"],
  "exp-rivalry-community": ["Meta Business Suite", "Viber", "Notion"],
  "exp-rivalry-campaigns": ["Meta Business Suite", "HubSpot", "Notion"],
};

// NOTE: projects + experiences now live in src/content/projects/*.md and
// src/content/experiences/*.md (editable via /admin). See src/data/content.ts.

export type Stat = (typeof hubStats)[number];

export interface Social {
  id: string;
  label: string;
  /** Shorter label for tight spots (the mobile menu's half-width buttons). */
  shortLabel?: string;
  href: string;
  icon: 'github' | 'linkedin' | 'mail' | 'doc';
  tint: 'gh' | 'li' | 'mail' | 'doc';
  external: boolean;
  popover: { handle: string; network: string; blurb: string };
}

/** Sticker-style link pills. Single source of truth for the sidebar, hero, and footer. */
export const socials: Social[] = [
  {
    id: 'github',
    label: 'GitHub',
    href: `https://${contact.github}`,
    icon: 'github',
    tint: 'gh',
    external: true,
    popover: {
      handle: 'shaheenNawaf',
      network: 'GitHub',
      blurb: 'Flutter, Next.js, and half-finished experiments.',
    },
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: `https://${contact.linkedin}`,
    icon: 'linkedin',
    tint: 'li',
    external: true,
    popover: {
      handle: 'in/aladwani',
      network: 'LinkedIn',
      blurb: 'Full-stack engineer & growth lead · Davao',
    },
  },
  {
    id: 'email',
    label: 'Email',
    href: `mailto:${contact.email}`,
    icon: 'mail',
    tint: 'mail',
    external: false,
    popover: {
      handle: contact.email,
      network: 'Email',
      blurb: 'Replies within 24–48 hours.',
    },
  },
  {
    id: 'resume-swe',
    label: 'Software Eng resume',
    shortLabel: 'Eng resume',
    href: resumes.software,
    icon: 'doc',
    tint: 'doc',
    external: true,
    popover: {
      handle: 'PDF · Google Docs',
      network: 'Resume',
      blurb: 'Engineering track, one page.',
    },
  },
  {
    id: 'resume-mkt',
    label: 'Marketing resume',
    href: resumes.marketing,
    icon: 'doc',
    tint: 'doc',
    external: true,
    popover: {
      handle: 'PDF · Google Docs',
      network: 'Resume',
      blurb: 'Growth track, one page.',
    },
  },
];

/** Dotted-underline phrases that reveal a mono-font joke on hover/focus. */
export const secrets = {
  location: { trigger: contact.location, reveal: 'GMT+8 · probably still shipping' },
  roas: { trigger: '4:1 ROAS', reveal: 'math checked out, barely' },
  present: { trigger: 'Present', reveal: 'still here somehow' },
  status: { trigger: hub.status, reveal: "yes, both. no, I don't sleep much" },
} as const;

/** Blur-crossfade word swaps: `from` rests visible, `to` replaces it on hover. */
export const swaps = {
  position: { from: hub.position, to: 'two jobs, one person' },
} as const;

/** Username for the public-activity heatmap popover. */
export const githubUser = 'shaheenNawaf';
