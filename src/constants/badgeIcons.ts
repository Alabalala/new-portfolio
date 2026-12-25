import {
  siAstro, siClaude, siCloudflare, siContentful, siElectron, siFigma, siFirebase, siFramer, siGit, siGooglesearchconsole, siGsap, siHomeassistant, siJavascript, siLinux, siModelcontextprotocol, siNextdotjs, siNodedotjs, siPwa, siPython, siReact, siReactquery, siResend, siSanity, siShadcnui, siSqlite, siSupabase, siSvg, siTailwindcss, siTelegram, siTrae, siTypescript, siVitest, siWordpress, siYaml, siZigbee,
  type SimpleIcon,
} from "simple-icons";

// Brand logo shown next to a badge's name, keyed by the exact badge text.
export const BADGE_ICONS: Record<string, SimpleIcon> = {
  TypeScript: siTypescript, JavaScript: siJavascript, React: siReact,
  "Next.js": siNextdotjs, Astro: siAstro, "Node.js": siNodedotjs, Python: siPython,
  WordPress: siWordpress, Supabase: siSupabase, Cloudflare: siCloudflare,
  Linux: siLinux, Git: siGit, Figma: siFigma, GSAP: siGsap,
  "Claude API": siClaude, MCP: siModelcontextprotocol, Contentful: siContentful,
  Electron: siElectron, Firebase: siFirebase, "Framer Motion": siFramer,
  "Google Search Console": siGooglesearchconsole, "Home Assistant": siHomeassistant,
  PWA: siPwa, Resend: siResend, SQLite: siSqlite, SVG: siSvg,
  Sanity: siSanity, "Sanity Studio": siSanity, Tailwind: siTailwindcss,
  "TanStack Query": siReactquery, "Telegram Bot API": siTelegram, Trae: siTrae,
  Vitest: siVitest, YAML: siYaml, Zigbee: siZigbee, "shadcn/ui": siShadcnui,
};
