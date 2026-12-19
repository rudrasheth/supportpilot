import { defineConfig } from 'vite';

// Library mode → one self-contained IIFE file. The CSS is imported as a string (`?inline`) and
// injected into the shadow root, so a business adds exactly one <script> tag and nothing else.
export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.js',
      name: 'SupportPilotWidget',
      formats: ['iife'],
      fileName: () => 'widget.js',
    },
    target: 'es2020',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
  },
});
