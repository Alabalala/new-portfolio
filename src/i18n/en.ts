export default {
  meta: {
    title: "Álvaro Alarcón | Web & App Developer",
    description:
      "Bilingual web & app developer from Spain: websites, web apps, Telegram bots and automations with React, Next.js, Astro and Python. Studying DAM. 8+ years working remotely, open to remote roles.",
  },
  about: {
    title: "ABOUT ME",
    p1: "I'm a bilingual web & app developer from Talavera de la Reina with 4 years of building things for real clients, and I've been working remotely for 8+ years. I'm also studying a Higher Technical Diploma in Multiplatform App Development (DAM), so Java, databases and desktop and mobile apps are joining the party.",
    p2: "The web is home: I design in Figma, build with React, Next.js and Astro, and I'm just as comfortable looking after a whole fleet of WordPress sites. But I also love what happens behind the scenes: Telegram bots, automations, a desktop app and even a watch face.",
    p3: "I think and design first: my own ideas, my own illustrations, my own Figma files. Then I use AI tools like Claude Code, Codex, ChatGPT and Gemini to move faster, with judgement: I read, test and understand everything I ship. Human creativity first, AI as the boost.",
    p4: "Everything you see on this page, including the illustrations, was designed by me in Figma.",
    certificationsTitle: "CERTIFICATIONS",
    educationTitle: "EDUCATION",
    education: [
      {
        title: "Higher Technical Diploma in Multiplatform App Development (CFGS DAM)",
        place: "IES Ribera del Tajo, Talavera de la Reina",
        date: "2026 - present",
        detail: "Java, databases & SQL, development environments",
      },
      {
        title: "Master's in Translation of Software, Video Games & Multimedia",
        place: "ISTRAD",
        date: "2019 - 2020",
      },
      {
        title: "Study abroad at Occidental College",
        place: "Los Angeles, USA",
        date: "2018 - 2019",
      },
      {
        title: "Studies in Translation & Interpreting",
        place: "Universidad de Salamanca",
        date: "2014 - 2018",
      },
      {
        title: "Erasmus at Bangor University",
        place: "Bangor, United Kingdom",
        date: "2015 - 2016",
      },
      {
        title: "Degree in English Studies",
        place: "Universidad de Salamanca",
        date: "2012 - 2016",
      },
    ],
  },

  experience: {
    title: "EXPERIENCE",
    caseStudy: "Read the case study",
    items: [
      {
        role: "Developer",
        company: "Ulandu (web consultancy)",
        place: "Talavera de la Reina",
        date: "2026 - present",
        bullets: [
          "Look after 50+ client WordPress sites and migrated 60+ sites to managed hosting.",
          "Automated updates (minor ones apply on their own, alerts only on failure) and run staged core, plugin and PHP rollouts with before/after visual checks.",
          "Security and automation: audits, malware scanning, hardening and vulnerability monitoring, plus restic backups, cron health checks, mail monitoring and a site inventory.",
          "Rolled out Cloudflare DNS and Turnstile, build new sites with Astro, and wrote the launch standards and team guidelines.",
        ],
      },
      {
        role: "Developer & Marketing Lead",
        company: "Casco Viejo Bar & Kitchen",
        place: "Talavera de la Reina",
        date: "2025 - present",
        text: "I built and run the restaurant's digital side: website, POS rollout, internal tools, a self-hosted automation hub with Telegram bots, and the marketing.",
        href: "/projects/cascoviejo-en/",
      },
      {
        role: "SAP HCM Belgium Payroll Delivery Senior Associate",
        company: "Strada",
        date: "2025 - present",
        bullets: [
          "Write VBA scripts for Excel and SAP that automate payroll work, build new Excel tools and fix old ones nobody remembers how they work.",
          "Test new implementations before they go live, checking that reports and programmes work as expected.",
          "Run payroll for Belgium in SAP HCM, where accuracy, deadlines and sensitive data are part of every day.",
        ],
      },
      {
        role: "Freelance Web & App Developer",
        company: "Remote",
        date: "2023 - present",
        text: "Websites, web apps and automations for small businesses and individuals: restaurants, a padel racquet and clothing brand, eco-tourism and weddings.",
      },
    ],
    beforeTitle: "BEFORE CODE",
    before: [
      { role: "Copywriter", company: "FREE NOW (remote)", date: "2021 - 2024" },
      { role: "Transcreator", company: "VICE Media Benelux (remote, Amsterdam)", date: "2019 - 2021" },
      {
        role: "Teaching Assistant Professor & Language Advisor",
        company: "Occidental College, Los Angeles",
        date: "2018 - 2019",
      },
    ],
  },

  nav: {
    label: "Sections",
    about: "About",
    experience: "Experience",
    projects: "Projects",
    blog: "Blog",
    contact: "Contact",
    switchLabel: "Cambiar a español",
    currentLang: "Current language:",
  },

  footer: {
    madeBy: "Created with ❤️ by Álvaro Alarcón",
    backToTop: "Back to top",
    privacy: "Privacy",
    legal: "Legal notice",
  },

  intro: {
    title: "LET'S NOT WASTE TIME",
    subtitle: "If you're looking for a dev who knows...",
    punchline: "I'M YOUR GUY!",
    remote: "8+ years working remotely and open to remote roles.",
    ai: "AI for speed, my head and heart for the ideas and the design.",
    pitch:
      "and 4 years shipping real things, design to deploy: websites, web apps, bots, automations, a desktop app and even a smartwatch face.",
    buttons: {
      learnMore: "LEARN MORE",
      contactMe: "CONTACT ME",
      myResume: "VIEW MY CV",
    },
  },

  projects: {
    title: "PROJECTS",
    visitWebsite: "VISIT WEBSITE",
    readBlog: "READ MORE",
    watchDemo: "WATCH DEMO",
  },
  blogs: {
    title: "BLOG",
    readMore: "READ POST",
  },

  contact: {
    title: "CONTACT",
    remote: "8+ years working remotely and open to remote roles.",
    form: {
      name: "Your name",
      placeholderName: "E.g. Álvaro Alarcón",
      email: "Your email",
      placeholderEmail: "E.g. name@domain.com",
      message: "Your message",
      placeholderMessage: "Write here almost as much as you want",
      CTA: "Send",
      privacyNote: "I'll only use your details to reply to you. More in the",
      privacyLink: "privacy policy",
      autoresponse:
        "Hi! Thanks for reaching out. I'll take a look at your message as soon as possible. Have a nice day! Álvaro",
    },
    validation: {
      nameMinLength: "❗Name must be longer than 3 characters.",
      emailInvalid: "❗Invalid email address.",
      messageMinLength: "❗Message must be longer than 10 characters.",
      serverError: "❗We couldn't connect to the server. Please try again later.",
    },
  },
};
