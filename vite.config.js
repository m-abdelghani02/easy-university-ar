import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({base:'./',build:{rollupOptions:{input:{main:resolve(process.cwd(),'index.html'),anatomy:resolve(process.cwd(),'heart-anatomy.html')}}}});
