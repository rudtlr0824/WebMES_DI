import type {
  DefectOwner,
  QltTmpListItem,
  QltTmpUpdateRequest,
} from "@/entities/qlt-tmp";
import { toNumber } from "./map";

export type CodeOption = { label: string; value: string };

/**
 * 판정 — `inspFlg` 코드. 경식님 2026-10-23 (노션 [Back] 10-21 #3): Y 적합 · N 부적합 ·
 * M 무검사품 · Z 또는 비어 있음 = 시험대기. 시험대기를 고르면 비워(null) 보낸다
 */
export const VERDICT_OPTIONS: CodeOption[] = [
  { label: "시험대기", value: "" },
  { label: "적합", value: "Y" },
  { label: "부적합", value: "N" },
  { label: "무검사품", value: "M" },
];

/** 규격코드 1~5 · 규격실측값 1~5 */
export const SIZE_COUNT = 5;

/**
 * 수입검사 칸 — 입력 중인 글자 그대로 둔다 (숫자는 저장할 때 바꾼다).
 * 경식님 2026-10-30: 화면에는 검사일 · 검사항목 · 검사수량 · 판정만 보인다. 나머지 칸은
 * 숨겨도 받은 값을 그대로 들고 있다가 함께 보낸다 — `PUT /qlt/tmp` 는 한 건을 통째로 바꿔
 * 빠진 칸이 지워진다
 */
export type InspectionDraft = {
  inspDt: string;
  inspFlg: string;
  /** 검사항목 코드 (Q-011) */
  inspCd: string;
  /** 검사수량 — 서버가 더해 준 양품수량 + 불량수량 */
  inspQty: string;
  gdQty: string;
  badQty: string;
  mtrlMakeDt: string;
  /** 규격검사 여부 코드 (L-1000) */
  szInspFlg: string;
  /** 도막두께 여부 코드 (L-1001) */
  paintThck: string;
  itmRmk: string;
  szCd: string[];
  szVal: string[];
};

export type InspectionCodeOptions = {
  szInsp: CodeOption[];
  paint: CodeOption[];
};

const text = (value: string | null | undefined) => (value ?? "").trim();

/** 숫자 글자 — `"0.00"` → `"0"`, `"1.500"` → `"1.5"` */
const numberText = (value: string | null) => {
  const number = toNumber(value);
  return number === null ? "" : String(number);
};

/** 목록은 여부를 이름(OK · NG)으로 준다 — 코드로 바꾼다. 모르는 값은 그대로 둔다 */
const toCode = (options: CodeOption[], value: string | null) => {
  const raw = text(value);
  if (!raw) return "";
  return options.find((o) => o.value === raw || o.label === raw)?.value ?? raw;
};

const sizeKey = (prefix: "szCd" | "szVal", index: number) =>
  `${prefix}${index === 0 ? "" : index + 1}` as keyof QltTmpListItem;

export const fromInspection = (
  item: QltTmpListItem,
  options: InspectionCodeOptions,
): InspectionDraft => ({
  inspDt: text(item.inspDt).slice(0, 10),
  // Z 도 시험대기라 빈 값으로 둔다 — 저장하면 null 로 간다 (같은 뜻)
  inspFlg: text(item.inspFlg) === "Z" ? "" : text(item.inspFlg),
  inspCd: text(item.inspCd),
  inspQty: numberText(item.inspQty),
  gdQty: numberText(item.gdQty),
  badQty: numberText(item.badQty),
  mtrlMakeDt: text(item.mtrlMakeDt).slice(0, 10),
  szInspFlg: toCode(options.szInsp, item.szInspFlg),
  paintThck: toCode(options.paint, item.paintThck),
  itmRmk: item.itmRmk ?? "",
  szCd: Array.from({ length: SIZE_COUNT }, (_, i) =>
    text(item[sizeKey("szCd", i)] as string | null),
  ),
  szVal: Array.from({ length: SIZE_COUNT }, (_, i) =>
    numberText(item[sizeKey("szVal", i)] as string | null),
  ),
});

export const isSameDraft = (a: InspectionDraft, b: InspectionDraft) =>
  JSON.stringify(a) === JSON.stringify(b);

/** 수량 — 소수 둘째 자리까지 (응답 `0.00`) */
export const QUANTITY_PATTERN = /^\d*(\.\d{0,2})?$/;

const toValue = (value: string) => (value.trim() === "" ? null : Number(value));
const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** 한 건을 통째로 보낸다 — 빈 칸은 null (서버에서 지워진다) */
export const toUpdateRequest = (
  item: QltTmpListItem,
  draft: InspectionDraft,
  inspectionItems: CodeOption[],
): QltTmpUpdateRequest => ({
  inaudTmpNo: item.inaudTmpNo,
  inaudTmpSeq: Number(item.inaudTmpSeq),
  inspDt: orNull(draft.inspDt),
  inspFlg: orNull(draft.inspFlg),
  inspCd: orNull(draft.inspCd),
  inspNm: draft.inspCd
    ? (inspectionItems.find((o) => o.value === draft.inspCd)?.label ?? item.inspNm ?? null)
    : null,
  // 검사수량은 양품수량으로 간다 (경식님 10-30). 검사수량을 고치지 않았으면 양품수량을
  // 그대로 둔다 — 보이는 값은 양품 + 불량이라, 다른 칸만 고쳐 저장할 때마다 불량만큼 불었다
  gdQty: toValue(
    draft.inspQty !== numberText(item.inspQty) ? draft.inspQty : draft.gdQty,
  ),
  badQty: toValue(draft.badQty),
  mtrlMakeDt: orNull(draft.mtrlMakeDt),
  szInspFlg: orNull(draft.szInspFlg),
  paintThck: orNull(draft.paintThck),
  itmRmk: orNull(draft.itmRmk),
  szCd: orNull(draft.szCd[0]),
  szCd2: orNull(draft.szCd[1]),
  szCd3: orNull(draft.szCd[2]),
  szCd4: orNull(draft.szCd[3]),
  szCd5: orNull(draft.szCd[4]),
  szVal: toValue(draft.szVal[0]),
  szVal2: toValue(draft.szVal[1]),
  szVal3: toValue(draft.szVal[2]),
  szVal4: toValue(draft.szVal[3]),
  szVal5: toValue(draft.szVal[4]),
  // 목록이 불량코드를 주지 않아 지킬 수 없다 — 불량은 아래 `불량 유형` 으로 남긴다
  badCd: null,
});

/** 불량 유형이 달린 검사 — 수입검사는 가입고 임시번호 · 순번이 검사번호 · 순번이다 */
export const defectOwnerOf = (item: QltTmpListItem): DefectOwner => ({
  inspNo: item.inaudTmpNo,
  inspSeq: Number(item.inaudTmpSeq),
});
