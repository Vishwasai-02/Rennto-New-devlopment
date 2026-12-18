import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const translationsDir = path.resolve(process.cwd(), 'src/utils/translations');

function loadDictionary(fileName, exportName) {
  const filePath = path.join(translationsDir, fileName);
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;

  const module = { exports: {} };
  const context = vm.createContext({
    module,
    exports: module.exports,
  });
  vm.runInContext(transpiled, context, { filename: filePath });
  return module.exports[exportName];
}

const english = loadDictionary('english.ts', 'english');
const targets = {
  telugu: loadDictionary('telugu.ts', 'telugu'),
  hindi: loadDictionary('hindi.ts', 'hindi'),
  tamil: loadDictionary('tamil.ts', 'tamil'),
  kannada: loadDictionary('kannada.ts', 'kannada'),
};

const ALLOWED_ASCII_WORDS = new Set(['rennto']);
const englishKeys = Object.keys(english);
let hasFailure = false;

for (const [langName, dict] of Object.entries(targets)) {
  const missingKeys = englishKeys.filter((key) => !(key in dict));
  const extraKeys = Object.keys(dict).filter((key) => !(key in english));
  const emptyKeys = englishKeys.filter(
    (key) => typeof dict[key] !== 'string' || dict[key].trim().length === 0
  );

  const asciiViolations = [];
  for (const key of englishKeys) {
    const val = dict[key];
    if (typeof val !== 'string') continue;
    const withoutPlaceholders = val.replace(/\{\{[^}]+\}\}/g, '');
    const asciiWords = withoutPlaceholders.match(/[A-Za-z]{2,}/g) || [];
    const disallowed = asciiWords.filter(
      (word) => !ALLOWED_ASCII_WORDS.has(word.toLowerCase())
    );
    if (disallowed.length > 0) {
      asciiViolations.push({ key, disallowed, value: val });
    }
  }

  if (missingKeys.length || extraKeys.length || emptyKeys.length || asciiViolations.length) {
    hasFailure = true;
    console.error(`\n[i18n] Validation failed for ${langName}:`);
    if (missingKeys.length) console.error(`  Missing keys (${missingKeys.length}):`, missingKeys.join(', '));
    if (extraKeys.length) console.error(`  Extra keys (${extraKeys.length}):`, extraKeys.join(', '));
    if (emptyKeys.length) console.error(`  Empty values (${emptyKeys.length}):`, emptyKeys.join(', '));
    if (asciiViolations.length) {
      console.error(`  Untranslated ASCII words (${asciiViolations.length}):`);
      for (const item of asciiViolations.slice(0, 15)) {
        console.error(`    - ${item.key}: [${item.disallowed.join(', ')}] in "${item.value}"`);
      }
    }
  } else {
    console.log(`[i18n] ${langName}: OK (${englishKeys.length} keys verified)`);
  }
}

if (hasFailure) {
  process.exit(1);
}
console.log('\n[i18n] All 5 language dictionaries are complete and verified.');
