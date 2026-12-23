/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        zoom: {
          blue: '#0B5CFF',
          blueHover: '#004EEB',
          orange: '#F26D21',
          orangeHover: '#DC5B12',
          plum: '#6C004E',
          sidebar: '#F7F9FC',
          surface: '#F4F6FA',
          border: '#E4E7EC',
          ink: '#232333',
          muted: '#667085',
          dark: '#1A1A1A',
          tile: '#242424',
          green: '#23D959',
          red: '#E02828',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px rgba(16, 24, 40, 0.06)',
        popover: '0 10px 30px rgba(16, 24, 40, 0.14)',
      },
    },
  },
  plugins: [],
};
