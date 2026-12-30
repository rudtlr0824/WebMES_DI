import { Outlet, type RouteObject } from "react-router";
import { HomeLayout } from "./layout/home-layout";
import { FactoryHome as Home } from "./pages/FactoryHome";

export const homeRoutes: RouteObject = {
  path: "/",
  element: (
    <HomeLayout>
      <Outlet />
    </HomeLayout>
  ),
  children: [
    {
      index: true,
      element: <Home />,
    },
    {
      path: "home",
      element: <Home />,
    },
  ],
};
