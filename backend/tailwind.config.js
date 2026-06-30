/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 母婴行业主题色彩
        primary: {
          50: '#FFF7F9',
          100: '#FFE8EF',
          200: '#FFD1DD',
          300: '#FFA8C0',
          400: '#FF7AA3',
          500: '#FF4D86',
          600: '#FF2469',
          700: '#E6004F',
          800: '#B80040',
          900: '#8A0031',
        },
        secondary: {
          50: '#F0F9F0',
          100: '#E1F5E1',
          200: '#C3EBC3',
          300: '#A5E2A5',
          400: '#87D987',
          500: '#69D069',
          600: '#52B552',
          700: '#3F9A3F',
          800: '#307F30',
          900: '#216421',
        },
        accent: {
          50: '#FFF9F0',
          100: '#FFF0E0',
          200: '#FFE1C1',
          300: '#FFD2A1',
          400: '#FFC382',
          500: '#FFB463',
          600: '#FFA543',
          700: '#E68E36',
          800: '#CC7729',
          900: '#B3601C',
        },
        neutral: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-in': 'slideIn 0.3s ease-in-out',
        'bounce-in': 'bounceIn 0.4s ease-in-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '70%': { transform: 'scale(1.05)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      boxShadow: {
        'soft': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        'medium': '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)',
        'hard': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
}

