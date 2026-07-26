/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Laura Design System Tokens
        laura: {
          black: '#000000',
          velvet: '#050505',
          dark: '#0a0a0a',
          silver: '#999999',
          mist: '#666666',
          white: '#ffffff',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
      },
      letterSpacing: {
        'laura-hero': '0.25em',
        'laura-caps': '0.2em',
        'laura-mono': '0.15em',
      },
      borderRadius: {
        'none': '0px',
        'pill': '9999px',
      }
    },
  },
  plugins: [],
}
