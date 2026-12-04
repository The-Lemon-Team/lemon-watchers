const rawPreset = require('@lemon/themes/tailwind');
const lemonPreset = rawPreset.default || rawPreset;

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [lemonPreset],
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
