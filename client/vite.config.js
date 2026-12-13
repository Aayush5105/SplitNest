import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// While developing, any request to /api is forwarded to our Express server on port 5000.
// So the React code can just call "/api/..." without writing the full address.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:5000' },
  },
});
