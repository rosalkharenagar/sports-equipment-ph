/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        maroon: {
          50: '#FDF2F3',
          100: '#FCE5E7',
          200: '#F7C8CC',
          500: '#A1161C',
          600: '#8B1015',
          700: '#650D12',
          800: '#53090E',
          900: '#3D0609',
        },
        cream: {
          50: '#F8F6F4',
          100: '#F1ECE8',
          200: '#E5DDD7',
        },
        phgold: {
          400: '#FFC400',
          500: '#E6B000',
        },
        charcoal: '#252525',
      },
      boxShadow: {
        soft: '0 8px 26px -8px rgba(101, 13, 18, 0.10)',
      },
    },
  },
  plugins: [],
};
