import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';

const root = new URL('../', import.meta.url).pathname.replace(/^\/(.:)/, '$1');
const files = [
  'src/styles/features/home/fantasyTheme.css',
  'src/styles/features/home/characterSheetPolish.css'
];
const visualProperty = /^(?:color|background(?:-.+)?|border(?:-.+)?|box-shadow|font(?:-.+)?|letter-spacing|text-transform)$/;
const write = process.argv.includes('--write');
let total = 0;

for (const file of files) {
  const path = resolve(root, file);
  const source = readFileSync(path, 'utf8');
  const ast = postcss.parse(source, { from: path });
  let changed = 0;
  ast.walkDecls((declaration) => {
    if (!declaration.important || !visualProperty.test(declaration.prop)) return;
    declaration.important = false;
    changed += 1;
  });
  total += changed;
  if (write && changed) writeFileSync(path, ast.toString());
  console.log(`${file}: ${changed} override visivi${write ? ' normalizzati' : ''}`);
}

console.log(`Totale: ${total}`);
