import { lazy } from "react";
import { Outlet, type RouteObject } from "react-router";
import { lazyNamed } from "@/shared";

const ProductMasterManagement = lazyNamed(
  () => import("./pages"),
  "ProductMasterManagement",
);

const ProductGroupManagement = lazy(() =>
  import("./pages").then((module) => ({
    default: module.ProductGroupManagement,
  })),
);
const ProductGroupRegistration = lazy(() =>
  import("./pages").then((module) => ({
    default: module.ProductGroupRegistration,
  })),
);
const BusinessPartnerManagement = lazy(() =>
  import("./pages").then((module) => ({
    default: module.BusinessPartnerManagement,
  })),
);
const ProcessCodeManagement = lazy(() =>
  import("./pages").then((module) => ({
    default: module.ProcessCodeManagement,
  })),
);
const EquipmentCode = lazy(() =>
  import("./pages").then((module) => ({
    default: module.EquipmentCode,
  })),
);
const HolidayManagement = lazy(() =>
  import("./pages").then((module) => ({
    default: module.HolidayManagement,
  })),
);
const ReverseDevelopment = lazy(() =>
  import("./pages").then((module) => ({
    default: module.ReverseDevelopment,
  })),
);
const BomRegistration = lazy(() =>
  import("./pages").then((module) => ({
    default: module.BomRegistration,
  })),
);
const ProductMaster = lazy(() =>
  import("./pages").then((module) => ({
    default: module.ProductMaster,
  })),
);
const MoldCodeManagement = lazy(() =>
  import("./pages").then((module) => ({
    default: module.MoldCodeManagement,
  })),
);
const EquipmentMoldLink = lazy(() =>
  import("./pages").then((module) => ({
    default: module.EquipmentMoldLink,
  })),
);

export const basicCodeManagementRoutes: RouteObject = {
  path: "basic-code-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <ProductMasterManagement />,
    },
    {
      path: "product-groups/product-master-management",
      element: <ProductMasterManagement />,
    },

    {
      path: "product-groups/product-group-management",
      element: <ProductGroupManagement />,
    },
    {
      path: "product-groups/product-group-registration",
      element: <ProductGroupRegistration />,
    },
    {
      path: "product-master",
      element: <ProductMaster />,
    },
    {
      path: "process-code-management",
      element: <ProcessCodeManagement />,
    },
    {
      path: "equipment-code",
      element: <EquipmentCode />,
    },
    {
      path: "mold-code-management",
      element: <MoldCodeManagement />,
    },
    {
      path: "equipment-mold-link",
      element: <EquipmentMoldLink />,
    },
    {
      path: "business-partner-management",
      element: <BusinessPartnerManagement />,
    },
    {
      path: "bom-registration",
      element: <BomRegistration />,
    },
    {
      path: "reverse-development",
      element: <ReverseDevelopment />,
    },
    {
      path: "holiday-management",
      element: <HolidayManagement />,
    },
  ],
};
