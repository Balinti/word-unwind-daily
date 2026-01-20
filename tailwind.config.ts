import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        calm: {
          50: '#f7f8fc',
          100: '#eef0f9',
          200: '#dde1f2',
          300: '#c4cae8',
          400: '#a4acda',
          500: '#8890ca',
          600: '#7075b5',
          700: '#5d5f9a',
          800: '#4d4f7c',
          900: '#424466',
          950: '#2a2b3f',
        },
        night: {
          50: '#f6f6f9',
          100: '#ededf1',
          200: '#d8d8e1',
          300: '#b6b6c6',
          400: '#8f90a6',
          500: '#71728c',
          600: '#5b5c73',
          700: '#4a4b5e',
          800: '#40414f',
          900: '#383844',
          950: '#1a1a22',
        }
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
export default config;
