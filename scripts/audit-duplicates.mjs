import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'acorn';
import { full } from 'acorn-walk';

const root = new URL('../', import.meta.url).pathname.replace(/^\/(.:)/, '$1');
const sourceRoot = join(root, 'src');
const minimumLength = Number(process.argv.find((arg) => arg.startsWith('--min='))?.split('=')[1]) || 120;

function collectFiles(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? collectFiles(path) : path.endsWith('.js') ? [path] : [];
  });
}

function normalizedBody(source, node) {
  return source.slice(node.body.start, node.body.end)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const groups = new Map();
for (const path of collectFiles(sourceRoot)) {
  const source = readFileSync(path, 'utf8');
  const ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  full(ast, (node) => {
    if (!['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type) || !node.body) return;
    const body = normalizedBody(source, node);
    if (body.length < minimumLength) return;
    const hash = createHash('sha1').update(body).digest('hex');
    const entries = groups.get(hash) || [];
    entries.push({
      file: relative(root, path).replaceAll('\\', '/'),
      line: node.loc.start.line,
      name: node.id?.name || '<callback>',
      length: body.length
    });
    groups.set(hash, entries);
  });
}

const duplicates = [...groups.values()]
  .filter((entries) => new Set(entries.map((entry) => entry.file)).size > 1)
  .sort((a, b) => b[0].length - a[0].length);

if (!duplicates.length) {
  console.log(`Nessun corpo funzione duplicato tra file (soglia ${minimumLength} caratteri).`);
} else {
  duplicates.forEach((entries) => {
    console.log(`\nDuplicazione esatta (${entries[0].length} caratteri):`);
    entries.forEach((entry) => console.log(`  ${entry.file}:${entry.line} ${entry.name}`));
  });
}
