import { apiClient } from "@/shared/lib";
import type {
  DwgHistoryCreate,
  DwgHistoryItem,
  DwgHistoryUpdate,
  DwgItmMstItem,
  DwgKind,
  DwgListResponse,
  DwgWriteResponse,
} from "../model/types";

const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS", "1"]);

/** 실패도 HTTP 200 으로 오므로 rtn_cd 로 가른다 — 실패면 서버 문구로 던진다 */
const assertWritten = (result: DwgWriteResponse, fallback: string) => {
  const code = String(result?.rtn_cd ?? "").trim().toUpperCase();
  if (!SUCCESS_CODES.has(code)) throw new Error(result?.rtn_msg || fallback);
  return result;
};

/** 종류별 주소와 칸 이름 — openapi 2026-11-05 */
type DwgKindConfig = {
  /** 안내 문구용 — 조사까지 (예: `설비도면을`) */
  label: string;
  list: string;
  create: string;
  update: string;
  remove: string;
  /** 목록 · 등록 · 수정 · 삭제에 함께 보내는 키 칸 */
  owner: string;
  seq: string;
  name: string;
  note: string;
  file: string;
  fileName: string;
};

const KINDS: Record<DwgKind, DwgKindConfig> = {
  eq: {
    label: "설비도면을",
    list: "/dwg/eq/dwg/list",
    create: "/dwg/eq/dwg/create",
    update: "/dwg/eq/dwg/update",
    remove: "/dwg/eq/dwg/delete",
    owner: "prod_eq_no",
    seq: "itm_eq_seq",
    name: "eq_nm",
    note: "eq_rmk",
    file: "eq_file",
    fileName: "eq_file_nm",
  },
  itmDwg: {
    label: "제품도면을",
    list: "/dwg/itm/dwg/dtl/list",
    create: "/dwg/itm/dwg/dtl/create",
    update: "/dwg/itm/dwg/dtl/update",
    remove: "/dwg/itm/dwg/dtl/delete",
    owner: "itm_cd",
    seq: "itm_dwg_seq",
    name: "dwg_nm",
    note: "dwg_rmk",
    file: "dwg_file",
    fileName: "dwg_file_nm",
  },
  itmSop: {
    label: "작업표준서를",
    list: "/dwg/itm/sop/list",
    create: "/dwg/itm/sop/create",
    update: "/dwg/itm/sop/update",
    remove: "/dwg/itm/sop/delete",
    owner: "itm_cd",
    seq: "itm_wrk_doc_seq",
    name: "wrk_doc_nm",
    note: "wrk_doc_rmk",
    file: "wrk_doc_file",
    fileName: "wrk_doc_file_nm",
  },
  // 목록은 `mold_cd` 로 돌려주지만 보낼 때는 `mold_no` (경식님 답변)
  mold: {
    label: "금형도면을",
    list: "/dwg/mold/dwg/list",
    create: "/dwg/mold/dwg/create",
    update: "/dwg/mold/dwg/update",
    remove: "/dwg/mold/dwg/delete",
    owner: "mold_no",
    seq: "itm_mold_seq",
    name: "mold_nm",
    note: "mold_rmk",
    file: "mold_file",
    fileName: "mold_file_nm",
  },
};

type RawItem = Record<string, unknown>;

const text = (value: unknown) => (value == null ? "" : String(value));

const toHistoryItem = (config: DwgKindConfig, item: RawItem): DwgHistoryItem => {
  const seq = item[config.seq];
  return {
    seq: typeof seq === "number" ? seq : seq == null ? null : Number(seq),
    createdAt: text(item.cre_dt),
    createdBy: text(item.cre_usr_id),
    name: text(item[config.name]),
    note: text(item[config.note]),
    fileName: text(item[config.fileName]),
    fileBase64: text(item[config.file]),
  };
};

export const getDwgHistory = async (
  kind: DwgKind,
  owner: string,
): Promise<DwgHistoryItem[]> => {
  const config = KINDS[kind];
  const response = await apiClient.get<DwgListResponse<RawItem>>(config.list, {
    params: { [config.owner]: owner },
  });
  return (response.data?.items ?? []).map((item) => toHistoryItem(config, item));
};

/**
 * 등록 — 비고는 비어도 "" 로 보낸다 (금형도면은 이름 · 파일명 · 비고가 필수, 경식님 답변).
 * 다른 종류도 빈 글자는 그대로 받는다
 */
export const createDwgHistory = async (
  kind: DwgKind,
  owner: string,
  body: DwgHistoryCreate,
) => {
  const config = KINDS[kind];
  const response = await apiClient.post<DwgWriteResponse>(config.create, {
    [config.owner]: owner,
    [config.name]: body.name,
    [config.note]: body.note,
    [config.file]: body.fileBase64,
    [config.fileName]: body.fileName,
  });
  return assertWritten(response.data, `${config.label} 등록하지 못했습니다.`);
};

/** 수정 — 넘겨준 칸만 보낸다. 생략한 칸은 서버가 그대로 두고, null 은 422 */
export const updateDwgHistory = async (
  kind: DwgKind,
  owner: string,
  patch: DwgHistoryUpdate,
) => {
  const config = KINDS[kind];
  const body: Record<string, unknown> = {
    [config.owner]: owner,
    [config.seq]: patch.seq,
  };
  if (patch.name !== undefined) body[config.name] = patch.name;
  if (patch.note !== undefined) body[config.note] = patch.note;
  if (patch.fileBase64 !== undefined) body[config.file] = patch.fileBase64;
  if (patch.fileName !== undefined) body[config.fileName] = patch.fileName;
  const response = await apiClient.put<DwgWriteResponse>(config.update, body);
  return assertWritten(response.data, `${config.label} 수정하지 못했습니다.`);
};

/** 삭제 — 본문으로 키를 보낸다 */
export const deleteDwgHistory = async (kind: DwgKind, owner: string, seq: number) => {
  const config = KINDS[kind];
  const response = await apiClient.delete<DwgWriteResponse>(config.remove, {
    data: { [config.owner]: owner, [config.seq]: seq },
  });
  return assertWritten(response.data, `${config.label} 삭제하지 못했습니다.`);
};

/** [1802] 품목도면관리 위 목록 — 구분(품목분류)을 고르면 그 분류만 */
export const getDwgItmMstList = async (
  itmGrpClssCd?: string,
): Promise<DwgItmMstItem[]> => {
  const response = await apiClient.get<DwgListResponse<DwgItmMstItem>>(
    "/dwg/itm/mst/list",
    { params: itmGrpClssCd ? { itm_grp_clss_cd: itmGrpClssCd } : undefined },
  );
  return response.data?.items ?? [];
};
