import {defineConfig} from 'vite'
export default defineConfig({
 server:{host:'127.0.0.1',fs:{deny:['**/.env*','**/.git/**','**/v0/**','**/*.{pem,crt}']},watch:{ignored:['**/v0/**','**/checks/**','**/player/**','**/*.crdownload']}},
 esbuild:{jsx:'automatic'},optimizeDeps:{entries:['index.html']},
 build:{rollupOptions:{input:["index.html","lab.html"],output:{manualChunks:{three:['three']}}}}
})