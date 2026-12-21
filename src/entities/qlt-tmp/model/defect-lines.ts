import type {
  QltTmpBadKey,
  QltTmpBadListItem,
  QltTmpBadWriteRequest,
} from "./types";

/*
 * 불량 유형 줄 — [1700] 수입검사(구분 M) · [1701] 출하검사(구분 G) · [1702] 계획생산 작업검사(구분 E)
 * 가 같은 `/qlt/tmp/bad` 를 쓰고 같은 규칙으로 고친다 (경식님 [Front] 수정사항 확인 26-10-28:
 * "수입검사와 동일하게").
 * 행추가 · 수량 수정 · 행삭제는 화면에만 남고 `저장` 때 한꺼번에 보낸다.
 */

/** 불량 유형 한 줄 — 불량코드가 키라 저장된 줄은 코드를 바꾸지 않는다 */
export type DefectLine = {
  key: string;
  isNew: boolean;
  badCd: string;
  /** 구분 — 저장된 줄은 받은 값, 새 줄은 화면의 구분 (수입검사 M · 출하검사 G · 계획생산 작업검사 E) */
  gbn: string;
  badNm: string;
  itmQty: number | null;
  itmBadRmk: string;
};

/**
 * 불량 유형이 달린 검사 — 검사번호 · 순번 (수입검사는 가입고번호 · 순번, 출하검사는 수주번호 · 순번,
 * 계획생산 작업검사는 LOT 분할번호 · 순번)
 */
export type DefectOwner = { inspNo: string; inspSeq: number | string };

const toNumber = (value: string | null) => {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const fromBadItem = (item: QltTmpBadListItem, gbn: string): DefectLine => ({
  key: `saved-${item.badCd ?? ""}`,
  isNew: false,
  badCd: item.badCd ?? "",
  gbn: item.gbn || gbn,
  badNm: item.badNm ?? "",
  itmQty: toNumber(item.itmQty),
  itmBadRmk: item.itmBadRmk ?? "",
});

export const newDefectLine = (n: number, gbn: string): DefectLine => ({
  key: `new-${n}`,
  isNew: true,
  badCd: "",
  gbn,
  badNm: "",
  itmQty: null,
  itmBadRmk: "",
});

/**
 * 저장할 변경 — 새 줄 · 수량을 고친 줄 · 행삭제로 뺀 저장된 줄.
 * 경식님 10-28: 행삭제도 `저장` 을 눌러야 서버에서 지운다 (그 전에는 화면에서만 빠진다)
 */
export const defectChanges = (lines: DefectLine[], saved: DefectLine[]) => ({
  added: lines.filter((line) => line.isNew),
  removed: saved.filter((s) => !lines.some((line) => line.key === s.key)),
  edited: lines.filter((line) => {
    if (line.isNew) return false;
    const before = saved.find((s) => s.key === line.key);
    return Boolean(before) && before!.itmQty !== line.itmQty;
  }),
});

/** 저장 전에 막을 것 — 보낼 줄(새 줄 · 고친 줄)을 보고, 코드 겹침은 전체에서 본다 */
export const validateDefects = (lines: DefectLine[], changed: DefectLine[]) => {
  if (changed.some((line) => !line.badCd)) return "불량코드를 선택해 주세요.";
  if (changed.some((line) => !line.itmQty || line.itmQty <= 0)) {
    return "불량수량은 0 보다 커야 합니다.";
  }
  const codes = lines.map((line) => line.badCd).filter(Boolean);
  if (new Set(codes).size !== codes.length) return "같은 불량코드가 두 번 있습니다.";
  return null;
};

export const toBadRequest = (
  owner: DefectOwner,
  line: DefectLine,
): QltTmpBadWriteRequest => ({
  inspNo: owner.inspNo,
  inspSeq: Number(owner.inspSeq),
  badCd: line.badCd,
  gbn: line.gbn,
  itmQty: line.itmQty ?? 0,
  // 화면에 비고 칸이 없다 (시안) — 저장된 비고는 그대로 보낸다
  itmBadRmk: line.itmBadRmk || null,
});

export const toBadKey = (owner: DefectOwner, line: DefectLine): QltTmpBadKey => ({
  inspNo: owner.inspNo,
  inspSeq: Number(owner.inspSeq),
  badCd: line.badCd,
  gbn: line.gbn,
});
