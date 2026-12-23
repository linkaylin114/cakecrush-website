import path from 'path';
import { mergeConfig, UserConfig } from 'vite';
import base from '../vite.config';

const here = (f: string) => path.resolve(import.meta.dirname, f);
// [import, imported by, local file]
const swaps: Array<[RegExp, RegExp, string]> = [
  [/services\/blogStore$/, /./, here('blogStore.ts')],
  [/pages\/AdminPage$/, /App\.tsx$/, here('AdminPage.tsx')],
  [/^firebase\/auth$/, /src[\\/]pages[\\/]AdminPage\.tsx$/, here('portalAuth.ts')],
  [/services\/firestoreSync$/, /src[\\/]pages[\\/]AdminPage\.tsx$/, here('portalData.ts')],
];

// The real app with its blog storage and admin login swapped for local ones
export default mergeConfig((base as unknown as () => UserConfig)(), {
  build: { outDir: here('dist'), emptyOutDir: true },
  plugins: [
    {
      name: 'local-preview',
      enforce: 'pre' as const,
      resolveId: (id: string, importer = '') => swaps.find(([what, by]) => what.test(id) && by.test(importer))?.[2],
    },
  ],
});
