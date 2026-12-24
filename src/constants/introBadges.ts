import {
  siAstro, siCloudflare, siFigma, siGit, siGsap, siLinux, siNextdotjs, siNodedotjs,
  siPython, siReact, siSupabase, siTypescript, siWordpress, type SimpleIcon,
} from "simple-icons";

type Skill = { name: string; icon?: SimpleIcon };

// Skills with a brand logo show only the logo on phones (name kept for screen readers).
export const INTRO_SKILL_GROUPS: { badges: Skill[] }[] = [
  {
    badges: [
      { name: "TypeScript", icon: siTypescript }, { name: "React", icon: siReact },
      { name: "Next.js", icon: siNextdotjs }, { name: "Astro", icon: siAstro },
      { name: "Node.js", icon: siNodedotjs }, { name: "Python", icon: siPython }, { name: "SQL" },
    ],
  },
  {
    badges: [
      { name: "WordPress", icon: siWordpress }, { name: "Supabase", icon: siSupabase },
      { name: "Cloudflare", icon: siCloudflare }, { name: "Linux", icon: siLinux },
      { name: "Git", icon: siGit }, { name: "Automation" },
    ],
  },
  {
    badges: [
      { name: "Figma", icon: siFigma }, { name: "GSAP", icon: siGsap }, { name: "UX" },
      { name: "SEO" }, { name: "Copywriting" }, { name: "Agile" },
    ],
  },
];
