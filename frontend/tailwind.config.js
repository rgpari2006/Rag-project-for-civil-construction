/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          500: '#1b365d', // Navy primary
          600: '#15294a',
          700: '#10203a',
          800: '#0c172a',
          900: '#060c16',
        },
        construction: {
          50: '#fff7ed',
          100: '#ffedd5',
          500: '#f97316', // Construction orange
          600: '#ea580c',
          700: '#c2410c',
        },
        sage: {
          50: '#f0fdf4',
          500: '#22c55e', // Subtle green accent
          600: '#16a34a',
        }
      }
    },
  },
  plugins: [],
}
