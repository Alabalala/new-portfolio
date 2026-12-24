// @ts-check
import { defineConfig } from "astro/config";

import tailwindcss from "@tailwindcss/vite";

import vercel from "@astrojs/vercel";

import mdx from "@astrojs/mdx";

import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: "https://www.alvaroalarcon.com",
  output: "static",

  vite: {
    plugins: [tailwindcss()],
  },

  markdown: {
    shikiConfig: { theme: "github-dark-high-contrast" },
    smartypants: false,
  },

  i18n: {
    locales: ["es", "en"],
    defaultLocale: "en",
  },

  adapter: vercel(),
  integrations: [
    mdx(),
    sitemap({
      i18n: { defaultLocale: "en", locales: { en: "en", es: "es" } },
      filter: (page) => !/\/(thanks|privacy|privacidad|legal|aviso-legal)\/?$/.test(page),
    }),
  ],
});