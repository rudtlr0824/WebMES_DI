import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout, Select } from "@/shared";
import { apiClient, extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useSysCodeByClass } from "@/entities/sys-code";
import {
  QLT_TMP_BAD_GBN,
  defectChanges,
  fromBadItem,
  newDefectLine,
  queryKeys as qltTmpKeys,
  toBadKey,
  toBadRequest,
  useQltTmpBadList,
  useQltTmpList,
  useSaveQltTmp,
  validateDefects,
  type DefectLine,
} from "@/entities/qlt-tmp";
import { ImportInspectionForm } from "@/features/import-inspection";
import { MaterialInspectionGrid } from "./ui/material-inspection-grid/MaterialInspectionGrid";
import {
  DefectiveTable,
  type DefectiveTableHandle,
} from "./ui/defective-table/DefectiveTable";
import { toMaterialInspectionRow } from "./model/map";
import {
  QUANTITY_PATTERN,
  VERDICT_OPTIONS,
  defectOwnerOf,
  fromInspection,
  isSameDraft,
  toUpdateRequest,
  type CodeOption,
  type InspectionDraft,
} from "./model/draft";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 사업장 — `100` (공통코드 L-999). 경식님 2026-10-26: 예전 `001` 데이터가 모두 `100` 으로
 * 바뀌는 중이다 (10-26 에는 `100` 으로 0 건 · `001` 로 5 건이었다)
 */
const AREA_CD = "100";

/**
 * 코드 분류 — 2026-10-22 RI261009-0002 에 코드를 저장해 보고 목록이 돌려준 이름으로 맞췄다
 * (규격검사 `100` → `OK`, 도막두께 `200` → `NG`). 두 칸은 10-30 부터 숨기지만, 목록이
 * 이름으로 주는 값을 코드로 바꿔 그대로 보내야 해서 코드는 계속 받는다
 */
const SIZE_INSPECTION_CLSS = "L-1000"; // 치수검사 — OK · NG
const PAINT_THICKNESS_CLSS = "L-1001"; // 도장두께 — OK · NG · NA
const DEFECT_CODE_CLSS = "Q-002"; // 불량코드
/** 검사항목 — 경식님 10-30: 출하검사와 같은 Q-011 콤보 */
const INSPECTION_ITEM_CLSS = "Q-011";
/** 조회단 `판정` — 경식님 10-28: 공통코드 L-1000 으로 채운다 (하드코딩 금지). 지금은 Y 합격 · N 불합격 */
const VERDICT_FILTER_CLSS = "L-1000";

/** `GET /cd/co-call` — 조회단 `거래처` (경식님 10-28: 받은 목록이 아니라 이 API 로) */
type CoCallItem = { coNo: string; coNm: string | null };
const useCoCallList = () =>
  useQuery({
    queryKey: ["co-call"],
    queryFn: async () => {
      const response = await apiClient.get<{ data?: CoCallItem[] }>("/cd/co-call");
      return response.data?.data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

const toOptions = (codes: { clssCd: string; clssDesc: string }[] | undefined): CodeOption[] =>
  (codes ?? []).map((code) => ({ label: code.clssDesc.trim(), value: code.clssCd }));

/** 서버 업무 오류 문구 — 200 인데 rtnCd 가 OK 가 아니면 그 문구가 Error 로 온다 */
const errorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) return extractApiErrorMessage(error, fallback);
  return error instanceof Error && error.message ? error.message : fallback;
};

/**
 * [1700] 수입검사 (예전 메뉴명 자재수입검사, 검수4 #44) — 목록 `GET /qlt/tmp/list` · 불량 유형 `GET /qlt/tmp/bad/list`
 * (2026-10-21 1단계: 조회). 2026-10-22 2단계: 아래 `수입검사` 칸을 고쳐 `저장` 하면
 * `PUT /qlt/tmp` (한 건을 통째로 보낸다), 리본 `행추가` · `행삭제` 는 `불량 유형` 줄 —
 * 새 줄은 `저장` 때 `POST /qlt/tmp/bad`, 고친 수량은 `PUT`, 저장된 줄 삭제는 확인 후 바로
 * `DELETE`.
 *
 * 리본 조건 — VER.3 템플릿 열에 맞춘 2×2 ([1201] · [1604] 와 같은 열):
 * 윗줄 `가입고일자` 기간 · `거래처`, 아랫줄 `검색` · `판정`.
 * 기간 · 거래처 · 판정은 `검색` 을 눌러야 걸리고(거래처 · 판정 코드는 목록 API 의 coCd ·
 * insp_flg 로 간다), `검색` 칸 글자는 바로 거른다.
 *
 * 경식님 [Front] 수정사항 확인(26-10-28): 불량 유형 구분은 `M`, 행삭제는 화면에서만 빼고
 * `저장` 때 지운다. 저장하지 않고 다른 건을 고르거나 다시 조회하면 고친 것은 모두 취소된다.
 */
export const MaterialImportInspection = () => {
  const [searchText, setSearchText] = useState("");
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [customer, setCustomer] = useTabState("customer", "");
  const [verdict, setVerdict] = useTabState("verdict", "");
  const [applied, setApplied] = useTabState("applied", { customer: "", verdict: "" });
  const [selectedId, setSelectedId] = useTabState<string | null>("selectedId", null);
  const filterValues = useFilter((s) => s.values);

  const queryClient = useQueryClient();
  const listQuery = useQltTmpList({
    areaCd: AREA_CD,
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    coCd: applied.customer,
    insp_flg: applied.verdict,
  });
  const allRows = useMemo(
    () => (listQuery.data ?? []).map(toMaterialInspectionRow),
    [listQuery.data],
  );

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "수입검사 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  // 조회단 `거래처` · `판정` — 맨 위는 `전체` (빈 값 = 조건 없음)
  const coCallQuery = useCoCallList();
  const customerOptions = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(coCallQuery.data ?? [])
        .filter((co) => co.coNo)
        .map((co) => ({ label: co.coNm || co.coNo, value: co.coNo })),
    ],
    [coCallQuery.data],
  );
  const verdictFilterQuery = useSysCodeByClass(VERDICT_FILTER_CLSS);
  const verdictFilterOptions = useMemo(
    () => [{ label: "전체", value: "" }, ...toOptions(verdictFilterQuery.data)],
    [verdictFilterQuery.data],
  );

  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return allRows.filter(
      (row) =>
        !term ||
          [
            row.receiptDate,
            row.orderNo,
            row.itemCode,
            row.itemName,
            row.specification,
            row.verdictText,
            row.remarks,
          ]
            .join(" ")
            .toLowerCase()
            .includes(term),
    );
  }, [allRows, searchText]);

  // 고른 줄이 목록에서 빠지면(조건을 바꾼 경우) 아래는 비운다
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const inspection = selected?.source ?? null;

  // ---------- 코드 ----------
  const szInspQuery = useSysCodeByClass(SIZE_INSPECTION_CLSS);
  const paintQuery = useSysCodeByClass(PAINT_THICKNESS_CLSS);
  const defectCodeQuery = useSysCodeByClass(DEFECT_CODE_CLSS);
  const inspectionItemQuery = useSysCodeByClass(INSPECTION_ITEM_CLSS);
  const codeOptions = useMemo(
    () => ({
      szInsp: toOptions(szInspQuery.data),
      paint: toOptions(paintQuery.data),
    }),
    [szInspQuery.data, paintQuery.data],
  );
  const formOptions = useMemo(
    () => ({
      verdict: VERDICT_OPTIONS,
      inspectionItem: toOptions(inspectionItemQuery.data),
    }),
    [inspectionItemQuery.data],
  );
  const defectCodeOptions = useMemo(
    () => toOptions(defectCodeQuery.data),
    [defectCodeQuery.data],
  );

  // ---------- 고른 건의 수입검사 · 불량 유형 ----------
  const badQuery = useQltTmpBadList(
    inspection
      ? {
          inspNo: inspection.inaudTmpNo,
          inspSeq: inspection.inaudTmpSeq,
          gbn: QLT_TMP_BAD_GBN.import,
        }
      : null,
  );
  const savedLines = useMemo(
    () => (badQuery.data ?? []).map((item) => fromBadItem(item, QLT_TMP_BAD_GBN.import)),
    [badQuery.data],
  );
  // 그리드에는 사본을 준다 — 셀 편집이 끝나면 DevExtreme 가 행 객체를 직접 고치는데, 받은 줄을
  // 그대로 넘기면 비교 기준(savedLines)의 수량까지 바뀌어 고쳐도 `저장` 이 켜지지 않았다
  const gridLines = useMemo(() => savedLines.map((line) => ({ ...line })), [savedLines]);
  const baseDraft = useMemo(
    () => (inspection ? fromInspection(inspection, codeOptions) : null),
    [inspection, codeOptions],
  );

  // 화면에서 고친 내용 — 고른 건에만 붙는다
  const [edit, setEdit] = useState<{
    id: string;
    draft: InspectionDraft | null;
    lines: DefectLine[] | null;
  } | null>(null);
  const current = edit && selected && edit.id === selected.id ? edit : null;
  const draft = current?.draft ?? baseDraft;
  const lines = current?.lines ?? gridLines;
  const draftChanged = Boolean(draft && baseDraft && !isSameDraft(draft, baseDraft));
  const changes = defectChanges(lines, savedLines);
  const isDirty =
    draftChanged ||
    changes.added.length > 0 ||
    changes.edited.length > 0 ||
    changes.removed.length > 0;
  useUnsavedChangesRegistration(isDirty);

  const [lineKey, setLineKey] = useState<string | null>(null);
  const selectedLine = lines.find((line) => line.key === lineKey) ?? null;
  const newCounter = useRef(0);

  const saveMutation = useSaveQltTmp();

  /** 저장하지 않은 수정 · 행추가 · 행삭제를 버린다 — 다른 건을 고르거나 다시 조회할 때 */
  const discardEdits = () => {
    setEdit(null);
    setLineKey(null);
  };

  // 고친 내용은 늘 가장 최근 값에서 이어 붙인다 — 판정을 고르며 검사일을 채우면 DevExtreme
  // 날짜 칸이 이전 값을 든 핸들러로 변경 이벤트를 다시 내서, 렌더 때의 값으로 덮으면
  // 방금 고른 판정이 지워졌다 (2026-10-22)
  const changeDraft = (
    update: Partial<InspectionDraft> | ((draft: InspectionDraft) => Partial<InspectionDraft>),
  ) => {
    if (!selected || !baseDraft) return;
    const id = selected.id;
    setEdit((prev) => {
      const same = prev && prev.id === id ? prev : null;
      const from = same?.draft ?? baseDraft;
      const patch = typeof update === "function" ? update(from) : update;
      const next = { ...from, ...patch };
      // 판정을 고르면 비어 있는 검사일을 오늘로 채운다
      if (patch.inspFlg && !next.inspDt) next.inspDt = dayjs().format("YYYY-MM-DD");
      return { id, draft: next, lines: same?.lines ?? null };
    });
  };

  const changeLines = (update: (lines: DefectLine[]) => DefectLine[]) => {
    if (!selected) return;
    const id = selected.id;
    setEdit((prev) => {
      const same = prev && prev.id === id ? prev : null;
      return { id, draft: same?.draft ?? null, lines: update(same?.lines ?? gridLines) };
    });
  };

  const addLine = () => {
    if (!selected) return;
    newCounter.current += 1;
    const line = newDefectLine(newCounter.current, QLT_TMP_BAD_GBN.import);
    changeLines((prev) => [...prev, line]);
    setLineKey(line.key);
  };

  // 행삭제 — 화면에서만 뺀다. 저장된 줄은 `저장` 때 서버에서 지운다 (경식님 10-28)
  const removeLine = () => {
    if (!selectedLine) return;
    changeLines((prev) => prev.filter((line) => line.key !== selectedLine.key));
    setLineKey(null);
  };

  const save = () => {
    if (!inspection || !draft || !isDirty || saveMutation.isPending) return;
    const message = validateDefects(lines, [...changes.added, ...changes.edited]);
    if (message) {
      toast.error(message);
      return;
    }
    const owner = defectOwnerOf(inspection);
    saveMutation.mutate(
      {
        inspection: draftChanged
          ? toUpdateRequest(inspection, draft, formOptions.inspectionItem)
          : null,
        badDeletes: changes.removed.map((line) => toBadKey(owner, line)),
        badInserts: changes.added.map((line) => toBadRequest(owner, line)),
        badUpdates: changes.edited.map((line) => toBadRequest(owner, line)),
      },
      {
        onSuccess: () => {
          setEdit(null);
          setLineKey(null);
          toast.success("저장되었습니다.");
        },
        onError: (error) => toast.error(errorMessage(error, "저장하지 못했습니다.")),
      },
    );
  };

  // `저장` — 불량 유형의 열린 칸부터 그리드에 넣고, 그 값이 상태에 들어간 다음 렌더에서
  // 저장한다. 바로 save() 를 부르면 이 렌더의 (입력 전) 줄로 검사해 수량이 비어 보였다
  const defectTableRef = useRef<DefectiveTableHandle>(null);
  const [saveRequest, setSaveRequest] = useState(0);
  const requestSave = async () => {
    await defectTableRef.current?.flushEdits();
    setSaveRequest((n) => n + 1);
  };
  const saveLatest = useEffectEvent(save);
  useEffect(() => {
    if (saveRequest > 0) saveLatest();
  }, [saveRequest]);

  useRegisterRibbon([
    // 행추가 · 행삭제 — 아래 `불량 유형` 줄
    { key: "rowAdd", onClick: addLine, disabled: !selected },
    { key: "rowDelete", onClick: removeLine, disabled: !selectedLine },
    {
      key: "save",
      onClick: () => void requestSave(),
      disabled: !isDirty || saveMutation.isPending,
    },
    // B-pattern: 인쇄는 리본에 (printLast 가 맨 끝으로 보낸다)
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      {/* VER.3 템플릿 라벨은 띄어쓰기 없이. 예전에는 `검색` 이 아무것도 거르지 않았다 */}
      <FilterGroup
        mainLabel="가입고일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          discardEdits();
          // 조건이 바뀌면 새 조건으로 받고, 같으면 다시 받는다
          if (applied.customer === customer && applied.verdict === verdict) {
            void queryClient.invalidateQueries({ queryKey: qltTmpKeys.all });
          } else {
            setApplied({ customer, verdict });
          }
        }}
        searchTrailing={
          <div className="bom-registration__filter material-inspection__filter-field">
            <div className="bom-select__wrapper">
              <span className="bom-select__label">판정</span>
              <Select
                className="bom-filter__select material-inspection__filter-select"
                data={verdictFilterOptions}
                loading={verdictFilterQuery.isLoading}
                value={verdict}
                onChange={setVerdict}
              />
            </div>
          </div>
        }
      >
        <div className="bom-registration__filter material-inspection__filter-field">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">거래처</span>
            <Select
              className="bom-filter__select material-inspection__filter-select"
              data={customerOptions}
              loading={coCallQuery.isLoading}
              value={customer}
              onChange={setCustomer}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container material-inspection">
        <ResizableLayout
          axis="y"
          className="material-inspection__outer-split"
          first={
            <MaterialInspectionGrid
              rows={rows}
              isFetching={listQuery.isFetching}
              selectedId={selected?.id ?? null}
              onSelect={(id) => {
                // 다른 건을 고르면 저장하지 않은 수정 · 행추가 · 행삭제는 취소된다 (경식님 10-28)
                if (id !== selectedId) discardEdits();
                setSelectedId(id);
              }}
            />
          }
          second={
            <ResizableLayout
              className="material-inspection__bottom-split"
              first={
                <ImportInspectionForm
                  inspectionKey={selected?.id ?? null}
                  values={draft}
                  onChange={changeDraft}
                  options={formOptions}
                  quantityPattern={QUANTITY_PATTERN}
                />
              }
              second={
                <DefectiveTable
                  ref={defectTableRef}
                  lines={lines}
                  isFetching={badQuery.isFetching}
                  hasInspection={Boolean(selected)}
                  selectedKey={lineKey}
                  onSelect={setLineKey}
                  onLineChange={(key, patch) =>
                    changeLines((prev) =>
                      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
                    )
                  }
                  codeOptions={defectCodeOptions}
                />
              }
              initialRatio={0.5}
              minFirstSize={360}
              minSecondSize={360}
            />
          }
          initialRatio={0.5}
          minFirstSize={220}
          minSecondSize={220}
        />
      </main>
    </div>
  );
};
