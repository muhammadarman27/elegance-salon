/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Orchid-plum brand scale
        brand: {
          50: '#fbf3f9', 100: '#f6e4f1', 200: '#edc8e1', 300: '#e0a0cb', 400: '#cf6fae',
          500: '#b8478f', 600: '#9a3374', 700: '#7e2a60', 800: '#66244e', 900: '#4f1d3c',
        },
        ink: '#1d1024',       // aubergine-black used for dark surfaces
        brass: '#b8924a',     // single metallic accent
        pearl: '#f6f4f7',     // page background
      },
      fontFamily: {
        display: ['Italiana', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
