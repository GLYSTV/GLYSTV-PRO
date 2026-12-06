// Revisa que los <script> de index.html no tengan errores de sintaxis ANTES de publicar o compilar.
// Un error aquí deja la app congelada en la pantalla de intro (y la interfaz se publica a todos los celulares).
// Uso: node tools/check-ui.mjs index.html
import fs from 'node:fs';
import vm from 'node:vm';

const file = process.argv[2] || 'index.html';
const html = fs.readFileSync(file, 'utf8');
const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let m, n = 0, bad = 0;
while ((m = re.exec(html))) {
  const attrs = m[1];
  if (/\bsrc\s*=/.test(attrs)) continue;
  const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [])[1];
  if (type && !/^(text|application)\/(javascript|ecmascript)$/i.test(type)) continue;
  n++;
  const startLine = html.slice(0, m.index).split('\n').length; // línea de la etiqueta <script>
  try {
    new vm.Script(m[2], { filename: file });
  } catch (e) {
    bad++;
    const inner = /:(\d+)/.exec((e.stack || '').split('\n')[0]);
    const line = inner ? startLine + Number(inner[1]) - 1 : startLine;
    console.error(`::error file=${file},line=${line}::Error de sintaxis en <script>: ${e.message} (aprox. línea ${line} de ${file})`);
  }
}
if (bad) { console.error(`${bad} script(s) con errores de sintaxis. No se continúa.`); process.exit(1); }
console.log(`OK: ${n} scripts de ${file} sin errores de sintaxis.`);
