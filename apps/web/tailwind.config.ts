import type { Config } from 'tailwindcss';

export default {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        border: 'var(--border)',
        navy: {
          DEFAULT: '#0B1F3A',
          50: '#E8EDF4',
          100: '#C5D4E4',
          800: '#0F2847',
          900: '#0B1F3A',
        },
        wa: {
          DEFAULT: '#25D366',
          dark: '#128C7E',
          forest: '#075E54',
          soft: '#E8F8EE',
        },
        emerald: {
          DEFAULT: '#25D366',
          50: '#E8F8EE',
          100: '#C8F0D6',
          500: '#25D366',
          600: '#1EBE57',
          700: '#128C7E',
        },
        gray: {
          soft: '#F4F7F5',
          muted: '#5B6B73',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        xl: 'calc(var(--radius) + 4px)',
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
