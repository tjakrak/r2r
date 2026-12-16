const tokenPattern =
  /"(?:\\.|[^"\\])*"|@[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z0-9_]*|>=|<=|==|!=|&&|\|\||[(),+*/<>!\-]/y;
const functionNamePattern = /^[A-Za-z_][A-Za-z0-9_]*$/;
const comparisonOrLogical = new Set([
  '>',
  '<',
  '>=',
  '<=',
  '==',
  '!=',
  'AND',
  'OR',
  '&&',
  '||',
  '!',
]);
const binaryOperators = new Set(['+', '-', '*', '/', '>', '<', '>=', '<=', '==', '!=']);
const unaryPredecessors = new Set([
  '(',
  ',',
  '+',
  '-',
  '*',
  '/',
  '>',
  '<',
  '>=',
  '<=',
  '==',
  '!=',
  'AND',
  'OR',
  '&&',
  '||',
]);
const inlineLimit = 60;

function tokenize(expression: string): string[] | null {
  const tokens: string[] = [];
  let offset = 0;
  while (offset < expression.length) {
    if (/\s/.test(expression[offset])) {
      offset++;
      continue;
    }
    tokenPattern.lastIndex = offset;
    const match = tokenPattern.exec(expression);
    if (!match) return null;
    tokens.push(match[0]);
    offset = tokenPattern.lastIndex;
  }
  return tokens;
}

function matchingParentheses(tokens: string[]): Map<number, number> | null {
  const opening: number[] = [];
  const closing = new Map<number, number>();
  let unmatchedClosing = false;
  tokens.forEach((token, index) => {
    if (token === '(') opening.push(index);
    if (token === ')') {
      const start = opening.pop();
      if (start === undefined) unmatchedClosing = true;
      else closing.set(start, index);
    }
  });
  if (opening.length || unmatchedClosing) return null;
  return closing;
}

function shouldExpandCall(tokens: string[], open: number, close: number, depth: number): boolean {
  const functionName = tokens[open - 1] || '';
  if (!functionNamePattern.test(functionName)) return false;
  const call = tokens.slice(open - 1, close + 1);
  if (
    tokens
      .slice(open + 1, close)
      .some(
        (token) => token === '(' || token === ')' || comparisonOrLogical.has(token.toUpperCase()),
      )
  )
    return true;
  const approximateWidth =
    call.join('').length +
    call.filter((token) => token === ',').length +
    call.filter((token) => binaryOperators.has(token)).length * 2;
  return approximateWidth + depth * 2 > inlineLimit;
}

function isUnary(token: string, previous: string): boolean {
  return (
    token === '!' ||
    ((token === '+' || token === '-') &&
      (!previous || unaryPredecessors.has(previous.toUpperCase())))
  );
}

function isWord(token: string): boolean {
  return /^[@A-Za-z0-9_".]/.test(token);
}

export function formatExpression(expression: string): string {
  const trimmed = expression.trim();
  const tokens = tokenize(trimmed);
  if (!tokens?.length) return trimmed;
  const pairs = matchingParentheses(tokens);
  if (!pairs) return expression;

  let output = '';
  let depth = 0;
  const frames: { expanded: boolean }[] = [];
  const newline = () => {
    output = `${output.trimEnd()}\n${'  '.repeat(depth)}`;
  };

  tokens.forEach((token, index) => {
    const previous = tokens[index - 1] || '';
    if (token === '(') {
      const expanded = shouldExpandCall(tokens, index, pairs.get(index)!, depth);
      output += '(';
      frames.push({ expanded });
      if (expanded) {
        depth++;
        newline();
      }
    } else if (token === ')') {
      const frame = frames.pop();
      if (frame?.expanded) {
        depth--;
        newline();
        output += ')';
      } else {
        output = output.trimEnd() + ')';
      }
    } else if (token === ',') {
      output = output.trimEnd() + ',';
      if (frames[frames.length - 1]?.expanded) newline();
      else output += ' ';
    } else if (
      token.toUpperCase() === 'AND' ||
      token.toUpperCase() === 'OR' ||
      token === '&&' ||
      token === '||'
    ) {
      newline();
      output += `${token === '&&' || token === '||' ? token : token.toUpperCase()} `;
    } else if (isUnary(token, previous)) {
      output += token;
    } else if (binaryOperators.has(token)) {
      output = `${output.trimEnd()} ${token} `;
    } else {
      if (output && !/[\s(!]$/.test(output) && isWord(token) && isWord(previous)) output += ' ';
      output += token;
    }
  });
  return output.trim();
}
