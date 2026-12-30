import { createBrowserRouter, Outlet } from "react-router";
import { AppLayout } from "../layout/app-layout";
import { ProtectedRoutes } from "./protected-routes";
import { Login } from "@/pages/login/Login";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import { homeRoutes } from "@/pages/home/routes";
import { systemManagementRoutes } from "@/pages/system-management/routes";
import { basicCodeManagementRoutes } from "@/pages/basic-code-management/routes";
import { salesManagementRoutes } from "@/pages/sales-management/routes";
import { purchaseManagementRoutes } from "@/pages/purchase-management/routes";
import { materialImportInspectionRoutes } from "@/pages/quality-control/routes";
import { productionManagementRoutes } from "@/pages/production-management/routes";
import { financialManagementRoutes } from "@/pages/financial-management/routes";
import { materialManagementRoutes } from "@/pages/material-management/routes";
import { dataManagementRoutes } from "@/pages/data-management/routes";
import { agentRoutes } from "@/pages/agent/routes";
import { diRoute, withDiPages } from "@/pages/di/routes";

export const router = createBrowserRouter([
  {
    element: (
      <ProtectedRoutes>
        <AppLayout>
          <Outlet />
        </AppLayout>
      </ProtectedRoutes>
    ),
    errorElement: <RouteErrorBoundary />,
    children: withDiPages([
      diRoute,
      agentRoutes,
      homeRoutes,
      systemManagementRoutes,
      basicCodeManagementRoutes,
      salesManagementRoutes,
      purchaseManagementRoutes,
      materialImportInspectionRoutes,
      productionManagementRoutes,
      financialManagementRoutes,
      materialManagementRoutes,
      dataManagementRoutes,
    ]),
  },
  {
    path: "/login",
    element: <Login />,
    errorElement: <RouteErrorBoundary />,
  },
]);
