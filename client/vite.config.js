// Vite configuration for the QuizArena React client

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  // Enable React and Tailwind CSS plugins
  plugins: [react(), tailwindcss()],
});
