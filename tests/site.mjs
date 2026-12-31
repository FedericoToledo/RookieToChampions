import path from 'node:path'
export async function visit(page,routePath='/'){
 // Servir el build desde disco con el enrutador de Playwright. Sin depender de un puerto TCP.
 await page.route('http://127.0.0.1:5173/**',route=>{
 const file=new URL(route.request().url()).pathname
 if(file==='/api/account')return route.fulfill({json:{google:''}})
 const target=path.resolve('dist','.'+((file==='/'||file==='/dev/graphics-showcase')?'/index.html':file))
 return target.startsWith(path.resolve('dist')+path.sep)?route.fulfill({path:target}):route.abort()
 })
 await page.goto('http://127.0.0.1:5173'+routePath,{waitUntil:'networkidle'})
}