import { lazy } from "react";
import { Outlet, type RouteObject } from "react-router";

const PurchaseOrderRegistration = lazy(() =>
  import("./pages/purchase-order-registration/Page").then((module) => ({
    default: module.PurchaseOrderRegistration,
  })),
);
const PurchaseOrderStatus = lazy(() =>
  import("./pages/purchase-order-status/Page").then((module) => ({
    default: module.PurchaseOrderStatus,
  })),
);
const RequiredQuantityDevelopment = lazy(() =>
  import("./pages/required-quantity-development/Page").then((module) => ({
    default: module.RequiredQuantityDevelopment,
  })),
);
const PurchaseUnitPriceManagement = lazy(() =>
  import("./pages/purchase-unit-price-management/Page").then((module) => ({
    default: module.PurchaseUnitPriceManagement,
  })),
);
const PurchaseSettlementClosing = lazy(() =>
  import("./pages/purchase-settlement-closing/Page").then((module) => ({
    default: module.PurchaseSettlementClosing,
  })),
);
const PurchaseStatusByCustomer = lazy(() =>
  import("./pages/purchase-status-by-customer/Page").then((module) => ({
    default: module.PurchaseStatusByCustomer,
  })),
);
const MrpOrderRegistration = lazy(() =>
  import("./pages/mrp-order-registration/Page").then((module) => ({
    default: module.MrpOrderRegistration,
  })),
);

export const purchaseManagementRoutes: RouteObject = {
  path: "purchase-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <PurchaseOrderRegistration />,
    },
    {
      path: "purchase-order-registration",
      element: <PurchaseOrderRegistration />,
    },
    {
      path: "purchase-order-status",
      element: <PurchaseOrderStatus />,
    },
    {
      path: "required-quantity-development",
      element: <RequiredQuantityDevelopment />,
    },
    {
      path: "purchase-unit-price-management",
      element: <PurchaseUnitPriceManagement />,
    },
    {
      path: "purchase-settlement-closing",
      element: <PurchaseSettlementClosing />,
    },
    {
      path: "purchase-status-by-customer",
      element: <PurchaseStatusByCustomer />,
    },
    {
      path: "mrp-order-registration",
      element: <MrpOrderRegistration />,
    },
  ],
};
