import { Outlet, type RouteObject } from "react-router";
import { HomeLayout } from "./layout/home-layout";
import { Home } from "./pages/home";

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
