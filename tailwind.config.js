/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#0F8EC7',
          secondary: '#0AA699',
          light: '#E8F5FB',
        },
        risk: {
          low: '#FCD34D',
          high: '#F87171',
        },
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        card: '0 12px 30px rgba(12, 49, 88, 0.08)',
      },
    },
  },
  plugins: [],
};
