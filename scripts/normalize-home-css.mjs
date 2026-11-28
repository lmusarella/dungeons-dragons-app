import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';

const root = new URL('../', import.meta.url).pathname.replace(/^\/(.:)/, '$1');
const homeStyleFiles = (directory) => readdirSync(resolve(root, directory), { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
  .map((entry) => `${directory}/${entry.name}`)
  .sort();
const files = [
  ...homeStyleFiles('src/styles/features/home/theme'),
  ...homeStyleFiles('src/styles/features/home/polish')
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
