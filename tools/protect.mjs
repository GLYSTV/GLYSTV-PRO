// Protege index.html antes de empaquetarlo en el APK:
// el HTML real se guarda cifrado (XOR con clave aleatoria por compilación + base64) y un cargador mínimo lo
// descifra en memoria al arrancar. Así, al abrir el APK como ZIP ya no se ve el código legible.
// Uso: node tools/protect.mjs www/index.html
import fs from 'node:fs';
import crypto from 'node:crypto';

const file = process.argv[2];
if (!file || !fs.existsSync(file)) { console.error('Uso: node tools/protect.mjs <index.html>'); process.exit(1); }

const html = fs.readFileSync(file);
const UIV = /^\d+$/.test(process.env.UIV || '') ? process.env.UIV : '0';
const BUILD = /^\d+$/.test(process.env.BUILD_NUMBER || '') ? process.env.BUILD_NUMBER : '0';
if (html.includes('data-glystv-protected')) { console.log('Ya estaba protegido.'); process.exit(0); }

const key = crypto.randomBytes(48);
const out = Buffer.alloc(html.length);
for (let i = 0; i < html.length; i++) out[i] = html[i] ^ key[i % key.length];

const chunks = out.toString('base64').match(/.{1,4000}/g).map(c => JSON.stringify(c)).join(',\n');
const loader = `<!doctype html>
<html data-glystv-protected="1"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000"><title>GLYSTV-PRO</title>
<style>html,body{margin:0;background:#000000}</style></head><body>
<script>
(function(){
var D=[${chunks}].join(""),K=${JSON.stringify(key.toString('base64'))};
function b(s){var r=atob(s),u=new Uint8Array(r.length);for(var i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u}
var UV=${UIV},BN=${BUILD},ls=null;
try{ls=window.localStorage}catch(e){}
function g(k){try{return ls.getItem(k)}catch(e){return null}}
function s(k,v){try{ls.setItem(k,v)}catch(e){}}
function r(k){try{ls.removeItem(k)}catch(e){}}
if(BN&&!window.__GLYSTV_BUILD)window.__GLYSTV_BUILD=BN;
var h=null;
try{
  // Solo el cargador del APK decide si usa una interfaz descargada; el de la interfaz descargada (ya en uso) no repite esa lógica.
  if(!window.__GLYSTV_OTA){
    // g_try sigue en 1 solo si la interfaz descargada NO terminó de arrancar (la app lo borra al arrancar bien): se descarta y se marca como mala.
    if(g("g_try")==="1"){try{var bd=JSON.parse(g("g_ui")||"null");if(bd&&bd.v)s("g_bad",String(bd.v))}catch(e){}r("g_ui");r("g_try")}
    var c=JSON.parse(g("g_ui")||"null");
    if(c&&c.v>UV&&typeof c.html==="string"&&c.html.indexOf("data-glystv-protected")>0){s("g_try","1");window.__GLYSTV_OTA=1;h=c.html}
  }
}catch(e){}
if(h===null){
var x=b(D),y=b(K);for(var i=0;i<x.length;i++)x[i]^=y[i%y.length];
h=new TextDecoder("utf-8").decode(x);x=y=D=K=null;
}
document.open();document.write(h);document.close();
})();
</script></body></html>
`;
fs.writeFileSync(file, loader);
console.log(`Protegido: ${html.length} -> ${Buffer.byteLength(loader)} bytes`);
