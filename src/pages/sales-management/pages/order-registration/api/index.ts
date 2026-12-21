export { DEFAULT_SL_AREA_CD } from "./api.service";
export {
  useSlMstListQuery,
  useInsertSlMstMutation,
  useUpdateSlMstMutation,
  useDeleteSlMstMutation,
  useSlDtlListQuery,
  useInsertSlDtlMutation,
  useUpdateSlDtlMutation,
  useDeleteSlDtlMutation,
} from "./queries";

export type {
  SlMstListParams,
  SlMstListItem,
  SlMstInsertBody,
  SlMstUpdateBody,
  SlDtlListItem,
  SlDtlInsertBody,
  SlDtlUpdateBody,
} from "./types";
