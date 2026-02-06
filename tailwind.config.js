/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        puzzle: {
          primary: '#22c55e', // Green for our robot!
          secondary: '#16a34a',
        }
      }
    },
  },
  plugins: [],
}
