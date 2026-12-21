import type {
  SalesReturnApprovalListParams,
  SalesReturnIgsListParams,
  SalesReturnRegListParams,
  SalesReturnStatusListParams,
} from "../model/types";

export const salesReturnQueryKeys = {
  all: ["sales-return"] as const,
  statusList: (params: SalesReturnStatusListParams) =>
    [...salesReturnQueryKeys.all, "status-list", params] as const,
  igsList: (params: SalesReturnIgsListParams) =>
    [...salesReturnQueryKeys.all, "igs-list", params] as const,
  regList: (params: SalesReturnRegListParams) =>
    [...salesReturnQueryKeys.all, "reg-list", params] as const,
  approvalList: (params: SalesReturnApprovalListParams) =>
    [...salesReturnQueryKeys.all, "approval-list", params] as const,
};
