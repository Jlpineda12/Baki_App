import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://baki-s1a4.onrender.com',
  vite: {
    plugins: [tailwindcss()],
  },
});
