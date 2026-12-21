import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

export type MenuPage = { id: string; name: string; path: string };

const SOURCE = path.resolve(
  import.meta.dirname,
  "../../src/widgets/sidebar/model/sidebar.data.tsx",
);

type RawItem = Record<string, string | boolean>;

function readProps(node: ts.ObjectLiteralExpression): RawItem {
  const item: RawItem = {};
  for (const prop of node.properties) {
    if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name)) continue;
    const value = prop.initializer;
    if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) {
      item[prop.name.text] = value.text;
    } else if (value.kind === ts.SyntaxKind.TrueKeyword) {
      item[prop.name.text] = true;
    }
  }
  return item;
}

/**
 * 왼쪽 메뉴(sidebar.data.tsx 의 `sidebarData`)에 실제로 걸린 화면 목록.
 * 파일을 import 하지 않고 구문만 읽는다 — 아이콘(svg?react)은 Node 에서 불러올 수 없다.
 * 주석으로 뺀 묶음(예: `// ...monitoring`)은 구문에 없으니 자연히 빠진다.
 */
function readMenuPages(): MenuPage[] {
  const text = readFileSync(SOURCE, "utf8");
  const source = ts.createSourceFile(SOURCE, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const arrays = new Map<string, ts.ArrayLiteralExpression>();
  source.forEachChild((node) => {
    if (!ts.isVariableStatement(node)) return;
    for (const decl of node.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.initializer && ts.isArrayLiteralExpression(decl.initializer)) {
        arrays.set(decl.name.text, decl.initializer);
      }
    }
  });

  const root = arrays.get("sidebarData");
  if (!root) throw new Error(`sidebarData 를 찾지 못했습니다: ${SOURCE}`);

  const items: RawItem[] = [];
  const collect = (list: ts.ArrayLiteralExpression) => {
    for (const el of list.elements) {
      if (ts.isSpreadElement(el) && ts.isIdentifier(el.expression)) {
        const ref = arrays.get(el.expression.text);
        if (!ref) throw new Error(`sidebarData 의 ...${el.expression.text} 를 찾지 못했습니다`);
        collect(ref);
      } else if (ts.isObjectLiteralExpression(el)) {
        items.push(readProps(el));
      }
    }
  };
  collect(root);

  // 묶음(expandable)은 화면이 아니다. 같은 화면이 두 메뉴에 걸려 있으면 한 번만
  const seen = new Set<string>();
  const pages: MenuPage[] = [];
  for (const item of items) {
    if (item.expandable || typeof item.path !== "string" || !item.path) continue;
    if (seen.has(item.path)) continue;
    seen.add(item.path);
    pages.push({ id: String(item.id), name: String(item.name), path: item.path });
  }
  return pages;
}

export const menuPages = readMenuPages();
