import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  // server: {
  //   host: '0.0.0.0',
  // },
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Large, stable, used everywhere - good cache candidates
          'mui-vendor': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          'aws-vendor': ['aws-amplify', '@aws-amplify/auth'],
          // Large, route-specific - lazy loaded with pages
          'charts-vendor': ['recharts'],
          'codemirror-vendor': ['@uiw/react-codemirror', '@codemirror/lang-json'],
        },
      },
    },
  },
});
