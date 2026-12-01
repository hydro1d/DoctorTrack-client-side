import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F6F8FC',
        surface: '#FFFFFF',
        subtle: '#F8FAFC',
        'row-hover': '#F8FAFC',
        border: '#E2E8F0',
        hairline: '#F1F5F9',
        brand: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          soft: '#EFF6FF',
        },
        clinical: {
          DEFAULT: '#0D9488',
          soft: '#F0FDFA',
        },
        indigo: {
          DEFAULT: '#4F46E5',
          soft: '#EEF2FF',
        },
        ink: {
          DEFAULT: '#0F172A',
          body: '#334155',
          muted: '#64748B',
        },
        status: {
          amberBg: '#FFFBEB',
          amberText: '#D97706',
          emeraldBg: '#ECFDF5',
          emeraldText: '#059669',
          roseBg: '#FFF1F2',
          roseText: '#E11D48',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 4px 16px rgba(37, 99, 235, 0.08)',
        elevated:
          '0 12px 32px -4px rgba(15, 23, 42, 0.12), 0 4px 12px -2px rgba(15, 23, 42, 0.05)',
        cta: '0 1px 2px rgba(37, 99, 235, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
      },
    },
  },
  plugins: [],
};

export default config;
