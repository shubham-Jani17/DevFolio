import heroDeveloperImg from '../../assets/hero-developer.png'

export const HERO_DEFAULTS = {
  name: 'Shubham Jani',
  titleLine1: 'software designer',
  titleLine2: '& developer.',
  subtitle:
    "Hi I'm Shubham Jani - A Software Designer & Developer turning real-world problems from concept to code into future-ready solutions.",
  ctaLabel: 'See My Works →',
  ctaHref: '#projects',
  resumeLabel: '',
  resumeUrl: '',
  portraitSrc: heroDeveloperImg,
  portraitAlt: 'Developer working at a minimalist desk with laptop and pegboard',
  socialLinks: [
    {
      id: 'linkedin',
      label: 'LinkedIn',
      platform: 'linkedin',
      url: 'https://www.linkedin.com',
      visible: true,
    },
    {
      id: 'mail',
      label: 'Mail',
      platform: 'mail',
      url: '#contact',
      visible: true,
    },
    {
      id: 'github',
      label: 'GitHub',
      platform: 'github',
      url: 'https://github.com',
      visible: true,
    },
  ],
}

export const ABOUT_DEFAULTS = {
  heading: 'About',
  educationHeading: 'Academic Progression',
  portraitSrc: heroDeveloperImg,
  portraitAlt: 'Shubham Jani working at a minimalist desk',
  bioParagraphs: [],
}


export const CONTACT_DEFAULTS = {
  eyebrow: 'Get in Touch',
  heading: 'Say hey.',
  copyParagraphs: [
    'Not sure where to start?',
    "Tell me about the product you're building, the challenge you're looking to solve, and your ideal timeline.",
    'I read every message personally and respond with clear, thoughtful next steps—thanks in advance for making it a good one.',
  ],
  email: '',
  availability: '',
  location: '',
}

export const SETTINGS_DEFAULTS = {
  general: {
    siteTitle: 'shubham-portfolio',
    ownerName: 'Shubham Jani',
    footerText: 'Shubham Jani',
  },
  appearance: {
    bg: '#f4f4f5',
    surface: '#ffffff',
    border: '#e4e4e7',
    ink: '#1a1917',
    accent: '#262e23',
    fontFamily:
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  adminAppearance: {
    compactMode: false,
    accent: '#262e23',
  },
  layout: {
    sections: [
      { id: 'hero', label: 'Hero', visible: true },
      { id: 'about', label: 'About & Academic', visible: true },
      { id: 'career', label: 'Career', visible: true },
      { id: 'projects', label: 'Projects', visible: true },
      { id: 'skills', label: 'Skills & Workflows', visible: true },
      { id: 'contact', label: 'Contact', visible: true },
    ],
  },
  animations: {
    reducedMotion: 'user',
  },
  seo: {
    metaTitle: 'shubham-portfolio',
    metaDescription: '',
    faviconUrl: '/favicon.svg',
  },
}
