import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

import { scriptPlugin } from './scripts/script-plugin.ts';

// Tests sans interface (npm test), comme CV Studio. Les tests de mise en page, dans la vraie
// fenêtre, sont à part (test-ui/, npm run test:layout). Electron est remplacé par de quoi charger
// les modules du processus principal (test/stubs/electron.ts).
export default defineConfig({
  plugins: [scriptPlugin()],
  resolve: {
    alias: { electron: fileURLToPath(new URL('./test/stubs/electron.ts', import.meta.url)) },
  },
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
  },
});
