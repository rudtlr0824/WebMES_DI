import { Outlet, type RouteObject } from "react-router";
import { ProductPriceRegistration } from "./pages/product-price-registration/Page";
import { TransactionStatementIssue } from "./pages/transaction-statement-issue/Page";

export const financialManagementRoutes: RouteObject = {
  path: "financial-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <ProductPriceRegistration />,
    },
    {
      path: "product-price-registration",
      element: <ProductPriceRegistration />,
    },
    {
      path: "transaction-statement-issue",
      element: <TransactionStatementIssue />,
    },
  ],
};
