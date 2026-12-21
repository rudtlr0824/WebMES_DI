import { isAxiosError } from "axios";
import { FilterGroup } from "@/features/filter";
import { extractApiErrorMessage } from "@/shared/lib";
import { WorkProcessListTable } from "./ui/work-process-list/Table";
import { useCallback, useMemo, useState } from "react";
import { QualitativeTestingTable } from "./ui/qualitative-testing/Table";
import { QuantitativeTestingTable } from "./ui/quantitative-testing/Table";
import { tabs } from "./model/data";
import { inspRowKey } from "./model/row-key";
import type { TabValue, BtnValue } from "./model/types";
import {
  useQltJajuDtlList,
  useQltJajuRegisterAndSave,
} from "@/entities/qlt-jaju/api/queries";
import type {
  PostQltJajuBody,
  PutQltJajuBody,
  QltJajuDtl,
  QltJajuWorkItem,
} from "@/entities/qlt-jaju/model/types";
import { ConfirmPopup, PanelHeader, ResizableLayout } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { useTabState } from "@/shared/hooks/useTabState";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import "./styles.scss";

type ValKeyQual = "val1" | "val2" | "val3" | "val4" | "val5";
type ValKeyQuant = "val1" | "val2" | "val3" | "val4" | "val5";
type QualEditState = Record<string, Partial<Record<ValKeyQual, "ok" | "ng" | null>>>;
type QuantCfmKey = "cfmFlg" | "cfmFlg2" | "cfmFlg3" | "cfmFlg4" | "cfmFlg5";
type QuantEditState = Record<string, Partial<Record<ValKeyQuant | QuantCfmKey, string | null>>>;
type PopupType = "idle" | "save-done" | "save-error";

/** 편집 상태의 키는 `inspRowKey` (고객품목코드 + 순번) — 순번만으로는 그룹끼리 겹친다 */
const getOkFlg = (
  state: QualEditState,
  rowKey: string,
  valKey: ValKeyQual,
  original: string | null,
): string => {
  const rowState = state[rowKey];
  if (!rowState || !(valKey in rowState)) return original ?? "";
  const sel = rowState[valKey];
  return sel === "ok" ? "Y" : sel === "ng" ? "N" : "";
};

/**
 * 측정값 — 고치지 않은 칸은 받은 값 그대로 (null 은 null). PUT 이 부분 수정이 아니라 빠뜨리면
 * NULL 이 되고, 0 과 미입력은 다르다 (경식님 2026-10-23 명세 4.8 · 6.6)
 */
const getSelfVal = (
  state: QuantEditState,
  rowKey: string,
  valKey: ValKeyQuant,
  original: string | null,
): string | null => {
  const rowState = state[rowKey];
  if (!rowState || !(valKey in rowState)) return original ?? null;
  const value = rowState[valKey];
  return value === null || value === undefined || value === "" ? null : String(value);
};

function buildBodies(
  qualEditState: QualEditState,
  quantEditState: QuantEditState,
  rows: QltJajuDtl[],
  inspectionDate: string,
  inspSelfClssCd: string,
): { row: QltJajuDtl; body: PutQltJajuBody }[] {
  const allKeys = new Set([
    ...Object.keys(qualEditState),
    ...Object.keys(quantEditState),
  ]);
  const bodies: { row: QltJajuDtl; body: PutQltJajuBody }[] = [];

  for (const rowKey of allKeys) {
    const row = rows.find((r) => inspRowKey(r) === rowKey);
    if (!row) continue;

    const isQuant = rowKey in quantEditState;
    const resolveOkFlg = (valKey: ValKeyQual, original: string | null): string => {
      if (isQuant) return original ?? "";
      return getOkFlg(qualEditState, rowKey, valKey, original);
    };
    const resolveCfmFlg = (
      cfmKey: QuantCfmKey,
      original: string | null,
      okFlg: string,
    ): string => {
      if (isQuant) {
        const q = quantEditState[rowKey];
        return q && cfmKey in q ? (q[cfmKey] ?? "") : (original ?? "");
      }
      // 정성적 — 명세 6.3 예시처럼 판정(cfmFlg)은 고른 OK/NG(okFlg)와 같다.
      // 고르지 않은 칸은 받은 값 그대로
      return okFlg === "Y" || okFlg === "N" ? okFlg : (original ?? "");
    };

    const okFlags = [
      resolveOkFlg("val1", row.okFlg),
      resolveOkFlg("val2", row.okFlg2),
      resolveOkFlg("val3", row.okFlg3),
      resolveOkFlg("val4", row.okFlg4),
      resolveOkFlg("val5", row.okFlg5),
    ];

    bodies.push({
      row,
      body: {
        // 하단 검사항목의 재공품코드 · 고객품목코드 그대로 (상단 값으로 덮지 않는다, 명세 5.5)
        itmCd: row.itmCd,
        inspSeq: Number(row.inspSeq),
        // Backend matches the record on gbn = inspSelfClssCd (class code A/B/C),
        // not the master row's gbn flag. Send the active class tab.
        gbn: inspSelfClssCd,
        // 고칠 실적을 찾는 날짜와 저장할 검사일자 — 둘 다 이번 검사일자 (명세 6.7)
        inspDt: inspectionDate,
        inspSelfVal: getSelfVal(quantEditState, rowKey, "val1", row.inspSelfVal),
        inspSelfVal2: getSelfVal(quantEditState, rowKey, "val2", row.inspSelfVal2),
        inspSelfVal3: getSelfVal(quantEditState, rowKey, "val3", row.inspSelfVal3),
        inspSelfVal4: getSelfVal(quantEditState, rowKey, "val4", row.inspSelfVal4),
        inspSelfVal5: getSelfVal(quantEditState, rowKey, "val5", row.inspSelfVal5),
        okFlg: okFlags[0],
        okFlg2: okFlags[1],
        okFlg3: okFlags[2],
        okFlg4: okFlags[3],
        okFlg5: okFlags[4],
        cfmFlg: resolveCfmFlg("cfmFlg", row.cfmFlg, okFlags[0]),
        cfmFlg2: resolveCfmFlg("cfmFlg2", row.cfmFlg2, okFlags[1]),
        cfmFlg3: resolveCfmFlg("cfmFlg3", row.cfmFlg3, okFlags[2]),
        cfmFlg4: resolveCfmFlg("cfmFlg4", row.cfmFlg4, okFlags[3]),
        cfmFlg5: resolveCfmFlg("cfmFlg5", row.cfmFlg5, okFlags[4]),
        inspSelfDt: inspectionDate,
        custItmCd: row.custItmCd ?? "",
      },
    });
  }
  return bodies;
}

export const FrequentInspection = () => {
  // 다른 메뉴에 갔다 와도 고른 재공품 · 초물/중물/종물 · 정성/정량 탭이 남는다 (검수3 #29).
  // 저장 안 한 입력은 남기지 않는다 — 나갈 때 미저장 경고가 먼저 뜬다
  const [activeToggle, setActiveToggle] = useTabState<BtnValue>("inspectionType", "S");
  const [activeTab, setActiveTab] = useTabState<TabValue>("classTab", "A");
  const [selectedRow, setSelectedRow] = useTabState<QltJajuWorkItem | null>("workRow", null);
  const [qualEditState, setQualEditState] = useState<QualEditState>({});
  const [quantEditState, setQuantEditState] = useState<QuantEditState>({});
  const [popupType, setPopupType] = useState<PopupType>("idle");
  const [resetNonce, setResetNonce] = useState(0);
  const [saveErrorMsg, setSaveErrorMsg] = useState(
    "저장 중 오류가 발생했습니다.",
  );

  const saveMutation = useQltJajuRegisterAndSave();

  const resetPendingChanges = useCallback(() => {
    setQualEditState({});
    setQuantEditState({});
  }, []);

  const handleSelectRow = useCallback(
    (row: QltJajuWorkItem) => {
      setSelectedRow(row);
      resetPendingChanges();
    },
    [resetPendingChanges, setSelectedRow],
  );

  const handleTabChange = useCallback(
    (tab: TabValue) => {
      setActiveTab(tab);
      resetPendingChanges();
    },
    [resetPendingChanges, setActiveTab],
  );

  const handleInspectionTypeChange = useCallback(
    (type: BtnValue) => {
      setActiveToggle(type);
      resetPendingChanges();
    },
    [resetPendingChanges, setActiveToggle],
  );

  // 검사일자 — 고른 생산실적의 작업시작일자 (작업한 날 검사한다)
  const inspectionDate = (selectedRow?.makeDt ?? "").slice(0, 10);

  // Edits belong to one data context (item + class tab + inspection type).
  // The event handlers above discard them before changing that context.
  const dtlContextKey = `${selectedRow?.routItmCd ?? ""}|${selectedRow?.procLotNo ?? ""}|${inspectionDate}|${activeTab}|${activeToggle}`;

  // 하단 검사항목 — 상단의 원품번(itmCd)이 아니라 재공품코드(routItmCd)로 조회한다
  // (경식님 2026-10-23 명세 4.3: 원품번으로는 검사항목이 나오지 않는다)
  const { data: rows = [], isFetching } = useQltJajuDtlList(
    {
      itmCd: selectedRow?.routItmCd ?? "",
      inspSelfClssCd: activeTab,
      inspSelfDt: inspectionDate,
      inspTpCd: activeToggle,
    },
    { enabled: Boolean(selectedRow?.routItmCd && inspectionDate) },
  );

  const hasPendingChanges = useMemo(
    () =>
      rows.some((row) => {
        const rowKey = inspRowKey(row);
        const qual = qualEditState[rowKey];
        if (qual) {
          const originalFlags = [
            row.okFlg,
            row.okFlg2,
            row.okFlg3,
            row.okFlg4,
            row.okFlg5,
          ];
          const hasQualDiff = (
            Object.keys(qual) as ValKeyQual[]
          ).some((key) => {
            const index = Number(key.slice(3)) - 1;
            return (
              getOkFlg(qualEditState, rowKey, key, originalFlags[index]) !==
              (originalFlags[index] ?? "")
            );
          });
          if (hasQualDiff) return true;
        }

        const quant = quantEditState[rowKey];
        if (!quant) return false;
        const originalValues = [
          row.inspSelfVal,
          row.inspSelfVal2,
          row.inspSelfVal3,
          row.inspSelfVal4,
          row.inspSelfVal5,
        ];
        const originalFlags = [
          row.cfmFlg,
          row.cfmFlg2,
          row.cfmFlg3,
          row.cfmFlg4,
          row.cfmFlg5,
        ];
        return Object.keys(quant).some((key) => {
          if (key.startsWith("val")) {
            const index = Number(key.slice(3)) - 1;
            return (
              Number(quant[key as ValKeyQuant] ?? 0) !==
              Number(originalValues[index] ?? 0)
            );
          }
          const index = [
            "cfmFlg",
            "cfmFlg2",
            "cfmFlg3",
            "cfmFlg4",
            "cfmFlg5",
          ].indexOf(key);
          return (
            (quant[key as QuantCfmKey] ?? "") !==
            (originalFlags[index] ?? "")
          );
        });
      }),
    [qualEditState, quantEditState, rows],
  );

  useUnsavedChangesRegistration(hasPendingChanges);

  const handleQualStateChange = useCallback((state: QualEditState) => {
    setQualEditState(state);
  }, []);

  const handleQuantStateChange = useCallback((state: QuantEditState) => {
    setQuantEditState(state);
  }, []);

  /**
   * 저장 — 명세 6.2 의 흐름: 검사실적이 없는 항목(inspHisFlg ≠ Y)은 고객품목 그룹마다 POST 로
   * 먼저 만들고(행마다 부르지 않는다, 7.3), 이어서 고친 항목을 모두 PUT 한다.
   * 200 이어도 rtnCd NG 면 그 문구를 띄운다. 끝나면 하단을 다시 받는다
   */
  const handleSave = () => {
    if (!selectedRow || !inspectionDate || saveMutation.isPending) return;
    const edits = buildBodies(qualEditState, quantEditState, rows, inspectionDate, activeTab);
    if (edits.length === 0) return;
    const puts = edits.map((edit) => edit.body);
    const unregisteredGroups = new Set(
      edits
        .filter(({ row }) => row.inspHisFlg !== "Y")
        .map(({ row }) => row.custItmCd ?? ""),
    );
    const posts: PostQltJajuBody[] = [...unregisteredGroups].map((custItmCd) => ({
      itmCd: selectedRow.routItmCd,
      custItmCd,
      gbn: activeTab,
      inspDt: inspectionDate,
    }));
    saveMutation.mutate(
      { posts, puts },
      {
        onSuccess: () => {
          setQualEditState({});
          setQuantEditState({});
          setResetNonce((n) => n + 1);
          setPopupType("save-done");
        },
        onError: (error) => {
          // rtnCd NG 는 서버 문구가 Error 로, 400 · 422 는 응답 본문의 문구로 온다
          const fallback = "저장 중 오류가 발생했습니다.";
          setSaveErrorMsg(
            isAxiosError(error)
              ? extractApiErrorMessage(error, fallback)
              : error instanceof Error && error.message
                ? error.message
                : fallback,
          );
          setPopupType("save-error");
        },
      },
    );
  };

  // [1706] 리뷰 확답(유진선 2026-07-25): 재공품목록(마스터)에 추가 기능은 필요 없다.
  // 조회/검사 전용 화면이므로 리본에서 '추가'를 제거하고 인쇄/저장만 남긴다.
  useRegisterRibbon([
    {
      key: "print",
      onClick: () => window.print(),
    },
    {
      key: "save",
      onClick: handleSave,
      disabled: !hasPendingChanges || saveMutation.isPending,
    },
  ]);

  return (
    <div className="layout frequent-inspection-layout">
      {/* VER.3 [1706] Figma 6097:52103 — 라벨 '날짜', 바코드 placeholder */}
      <FilterGroup
        mainLabel="날짜"
        searchLabel="바코드"
        searchPlaceholder="스캔 또는 입력해주세요"
        presetEnd="nextWeek"
        // 다른 메뉴에 갔다 와도 날짜 · 바코드가 남는다 (검수3 #29)
        rememberInTab
      />
      <main className="container frequent-inspection-page">
        <ResizableLayout
          axis="y"
          className="frequent-inspection-page__split"
          first={
            <div className="frequent-inspection-page__top">
              <WorkProcessListTable onRowClick={handleSelectRow} />
            </div>
          }
          second={
            <div className="frequent-inspection-page__bottom">
              {/* VER.4 탭 ([1304] 시안 7402:148658, 유진선 2026-10-27) — 패널 맨 위에 초물/중물/종물,
                  그 아래 정성적/정량적 검사, 그 아래 `전체 N건` 줄. 예전에는 초물/중물/종물이
                  패널 밖 회색 폴더 탭이었다 (VER.3 6097:52103) */}
              <div className="frequent-inspection-page__content panel">
                <div className="panel-tabs" role="tablist">
                  {tabs.map((tab) => (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.value}
                      className={`panel-tabs__tab${activeTab === tab.value ? " is-active" : ""}`}
                      onClick={() => handleTabChange(tab.value as TabValue)}
                    >
                      {tab.text}
                    </button>
                  ))}
                </div>
                <div className="panel-tabs frequent-inspection-page__type-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeToggle === "S"}
                    className={`panel-tabs__tab${activeToggle === "S" ? " is-active" : ""}`}
                    onClick={() => handleInspectionTypeChange("S")}
                  >
                    정성적 검사
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeToggle === "N"}
                    className={`panel-tabs__tab${activeToggle === "N" ? " is-active" : ""}`}
                    onClick={() => handleInspectionTypeChange("N")}
                  >
                    정량적 검사
                  </button>
                </div>
                {/* 시안 6097:52322 — `전체 N건` 줄 오른쪽에 검색·인쇄 아이콘 (디테일 리스트).
                    제목은 위 탭이 대신한다 */}
                <PanelHeader
                  className="panel-tabs__count"
                  title=""
                  count={rows.length}
                  showDivider={false}
                  // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
                  onSearch={() => {}}
                />
                {activeToggle === "S" ? (
                  <QualitativeTestingTable
                    key={`qual|${dtlContextKey}|${resetNonce}`}
                    rows={rows}
                    isLoading={isFetching}
                    onStateChange={handleQualStateChange}
                  />
                ) : (
                  <QuantitativeTestingTable
                    key={`quant|${dtlContextKey}|${resetNonce}`}
                    rows={rows}
                    isLoading={isFetching}
                    onStateChange={handleQuantStateChange}
                  />
                )}
              </div>
            </div>
          }
          initialRatio={0.5}
          minFirstSize={240}
          minSecondSize={240}
        />
      </main>

      {popupType === "save-done" && (
        <ConfirmPopup
          isOpen
          text="저장되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("idle")}
          onConfirm={() => setPopupType("idle")}
        />
      )}

      {popupType === "save-error" && (
        <ConfirmPopup
          isOpen
          text={saveErrorMsg}
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("idle")}
          onConfirm={() => setPopupType("idle")}
        />
      )}
    </div>
  );
};
