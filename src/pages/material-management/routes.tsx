import { Outlet, type RouteObject } from "react-router";
import { OrderSubscription, OtherItems, RegularStock } from "./pages/store";
import {
  OtherItemsShipped,
  ProductionDisbursement,
  SalesDelivery,
} from "./pages/delivery";
import { ApprovalManagement, RegistrationReceipt } from "./pages/return";
import {
  InventoryStatus,
  MaterialReceipt,
  StatementPayments,
} from "./pages/payment-receipt";
import {
  CurrentStockStatus,
  DeliveryStatus,
  MembershipStatus,
  MonthClosing,
  StockStatus,
} from "./pages/current-status";
import { NonIssuedBills, NonPaymentBills, OtherBills } from "./pages/etc";
import { LotBackTrack, LotPreTrack, LotStock } from "./pages/lot";

export const materialManagementRoutes: RouteObject = {
  path: "material-management",
  element: <Outlet />,
  children: [
    {
      index: true,
      element: <OrderSubscription />,
    },
    {
      path: "order-subscription",
      element: <OrderSubscription />,
    },
    {
      path: "other-items",
      element: <OtherItems />,
    },
    {
      path: "regular-stock",
      element: <RegularStock />,
    },
    {
      path: "production-disbursement",
      element: <ProductionDisbursement />,
    },
    {
      path: "sales-delivery",
      element: <SalesDelivery />,
    },
    {
      path: "other-items-shipped",
      element: <OtherItemsShipped />,
    },
    {
      path: "approval-management",
      element: <ApprovalManagement />,
    },
    {
      path: "registration-receipt",
      element: <RegistrationReceipt />,
    },
    {
      path: "inventory-status",
      element: <InventoryStatus />,
    },
    {
      path: "material-receipt",
      element: <MaterialReceipt />,
    },
    {
      path: "statement-payments",
      element: <StatementPayments />,
    },
    {
      path: "delivery-status",
      element: <DeliveryStatus />,
    },
    {
      path: "membership-status",
      element: <MembershipStatus />,
    },
    {
      path: "stock-status",
      element: <StockStatus />,
    },
    {
      path: "current-stock-status",
      element: <CurrentStockStatus />,
    },
    {
      path: "month-closing",
      element: <MonthClosing />,
    },
    {
      path: "lot-stock",
      element: <LotStock />,
    },
    {
      path: "lot-pre-track",
      element: <LotPreTrack />,
    },
    {
      path: "lot-back-track",
      element: <LotBackTrack />,
    },
    {
      path: "non-issued-bills",
      element: <NonIssuedBills />,
    },
    {
      path: "non-payment-bills",
      element: <NonPaymentBills />,
    },
    {
      path: "other-bills",
      element: <OtherBills />,
    },
  ],
};
