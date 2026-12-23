// [NFR-12-y][WP-144] Finds, in a UI spec (e2e/ui/*.spec.ts), every place that measures the page
// without waiting for it to settle: a size, a place or a computed style read, a bounding box, an axe
// scan, or a wait for animations of the spec's own. Each goes through e2e/ui/test.ts instead
// (`measure()`, `measureAll()`, `boxOf()`, `pageWidth()`, `contrastOk()`, `scan()`, `settled()`),
// which wait until nothing is moving first; a test of a movement itself says so with
// `whileMoving()`. scripts/ui-measure.test.mjs runs this over every spec.
import ts from 'typescript';

/** What a script run in the page reads when it measures. */
export const READS =
  /\b(scrollWidth|scrollHeight|clientWidth|clientHeight|offsetWidth|offsetHeight|getBoundingClientRect|getClientRects|getComputedStyle|elementFromPoint)\b/;

const INSTEAD = {
  evaluate: 'measure(target, fn, arg)',
  evaluateAll: 'measureAll(locator, fn, arg)',
  boundingBox: 'boxOf(locator)',
};

/**
 * The unsettled measurements in a spec's source: `{ line, what, instead, node }` each. A script
 * passed by name (`page.evaluate(floors, …)`) counts as measuring: what it reads can't be seen here.
 */
export function unsettled(source, fileName = 'spec.ts') {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const found = [];
  const add = (node, what, instead, extra = {}) =>
    found.push({
      line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1,
      what,
      instead,
      node,
      ...extra,
    });
  const visit = (node) => {
    if (ts.isNewExpression(node) && node.expression.getText(file) === 'AxeBuilder') {
      add(node, 'new AxeBuilder', 'contrastOk(page) or scan(page, (axe) => …)');
    } else if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const name = node.expression.name.text;
      const [first] = node.arguments;
      if (name === 'getAnimations') {
        add(node, 'getAnimations()', 'settled(page)');
      } else if (name === 'boundingBox') {
        add(node, '.boundingBox()', INSTEAD.boundingBox, { method: name });
      } else if (
        (name === 'evaluate' || name === 'evaluateAll') &&
        first &&
        (!(ts.isArrowFunction(first) || ts.isFunctionExpression(first)) ||
          READS.test(first.getText(file)))
      ) {
        add(node, `.${name}() that measures`, INSTEAD[name], { method: name });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}
