/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lab: {
          950: '#071326',
          900: '#0b1e3b',
          800: '#122c54',
          700: '#1a3f75',
          600: '#21559e',
          500: '#2b6ec7',
          100: '#e6f0fb',
          50: '#f3f7fd',
        },
      },
    },
  },
  plugins: [],
};
