import { lazy } from "react";
import { Outlet, type RouteObject } from "react-router";

const OrderRegistration = lazy(() =>
  import("./pages/order-registration/Page").then((module) => ({
    default: module.OrderRegistration,
  })),
);
const CurrentStatus = lazy(() =>
  import("./pages/order-status/Page").then((module) => ({
    default: module.CurrentStatus,
  })),
);
const ReturnStatus = lazy(() =>
  import("./pages/return-status/Page").then((module) => ({
    default: module.ReturnStatus,
  })),
);
const CollectionManagement = lazy(() =>
  import("./pages/collection-management/Page").then((module) => ({
    default: module.CollectionManagement,
  })),
);
const CollectionStatus = lazy(() =>
  import("./pages/collection-status/Page").then((module) => ({
    default: module.CollectionStatus,
  })),
);

export const salesManagementRoutes: RouteObject = {
  path: "sales-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <OrderRegistration />,
    },
    {
      path: "order-registration",
      element: <OrderRegistration />,
    },
    {
      path: "order-status",
      element: <CurrentStatus />,
    },
    {
      path: "return-status",
      element: <ReturnStatus />,
    },
    {
      path: "collection-management",
      element: <CollectionManagement />,
    },
    {
      path: "collection-status",
      element: <CollectionStatus />,
    },
  ],
};
