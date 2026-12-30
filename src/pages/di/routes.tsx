import "./masterVisibility";
import { lazy } from "react";
import { Navigate, useParams, type RouteObject } from "react-router";

const Receipts = lazy(() => import("./collection-management/Page").then(m => ({ default: m.CollectionManagement })));
const Receivables = lazy(() => import("./collection-status/Page").then(m => ({ default: m.CollectionStatus })));
const SalesOrder = lazy(() => import("./sales-order/Page"));
const Page = lazy(() => import("./Page"));

/** 원본 업무 컴포넌트는 변경하지 않고 같은 경로에서 대일전자 서식과 전환한다. */
const extensions: Record<string, string> = {
  "basic-code-management/equipment-code": "equipment",
  "quality-control/import-inspection-status": "incoming_list",
  "quality-control/other-work-inspection-status": "work_list",
  "quality-control/self-inspection-status": "self_list",
  "material-management/other-items": "other-in",
  "material-management/other-items-shipped": "other-out",
  "basic-code-management/product-master": "product",
  "sales-management/order-status": "order_list",
  "material-management/stock-status": "receive_list",
  "material-management/delivery-status": "dispatch_list",
  "material-management/current-stock-status": "balance",
  "quality-control/shipping-inspection-status": "inspection_list",
  "production-management/custom-production": "order",
  "production-management/planned-production": "plan",
  "production-management/performance-registration": "run",
  "production-management/performance-status": "history",
  "material-management/regular-stock": "receive",
  "material-management/production-disbursement": "outgoing",
  "material-management/sales-delivery": "shipping",
  "material-management/other-bills": "purchase_request",
  "quality-control/material-import-inspection": "incoming",
  "quality-control/shipping-inspection": "final",
  "quality-control/frequent-inspection": "check",
  "quality-control/other-work-inspection": "work",
};

export function withDiPages(routes: RouteObject[]): RouteObject[] {
  return routes.map((parent) => {
    if (parent.index || !parent.children) return parent;
    return { ...parent, children: parent.children.map((child) => {
      const path = parent.path + "/" + child.path;
      if (path === "sales-management/collection-management") return { ...child, element: <Receipts /> };
      if (path === "sales-management/collection-status") return { ...child, element: <Receivables /> };
      const page = extensions[path];
      if (!page) return child;
      return { ...child, element: <Page key={path} page={page} original={child.element} /> };
    }) };
  });
}

// 한 경로에 하나의 업무만 표시한다. 저장 API와 권한 검사는 기존 화면과 공유한다.
const singleSheets = new Map<string, string>([
  ["items", "parts"],
  ["completions", "run"],
  ["rules", "sub-order"],
  ["signals", "monitor"],
]);

// 이전 링크를 열어도 간편 원장에 신규 기준정보가 쌓이지 않도록 한다.
const redirects = new Map([
  ["parts", "/basic-code-management/product-groups/product-master-management"],
  ["partners", "/basic-code-management/business-partner-management"],
  ["moves", "/di/ledger"],
  ["supplied", "/di/ledger"],
  ["shipped", "/material-management/delivery-status"],
  ["settlement", "/di/daily"],
]);

function DedicatedPage() {
  const { page = "" } = useParams();
  if (page === "sales-order") return <SalesOrder />;
  const destination = redirects.get(page);
  if (destination) return <Navigate replace to={destination} />;
  const parent = singleSheets.get(page);
  return <Page key={page} page={parent ?? page} sheet={parent ? page : ""} />;
}
export const diRoute: RouteObject = { path: "di/:page", element: <DedicatedPage /> };
