import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import postcss from 'postcss';

const root = new URL('../', import.meta.url).pathname.replace(/^\/(.:)/, '$1');
const stylesRoot = join(root, 'src/styles');
const diversityProperties = [
  'font-size',
  'font-family',
  'border-radius',
  'gap',
  'padding',
  'grid-template-columns',
  'box-shadow',
  'min-height'
];

function walk(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.css') ? [path] : [];
  });
}

const files = walk(stylesRoot);
const values = new Map(diversityProperties.map((property) => [property, new Map()]));
const signatures = new Map();
const fileStats = [];
let totalRules = 0;
let totalDeclarations = 0;
let mediaQueries = 0;
let importantDeclarations = 0;

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const ast = postcss.parse(source, { from: file });
  let rules = 0;
  let declarations = 0;

  ast.walkAtRules('media', () => { mediaQueries += 1; });
  ast.walkRules((rule) => {
    rules += 1;
    const signature = [];
    rule.walkDecls((declaration) => {
      declarations += 1;
      if (declaration.important) importantDeclarations += 1;
      signature.push(`${declaration.prop}:${declaration.value}`);
      const propertyValues = values.get(declaration.prop);
      if (propertyValues) propertyValues.set(declaration.value, (propertyValues.get(declaration.value) || 0) + 1);
    });
    if (!signature.length) return;
    const key = signature.sort().join(';');
    signatures.set(key, (signatures.get(key) || 0) + 1);
  });

  totalRules += rules;
  totalDeclarations += declarations;
  fileStats.push({ file: relative(root, file).replaceAll('\\', '/'), lines: source.split(/\r?\n/).length, rules, declarations });
}

const repeatedBlocks = [...signatures.values()].filter((count) => count > 1);
console.log('=== CSS system ===');
console.log(`Stylesheets: ${files.length}`);
console.log(`Rules: ${totalRules}`);
console.log(`Declarations: ${totalDeclarations}`);
console.log(`Media queries: ${mediaQueries}`);
console.log(`!important: ${importantDeclarations}`);
console.log(`Repeated declaration blocks: ${repeatedBlocks.length} (${repeatedBlocks.reduce((sum, count) => sum + count, 0)} occurrences)`);

console.log('\n=== Largest stylesheets ===');
fileStats.sort((left, right) => right.lines - left.lines).slice(0, 8).forEach(({ file, lines, rules, declarations }) => {
  console.log(`${file.padEnd(58)} ${String(lines).padStart(6)} lines  ${String(rules).padStart(5)} rules  ${String(declarations).padStart(6)} declarations`);
});

console.log('\n=== Value diversity ===');
for (const [property, propertyValues] of values) {
  const common = [...propertyValues].sort((left, right) => right[1] - left[1]).slice(0, 5)
    .map(([value, count]) => `${value} (${count})`).join(', ');
  console.log(`${property.padEnd(24)} ${String(propertyValues.size).padStart(4)} distinct  ${common}`);
}
