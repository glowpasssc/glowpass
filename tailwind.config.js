/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // GlowPass color system
        glow: {
          50:  '#FDF6F6',
          100: '#F9EDED',
          200: '#F2D9D9',
          300: '#E8C0C0',
          400: '#D9A5A5',
          500: '#C4A0A0',
          600: '#A87A7A',
          700: '#8B5E5E',
          800: '#6B4242',
          900: '#4A2C2C',
        },
        rose: {
          50:  '#FFF5F5',
          100: '#FFE4E4',
          200: '#FFCDCD',
          300: '#FFA8A8',
          400: '#FF7979',
          500: '#FF5252',
          600: '#E53E3E',
          700: '#C53030',
        },
        muted: '#9E8A8A',
        border: '#EDD9D9',
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'glow-sm': '0 2px 8px rgba(196, 160, 160, 0.15)',
        'glow-md': '0 4px 16px rgba(196, 160, 160, 0.25)',
        'glow-lg': '0 8px 32px rgba(196, 160, 160, 0.35)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'bounce-subtle': 'bounceSub 0.4s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        bounceSub: {
          '0%': { transform: 'scale(0.8)' },
          '60%': { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
