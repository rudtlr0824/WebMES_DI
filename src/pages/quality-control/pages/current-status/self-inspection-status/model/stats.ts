import type {
  QltJaju,
  QltJajuBarChartItem,
  QltJajuCardChart,
} from "@/entities/qlt-jaju/model/types";

/** 상태 색 — 시안 7380:116175 (Staus/Success · Warning · Error, 미검사 회색) */
export const STATUS_COLOR = {
  completed: "#10C469",
  inProgress: "#F9C851",
  uninspected: "#B4B5B9",
  /** 도넛의 미검사 칸은 조금 푸른 회색 (시안 `#AAB3C1`) */
  uninspectedRing: "#AAB3C1",
  defective: "#FF5B5B",
} as const;

const share = (part: number, total: number) => (total > 0 ? (part / total) * 100 : 0);

/** `50.0%` — 소수 한 자리 */
export const formatRate = (rate: number) => `${rate.toFixed(1)}%`;

export type InspectionSummary = {
  total: number;
  completed: number;
  inProgress: number;
  uninspected: number;
  defective: number;
  /** 각 건수의 전체 대비 비율(%) */
  rate: {
    completed: number;
    inProgress: number;
    uninspected: number;
    defective: number;
  };
};

/**
 * 카드 · 도넛 — `GET /qlt/jaju-card-chart`. 전체 = 검사완료 + 진행중 + 미검사,
 * 불량(불합격)은 검사완료 안에 든다 (시안: 불량 2건 = 전체 대비 25.0%)
 */
export const toSummary = (card: QltJajuCardChart | null | undefined): InspectionSummary => {
  const total = card?.ttlCnt ?? 0;
  const completed = card?.cmplCnt ?? 0;
  const inProgress = card?.ingCnt ?? 0;
  const uninspected = card?.uninspCnt ?? 0;
  const defective = card?.ngCnt ?? 0;
  return {
    total,
    completed,
    inProgress,
    uninspected,
    defective,
    rate: {
      completed: share(completed, total),
      inProgress: share(inProgress, total),
      uninspected: share(uninspected, total),
      defective: share(defective, total),
    },
  };
};

export type MonthBar = {
  month: string;
  total: number;
  /** 검사완료 = 전체 − 진행중 − 미검사 (합격 + 불합격) */
  completed: number;
  inProgress: number;
  uninspected: number;
  defective: number;
};

/** 월별 막대 — `GET /qlt/jaju-bar-chart`, 달 순서대로 */
export const toMonthBars = (items: QltJajuBarChartItem[] | undefined): MonthBar[] =>
  [...(items ?? [])]
    .sort((a, b) => a.inspYm.localeCompare(b.inspYm))
    .map((item) => ({
      month: item.inspYm,
      total: item.ttlCnt,
      completed: Math.max(item.ttlCnt - item.ingCnt - item.uninspCnt, 0),
      inProgress: item.ingCnt,
      uninspected: item.uninspCnt,
      defective: item.ngCnt,
    }));

/** 판정 — 응답 `Y` 는 OK, `N` 은 NG. 그 밖의 값은 글자 그대로, 비면 아직 검사 전 */
export type StageVerdict = { tone: "ok" | "ng" | "other" | "none"; text: string };

export const toVerdict = (value: string | null | undefined): StageVerdict => {
  const raw = (value ?? "").trim();
  if (!raw) return { tone: "none", text: "" };
  if (raw === "Y" || raw.toUpperCase() === "OK") return { tone: "ok", text: "OK" };
  if (raw === "N" || raw.toUpperCase() === "NG") return { tone: "ng", text: "NG" };
  return { tone: "other", text: raw };
};

/** 자주검사 목록 한 줄 — `GET /qlt/jaju-his` 한 건 (시안 7380:116474) */
export type SelfInspectionRow = {
  id: string;
  rn: number;
  process: string;
  group: string;
  itemCode: string;
  itemName: string;
  spec: string;
  first: StageVerdict;
  middle: StageVerdict;
  last: StageVerdict;
  final: StageVerdict;
  worker: string;
  registeredAt: string;
};

const OK: StageVerdict = { tone: "ok", text: "OK" };
const NG: StageVerdict = { tone: "ng", text: "NG" };
const NONE: StageVerdict = { tone: "none", text: "" };

const isDone = (status: string | null | undefined) => (status ?? "").trim() === "Y";

/**
 * 단계 판정 — `inspStsA` … 의 `Y` 는 "그 단계를 검사했다"는 표시다 (실데이터 2026-10-26:
 * `inspStsA/B = Y` 인 건의 `inspStsNm` 이 `초물, 중물`). 합격 · 불합격은 `aFlg` … 에 온다.
 * 판정 칸이 비어 있어도 검사를 마친 단계는 OK — 서버도 그렇게 센다 (카드의 합격 = 완료 − 불합격)
 */
const toStage = (flag: string | null | undefined, status: string | null | undefined) => {
  const verdict = toVerdict(flag);
  if (verdict.tone !== "none") return verdict;
  return isDone(status) ? OK : NONE;
};

/**
 * 최종판정 — `zFlg` · `inspStsZ` 가 있으면 그것, 없으면 초물 · 중물 · 종물을 모두 마쳤을 때
 * 하나라도 NG 면 NG, 아니면 OK. 마치지 않은 건은 비운다 (카드의 검사완료 = 세 단계 모두 마침)
 */
const toFinal = (item: QltJaju, stages: StageVerdict[]) => {
  const verdict = toStage(item.zFlg, item.inspStsZ);
  if (verdict.tone !== "none") return verdict;
  if (![item.inspStsA, item.inspStsB, item.inspStsC].every(isDone)) return NONE;
  return stages.some((stage) => stage.tone === "ng") ? NG : OK;
};

/**
 * 진행이력 초물 · 중물 · 종물 = `aFlg`/`inspStsA` · `bFlg`/`inspStsB` · `cFlg`/`inspStsC`
 * ([1706] 자주검사 목록과 같은 칸). 시안의 단계별 검사시간은 응답에 칸이 없어 비워 둔다
 */
export const toSelfInspectionRow = (item: QltJaju, index: number): SelfInspectionRow => {
  const first = toStage(item.aFlg, item.inspStsA);
  const middle = toStage(item.bFlg, item.inspStsB);
  const last = toStage(item.cFlg, item.inspStsC);
  return {
    id: `${item.itmCd}|${item.inspDt}|${index}`,
    rn: index + 1,
    process: item.routNm ?? "",
    group: item.itmGrpNm ?? "",
    itemCode: item.itmCd ?? "",
    itemName: item.itmNm ?? "",
    spec: item.itmSzNm ?? "",
    first,
    middle,
    last,
    final: toFinal(item, [first, middle, last]),
    worker: item.inspUsrNm ?? "",
    registeredAt: (item.inspDt ?? "").slice(0, 10),
  };
};
