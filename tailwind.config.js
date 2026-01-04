/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark monochromatic theme
        dark: {
          bg: '#0a0a0a',
          card: '#141414',
          border: '#262626',
          hover: '#1f1f1f',
        },
        accent: {
          primary: '#ffffff',    // White
          secondary: '#a3a3a3',  // Gray
          muted: '#525252',      // Muted gray
          success: '#22c55e',    // Green
          warning: '#eab308',    // Yellow
          danger: '#dc2626',     // Red
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
