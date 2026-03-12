/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        audit: {
          bg: '#0f1117',
          surface: '#1a1d27',
          border: '#2d3148',
          accent: '#6366f1',
        },
      },
    },
  },
  plugins: [],
};
