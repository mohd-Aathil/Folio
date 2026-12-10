import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F5EFE5',
        cream: '#FBF8F2',
        beige: '#EEE5D9',
        charcoal: '#40372F',
        muted: '#8B7D6E',
        brown: '#80664F',
        sage: '#76816A',
        rose: '#C39A88',
        sand: '#E6DBCD',
        ink: '#332C26',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
        hand: ['Caveat', 'cursive'],
        'hand-natural': ['Caveat', 'cursive'],
        'hand-cursive': ['"Shadows Into Light"', 'cursive'],
        'hand-neat': ['"Patrick Hand"', 'cursive'],
        'hand-casual': ['"Indie Flower"', 'cursive'],
        'hand-vintage': ['"Kalam"', 'cursive'],
        'hand-minimal': ['"Architects Daughter"', 'cursive'],
        'hand-marker': ['"Permanent Marker"', 'cursive'],
        'hand-calligraphy': ['"La Belle Aurore"', 'cursive'],
      },
      boxShadow: {
        page: '0 1px 2px rgba(64,55,47,0.06), 0 18px 40px -18px rgba(64,55,47,0.35)',
        'page-turn': '0 30px 60px -30px rgba(64,55,47,0.45)',
        soft: '0 1px 2px rgba(64,55,47,0.05), 0 8px 24px -12px rgba(64,55,47,0.18)',
        notebook: '0 2px 4px rgba(64,55,47,0.08), 0 26px 60px -24px rgba(64,55,47,0.4)',
      },
      borderRadius: {
        folio: '10px',
      },
      transitionTimingFunction: {
        paper: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
      keyframes: {
        'fade-rise': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { opacity: '0.45' },
          '50%': { opacity: '1' },
          '100%': { opacity: '0.45' },
        },
      },
      animation: {
        'fade-rise': 'fade-rise 380ms cubic-bezier(0.22,0.61,0.36,1) both',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
