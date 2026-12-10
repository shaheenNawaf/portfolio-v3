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

/** Flagship projects rendered as always-open case studies at the top of the work grid, in display order. */
export const showcaseProjectIds: readonly string[] = [
  "proj-cardforge",
  "campaign-rivalry-tribe-main",
  "proj-gymeasy",
  "campaign-kuyanic-ti",
];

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
