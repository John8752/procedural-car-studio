import { build, transform } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { pack } from './src/pack.js';

const read = (file) => readFile(file, 'utf8');
const art = pack();
const binary = Buffer.from(art).toString('base64');
const bundle = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  metafile: true,
  target: 'es2020',
  format: 'iife',
  legalComments: 'inline',
  plugins: [
    {
      name: 'bake-art',
      setup(ctx) {
        ctx.onLoad({ filter: /[\\/]pack\.js$/ }, () => ({
          contents:
            'export function pack(){return Uint8Array.from(atob("' + binary + '"),c=>c.charCodeAt(0))}',
        }));
      },
    },
  ],
});
if (Object.keys(bundle.metafile.inputs).some((k) => k.endsWith('/recipes.js')))
  throw Error('Raw art bundled');
const face = await readFile('src/display.woff2');
const css = await transform(await read('src/style.css'), { loader: 'css', minify: true });
const code = bundle.outputFiles[0].text;
const compressed = gzipSync(code, { level: 9 });
const loader = `(async()=>{
  try{
    const bytes=Uint8Array.from(atob("${compressed.toString('base64')}"),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const js=document.createElement('script');
    js.textContent=await new Response(stream).text();
    document.body.append(js);
    js.remove();
  }catch(error){
    console.error(error);
    document.getElementById("loading").textContent="无法解压本地程序，请使用新版 Chrome、Edge 或 Firefox 打开。";
  }
})();`;
const html = (await read('src/page.html.in'))
  .replace('/* STYLE */', () => css.code.replace('FONT_DATA', face.toString('base64')))
  .replace('/* BUNDLE */', () => loader);
const licenses = await Promise.all(['node_modules/three/LICENSE', 'src/OFL.txt'].map(read));
const page = html + '\n<!--\n' + licenses.join('\n') + '\n-->\n';
await mkdir('dist', { recursive: true });
// Keep the double-click entry and the original distribution path identical.
await writeFile('index.html', page);
await writeFile('dist/index.html', page);
console.table({
  art: art.length,
  font: face.length,
  js: Buffer.byteLength(code),
  gzipJS: compressed.length,
  html: Buffer.byteLength(page),
  gzipHTML: gzipSync(page, { level: 9 }).length,
});
