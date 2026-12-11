export default function SkillLogo({ id }) {
  switch (id) {
    case 'react':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#087EA4" />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke="#087EA4"
            strokeWidth="1.4"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke="#087EA4"
            strokeWidth="1.4"
            transform="rotate(60 12 12)"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke="#087EA4"
            strokeWidth="1.4"
            transform="rotate(120 12 12)"
          />
        </svg>
      )

    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="#3178C6" />
          <path
            d="M7.5 11.5H12.5M10 11.5V18M14.5 16.8C14.9 17.5 15.6 17.9 16.5 17.9C17.5 17.9 18.2 17.3 18.2 16.5C18.2 15.7 17.5 15.3 16.4 14.9C15.3 14.5 14.6 14 14.6 13.1C14.6 12.1 15.4 11.4 16.5 11.4C17.3 11.4 17.9 11.7 18.3 12.3"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'javascript':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="#EAB308" />
          <path
            d="M11 11.5V16.4C11 17.5 10.3 18.1 9.3 18.1C8.6 18.1 8.1 17.8 7.8 17.3M14.2 17C14.6 17.7 15.3 18.1 16.2 18.1C17.3 18.1 18 17.5 18 16.6C18 15.7 17.3 15.3 16.2 14.9C15.2 14.5 14.5 14.1 14.5 13.2C14.5 12.3 15.2 11.6 16.2 11.6C17 11.6 17.6 11.9 18 12.5"
            stroke="#1A1917"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'html5':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 3.5H20L18.5 18.5L12 20.5L5.5 18.5L4 3.5Z"
            stroke="#1A1917"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M16 7.5H8L8.4 11.5H15.5L15 15.8L12 16.7L9 15.8L8.8 13.8"
            stroke="#262E23"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'css3':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 3.5H20L18.5 18.5L12 20.5L5.5 18.5L4 3.5Z"
            fill="#2563EB"
          />
          <path
            d="M8 7.5H16L15.6 11.5H9.2M15.4 11.5L15 15.8L12 16.7L9 15.8L8.8 14"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'nextjs':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#1A1917" />
          <path
            d="M8.5 16V8L16.5 18.2M15.5 8V13"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'tailwind':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 10.5C7.8 7.8 9.4 6.5 11.8 6.5C15.2 6.5 15.6 9 17.2 9.4C18.3 9.7 19.3 9.3 20 8.3C19.2 11 17.6 12.3 15.2 12.3C11.8 12.3 11.4 9.8 9.8 9.4C8.7 9.1 7.7 9.5 7 10.5ZM4 15.5C4.8 12.8 6.4 11.5 8.8 11.5C12.2 11.5 12.6 14 14.2 14.4C15.3 14.7 16.3 14.3 17 13.3C16.2 16 14.6 17.3 12.2 17.3C8.8 17.3 8.4 14.8 6.8 14.4C5.7 14.1 4.7 14.5 4 15.5Z"
            fill="#0284C7"
          />
        </svg>
      )

    case 'vite':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20.5 5.2L12.4 19.8C12.2 20.1 11.8 20.1 11.6 19.8L3.5 5.2C3.3 4.8 3.6 4.4 4 4.5L12 6.2L20 4.5C20.4 4.4 20.7 4.8 20.5 5.2Z"
            stroke="#1A1917"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M14.2 4.5L10.4 11.2H13.4L11.6 16.2"
            stroke="#0284C7"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'nodejs':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
            fill="#2E7D32"
          />
          <path
            d="M9.5 14.5V9.5L14.5 14.5V9.5"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'python':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.5C8.8 3.5 9 4.9 9 6.2V8.2H14.5V9.2H6.8C4.9 9.2 3.8 10.6 3.8 12.8C3.8 15 4.8 16.4 6.8 16.4H8.4V14.1C8.4 12.2 9.8 10.8 11.8 10.8H15.2C16.6 10.8 17.5 9.8 17.5 8.4V6.2C17.5 4.5 15.8 3.5 12 3.5Z"
            fill="#306998"
          />
          <path
            d="M12 20.5C15.2 20.5 15 19.1 15 17.8V15.8H9.5V14.8H17.2C19.1 14.8 20.2 13.4 20.2 11.2C20.2 9 19.2 7.6 17.2 7.6H15.6V9.9C15.6 11.8 14.2 13.2 12.2 13.2H8.8C7.4 13.2 6.5 14.2 6.5 15.6V17.8C6.5 19.5 8.2 20.5 12 20.5Z"
            fill="#D4A017"
          />
          <circle cx="10.2" cy="5.8" r="0.8" fill="#FFFFFF" />
          <circle cx="13.8" cy="18.2" r="0.8" fill="#FFFFFF" />
        </svg>
      )

    case 'express':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="2.5"
            y="4"
            width="19"
            height="16"
            rx="3"
            stroke="#1A1917"
            strokeWidth="1.5"
          />
          <path
            d="M6.5 14.5C6.5 11.5 8.5 9.5 10.2 11.5L6.5 13.5M13.5 9.5L17.5 14.5M17.5 9.5L13.5 14.5"
            stroke="#1A1917"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'postgresql':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <ellipse
            cx="12"
            cy="6.5"
            rx="7"
            ry="3"
            stroke="#336791"
            strokeWidth="1.6"
          />
          <path
            d="M5 6.5V17.5C5 19.1 8.1 20.5 12 20.5C15.9 20.5 19 19.1 19 17.5V6.5M5 12C5 13.6 8.1 15 12 15C15.9 15 19 13.6 19 12"
            stroke="#336791"
            strokeWidth="1.6"
          />
        </svg>
      )

    case 'mongodb':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.8C12 2.8 17 7.6 17 13.1C17 16.8 14.4 19.2 12 20.4C9.6 19.2 7 16.8 7 13.1C7 7.6 12 2.8 12 2.8Z"
            fill="#15803D"
          />
          <path
            d="M12 6V21.5"
            stroke="#E4E4E7"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      )

    case 'fastapi':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#0D9488" />
          <path
            d="M13 6.5L8.5 13H12L11 17.5L15.5 11H12L13 6.5Z"
            fill="#FFFFFF"
          />
        </svg>
      )

    case 'rest':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M8.5 8L4.5 12L8.5 16M15.5 8L19.5 12L15.5 16M13 6.5L11 17.5"
            stroke="#262E23"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'redis':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4.5L20 8.5L12 12.5L4 8.5L12 4.5Z"
            fill="#B91C1C"
          />
          <path
            d="M4 12.5L12 16.5L20 12.5M4 16L12 20L20 16"
            stroke="#B91C1C"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'git':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.2L20.8 12L12 20.8L3.2 12L12 3.2Z"
            stroke="#1A1917"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="10" cy="10" r="1.4" fill="#1A1917" />
          <circle cx="14.5" cy="14.5" r="1.4" fill="#1A1917" />
          <circle cx="10" cy="15.5" r="1.4" fill="#1A1917" />
          <path
            d="M10 11.4V14.1M11 11L13.5 13.5"
            stroke="#1A1917"
            strokeWidth="1.4"
          />
        </svg>
      )

    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="#1A1917" aria-hidden="true">
          <path d="M12 2.5A9.5 9.5 0 0 0 9 21c.48.08.65-.2.65-.46v-1.6C7 19.5 6.44 17.7 6.44 17.7a2.55 2.55 0 0 0-1.08-1.4c-.86-.6.07-.58.07-.58a2 2 0 0 1 1.46.98 2.04 2.04 0 0 0 2.77.8 2.04 2.04 0 0 1 .6-1.28c-2.1-.24-4.32-1.05-4.32-4.67a3.66 3.66 0 0 1 .98-2.55 3.4 3.4 0 0 1 .1-2.52s.8-.25 2.6.97a9.1 9.1 0 0 1 4.76 0c1.8-1.22 2.6-.97 2.6-.97.52 1.3.2 2.28.1 2.52a3.66 3.66 0 0 1 .97 2.55c0 3.63-2.22 4.43-4.34 4.66a2.27 2.27 0 0 1 .66 1.76v2.6c0 .26.17.55.66.46A9.5 9.5 0 0 0 12 2.5Z" />
        </svg>
      )

    case 'docker':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3.5 13.5H19.8C19.5 17 16.5 19 12 19C7.5 19 4 17 3.5 13.5Z"
            fill="#0284C7"
          />
          <rect x="6" y="10" width="2.6" height="2.4" fill="#0284C7" />
          <rect x="9.5" y="10" width="2.6" height="2.4" fill="#0284C7" />
          <rect x="13" y="10" width="2.6" height="2.4" fill="#0284C7" />
          <rect x="9.5" y="7" width="2.6" height="2.4" fill="#0284C7" />
          <rect x="13" y="7" width="2.6" height="2.4" fill="#0284C7" />
        </svg>
      )

    case 'vscode':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M17.5 3.5L8.5 12L17.5 20.5L20.5 19V5L17.5 3.5Z"
            fill="#0284C7"
          />
          <path
            d="M17.5 3.5L5.5 15L3.5 14L17.5 3.5ZM17.5 20.5L5.5 9L3.5 10L17.5 20.5Z"
            fill="#2563EB"
          />
        </svg>
      )

    case 'figma':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="7"
            y="3"
            width="5"
            height="6"
            rx="2.5"
            stroke="#1A1917"
            strokeWidth="1.5"
          />
          <rect
            x="12"
            y="3"
            width="5"
            height="6"
            rx="2.5"
            stroke="#1A1917"
            strokeWidth="1.5"
          />
          <rect
            x="7"
            y="9"
            width="5"
            height="6"
            rx="2.5"
            stroke="#1A1917"
            strokeWidth="1.5"
          />
          <circle
            cx="14.5"
            cy="12"
            r="2.5"
            stroke="#0284C7"
            strokeWidth="1.5"
          />
          <path
            d="M7 17.5C7 16.1 8.1 15 9.5 15H12V18C12 19.4 10.9 20.5 9.5 20.5C8.1 20.5 7 19.4 7 18V17.5Z"
            stroke="#15803D"
            strokeWidth="1.5"
          />
        </svg>
      )

    case 'postman':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#1A1917" strokeWidth="1.6" />
          <path
            d="M9 15L15 9M15 9H10.5M15 9V13.5"
            stroke="#262E23"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'linux':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M8.5 9.5C8.5 6.5 10 4 12 4C14 4 15.5 6.5 15.5 9.5C15.5 11.5 17 13.5 17 16C17 18.2 14.8 19.8 12 19.8C9.2 19.8 7 18.2 7 16C7 13.5 8.5 11.5 8.5 9.5Z"
            stroke="#1A1917"
            strokeWidth="1.6"
          />
          <circle cx="10.8" cy="8.5" r="0.8" fill="#1A1917" />
          <circle cx="13.2" cy="8.5" r="0.8" fill="#1A1917" />
          <path
            d="M10.5 10.5L12 11.5L13.5 10.5"
            stroke="#D4A017"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'playwright':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4.5 6.5C7 5.5 9.8 5.5 12 6.5V15.5C12 17.5 10.3 19 8.2 19C6.1 19 4.5 17.5 4.5 15.5V6.5Z"
            stroke="#15803D"
            strokeWidth="1.6"
          />
          <path
            d="M12 7.5C14.2 6.5 17 6.5 19.5 7.5V15.5C19.5 17.5 17.8 19 15.8 19C13.8 19 12 17.5 12 15.5V7.5Z"
            stroke="#262E23"
            strokeWidth="1.6"
          />
        </svg>
      )

    case 'n8n':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="5.5" cy="12" r="2.2" stroke="#1A1917" strokeWidth="1.5" />
          <circle cx="12" cy="7.5" r="2.2" stroke="#262E23" strokeWidth="1.5" />
          <circle cx="12" cy="16.5" r="2.2" stroke="#262E23" strokeWidth="1.5" />
          <circle cx="18.5" cy="12" r="2.2" stroke="#1A1917" strokeWidth="1.5" />
          <path
            d="M7.5 10.8L10 8.8M7.5 13.2L10 15.2M14 8.8L16.5 10.8M14 15.2L16.5 13.2"
            stroke="#1A1917"
            strokeWidth="1.4"
          />
        </svg>
      )

    case 'zapier':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.5V20.5M3.5 12H20.5M6 6L18 18M18 6L6 18"
            stroke="#262E23"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" stroke="#262E23" strokeWidth="1.5" />
        </svg>
      )

    case 'make':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="4"
            y="5"
            width="4.5"
            height="14"
            rx="1.5"
            fill="#1A1917"
          />
          <rect
            x="10"
            y="5"
            width="4.5"
            height="14"
            rx="1.5"
            fill="#262E23"
          />
          <rect
            x="16"
            y="5"
            width="4.5"
            height="14"
            rx="1.5"
            stroke="#1A1917"
            strokeWidth="1.5"
          />
        </svg>
      )

    case 'gh-actions':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#2563EB" strokeWidth="1.6" />
          <path
            d="M10 8.5L16 12L10 15.5V8.5Z"
            fill="#2563EB"
          />
        </svg>
      )

    case 'webhooks':
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="6.5" r="2.5" stroke="#1A1917" strokeWidth="1.6" />
          <circle cx="7" cy="16.5" r="2.5" stroke="#1A1917" strokeWidth="1.6" />
          <circle cx="17" cy="16.5" r="2.5" stroke="#1A1917" strokeWidth="1.6" />
          <path
            d="M10.8 8.7L8.2 14.3M13.2 8.7L15.8 14.3M9.5 16.5H14.5"
            stroke="#262E23"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      )

    case 'cron':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="#1A1917" strokeWidth="1.6" />
          <path
            d="M12 7.5V12L15.2 13.8"
            stroke="#262E23"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
  }
}
