import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-sans)', 'system-ui', 'sans-serif'], display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'] },
      colors: {
        ink: { 950: '#0b1020', 900: '#111833', 800: '#1a2347', 700: '#2a3566', 500: '#5b6593', 400: '#8890b5', 300: '#b4bad6', 200: '#dde0ef', 100: '#eef0f8', 50: '#f6f7fc' },
        brand: { 700: '#4338ca', 600: '#4f46e5', 500: '#6366f1', 400: '#818cf8', 100: '#e0e7ff', 50: '#eef2ff' },
      },
      boxShadow: { card: '0 1px 2px rgba(16,24,64,.06), 0 1px 3px rgba(16,24,64,.08)', lift: '0 10px 30px -10px rgba(30,27,75,.35)' },
    },
  },
  plugins: [],
} satisfies Config;
