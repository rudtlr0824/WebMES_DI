import { Outlet, type RouteObject } from "react-router";
import {
  NoticeBoard,
  ItemDrawingManagement,
  MoldDrawingManagement,
  EquipmentManagement,
} from "./pages";

export const dataManagementRoutes: RouteObject = {
  path: "data-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <NoticeBoard />,
    },
    {
      path: "notice-board",
      element: <NoticeBoard />,
    },
    {
      // 품목도면관리 — 메뉴 주소는 그대로 두고 화면만 바꿨다 (검수3 #47)
      path: "document-management",
      element: <ItemDrawingManagement />,
    },
    {
      // 금형도면관리 (검수3 #48)
      path: "drawing-management",
      element: <MoldDrawingManagement />,
    },
    {
      path: "equipment-management",
      element: <EquipmentManagement />,
    },
  ],
};
