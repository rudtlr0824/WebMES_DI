import { Outlet, type RouteObject } from "react-router";
import { lazy } from "react";

const Announcement = lazy(() =>
  import("./pages/announcement/Page").then((module) => ({
    default: module.Announcement,
  })),
);
const DevelopementRequest = lazy(() =>
  import("./pages/developement-request/Page").then((module) => ({
    default: module.DevelopementRequest,
  })),
);
const LoginStatus = lazy(() =>
  import("./pages/login-status/Page").then((module) => ({
    default: module.LoginStatus,
  })),
);
const UserManagement = lazy(() =>
  import("./pages/user-management/Page").then((module) => ({
    default: module.UserManagement,
  })),
);
const SystemClassification = lazy(() =>
  import("./pages/system-classification/Page").then((module) => ({
    default: module.SystemClassification,
  })),
);

export const systemManagementRoutes: RouteObject = {
  path: "system-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <Announcement />,
    },
    {
      path: "announcement",
      element: <Announcement />,
    },
    {
      path: "developement-request",
      element: <DevelopementRequest />,
    },
    {
      path: "login-status",
      element: <LoginStatus />,
    },
    {
      path: "user-management",
      element: <UserManagement />,
    },
    {
      path: "system-classification",
      element: <SystemClassification />,
    },
  ],
};
