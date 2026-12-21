import { lazy } from "react";
import { Outlet, type RouteObject } from "react-router";
import {
  ShippingInspection,
  OtherWorkInspection,
} from "./pages/finished-product";
import {
  ImportInspectionStatus,
  ShippingInspectionStatus,
  OtherWorkInspectionStatus,
} from "./pages/current-status";

const MaterialImportInspection = lazy(() =>
  import("./pages/material").then((module) => ({
    default: module.MaterialImportInspection,
  })),
);
const FrequentInspection = lazy(() =>
  import("./pages/frequent-inspection/Page").then((module) => ({
    default: module.FrequentInspection,
  })),
);

// 자주검사 현황 — 차트가 있는 대시보드라 따로 불러온다
const SelfInspectionStatus = lazy(() =>
  import("./pages/current-status/self-inspection-status/Page").then((module) => ({
    default: module.SelfInspectionStatus,
  })),
);

const SelfInspectionItemManagement = lazy(() =>
  import("./pages/self-inspection").then((module) => ({
    default: module.SelfInspectionItemManagement,
  })),
);

export const materialImportInspectionRoutes: RouteObject = {
  path: "quality-control",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <MaterialImportInspection />,
    },
    {
      path: "material-import-inspection",
      element: <MaterialImportInspection />,
    },
    {
      path: "shipping-inspection",
      element: <ShippingInspection />,
    },
    {
      path: "other-work-inspection",
      element: <OtherWorkInspection />,
    },
    {
      path: "import-inspection-status",
      element: <ImportInspectionStatus />,
    },
    {
      path: "shipping-inspection-status",
      element: <ShippingInspectionStatus />,
    },
    {
      path: "other-work-inspection-status",
      element: <OtherWorkInspectionStatus />,
    },
    {
      path: "self-inspection-status",
      element: <SelfInspectionStatus />,
    },
    {
      path: "frequent-inspection",
      element: <FrequentInspection />,
    },
    {
      path: "self-inspection-item-management",
      element: <SelfInspectionItemManagement />,
    },
  ],
};
