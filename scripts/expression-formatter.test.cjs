const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const typescript = require('typescript');

const source = fs.readFileSync(
  path.join(__dirname, '../frontend/src/expressionFormatter.ts'),
  'utf8',
);
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
}).outputText;
const formatterModule = { exports: {} };
new Function('module', 'exports', compiled)(formatterModule, formatterModule.exports);
const { formatExpression } = formatterModule.exports;

test('keeps short arithmetic calls inline', () => {
  assert.equal(formatExpression('MAX(@a-3,5,@c+5)'), 'MAX(@a - 3, 5, @c + 5)');
  assert.equal(formatExpression('MAX(-3,+5)'), 'MAX(-3, +5)');
  assert.equal(formatExpression('IF(@flag,3,0)'), 'IF(@flag, 3, 0)');
});

test('expands complex calls but keeps simple nested calls inline', () => {
  assert.equal(formatExpression('IF(@x>1,MAX(@a,5),0)'), 'IF(\n  @x > 1,\n  MAX(@a, 5),\n  0\n)');
  assert.equal(
    formatExpression('IF(@flag,IF(@other,1,2),0)'),
    'IF(\n  @flag,\n  IF(@other, 1, 2),\n  0\n)',
  );
});

test('expands a call longer than 60 characters', () => {
  assert.equal(
    formatExpression(
      'MAX(@a_very_long_parameter_name_1234567890,@another_long_parameter_name_1234567890)',
    ),
    'MAX(\n  @a_very_long_parameter_name_1234567890,\n  @another_long_parameter_name_1234567890\n)',
  );
});

test('keeps quoted text intact and does not drop unknown characters', () => {
  assert.equal(formatExpression('CONCAT("a,b",@code)'), 'CONCAT("a,b", @code)');
  assert.equal(formatExpression('MAX([@a,5])'), 'MAX([@a,5])');
  assert.equal(formatExpression('MAX(@a,5'), 'MAX(@a,5');
});

test('formatting is idempotent', () => {
  const once = formatExpression('IF(@x>1,MAX(@a,5),0)');
  assert.equal(formatExpression(once), once);
});
