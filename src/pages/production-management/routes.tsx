import { lazy } from "react";
import { Outlet, type RouteObject } from "react-router";

const PlannedProduction = lazy(() =>
  import("./pages/planned-production/Page").then((module) => ({
    default: module.PlannedProduction,
  })),
);

const PerformanceStatus = lazy(() =>
  import("./pages/performance-status/Page").then((module) => ({
    default: module.PerformanceStatus,
  })),
);

const PerformanceRegistration = lazy(() =>
  import("./pages/performance-registration/Page").then((module) => ({
    default: module.PerformanceRegistration,
  })),
);

const CustomProduction = lazy(() =>
  import("./pages/custom-production/Page").then((module) => ({
    default: module.CustomProduction,
  })),
);

export const productionManagementRoutes: RouteObject = {
  path: "production-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <PlannedProduction />,
    },
    {
      path: "planned-production",
      element: <PlannedProduction />,
    },
    {
      path: "performance-status",
      element: <PerformanceStatus />,
    },
    {
      path: "performance-registration",
      element: <PerformanceRegistration />,
    },
    {
      path: "custom-production",
      element: <CustomProduction />,
    },
  ],
};
