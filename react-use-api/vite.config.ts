import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
	plugins: [
		react({ jsxRuntime: 'classic' }),
		dts({
			insertTypesEntry: true,
		}),
	],
	build: {
		outDir: 'lib',
		lib: {
			entry: path.resolve(import.meta.dirname, 'src/index.ts'),
			name: 'react-use-api',
			formats: ['es', 'umd', 'cjs'],
			fileName: (format) =>
				format === 'cjs' ? 'index.cjs' : `index.${format}.js`,
		},
		rollupOptions: {
			external: ['react', 'react-dom', 'axios'],
			output: {
				globals: {
					axios: 'axios',
					react: 'React',
					'react-dom': 'ReactDOM',
				},
			},
		},
	},
});
