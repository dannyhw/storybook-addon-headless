import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/client.ts', 'src/preview-adapter.ts', 'src/preset.ts', 'src/server.ts', 'src/transport.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  target: 'es2020',
  external: [/^storybook(\/.*)?$/, 'valibot', 'tmcp', /^@tmcp\//],
});
