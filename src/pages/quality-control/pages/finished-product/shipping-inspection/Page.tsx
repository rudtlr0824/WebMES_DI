import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { PanelHeader, ResizableLayout } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useSysCodeByClass } from "@/entities/sys-code";
import {
  queryKeys as qltSlOutInspKeys,
  useQltSlOutInspList,
  useUpdateQltSlOutInsp,
} from "@/entities/qlt-out-insp";
import {
  QLT_TMP_BAD_GBN,
  defectChanges,
  fromBadItem,
  newDefectLine,
  toBadKey,
  toBadRequest,
  useQltTmpBadList,
  useSaveQltTmp,
  validateDefects,
  type DefectLine,
  type DefectOwner,
} from "@/entities/qlt-tmp";
import { ShippingInspectionTable } from "./ui/Table";
import { DefectLinesTable } from "./ui/defect-type/DefectLinesTable";
import {
  ShippingInspectionModal,
  type InspectionInput,
} from "./ui/inspection-modal/ShippingInspectionModal";
import { JUDGEMENT_OPTIONS, matchesSearch, toShippingInspectionRows } from "./model/map";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

const INSPECTION_ITEM_CLSS = "Q-011"; // 검사항목 — 001 검사구분1 …
const DEFECT_CODE_CLSS = "Q-002"; // 불량코드

const toOptions = (codes: { clssCd: string; clssDesc: string }[] | undefined) =>
  (codes ?? []).map((code) => ({ label: code.clssDesc.trim(), value: code.clssCd }));

/** 서버 업무 오류 문구 — 200 인데 rtnCd 가 OK 가 아니면 그 문구가 Error 로 온다 */
const errorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) return extractApiErrorMessage(error, fallback);
  return error instanceof Error && error.message ? error.message : fallback;
};

/**
 * [1701] 완제품 출하검사 — 시안 7069:69525 (유진선 2026-10-23: 조회 `수주일자`,
 * 작업지시번호 · 지시수량 · 생산수량 삭제). 경식님 2026-10-23 노션 답변대로
 * 목록은 `GET /qlt/sl-out-insp/list`, 품질검사(`출하검사` 팝업)는 `PUT /qlt/sl-out-insp`.
 * 기간은 `검색` 을 눌러야 조회 조건이 되고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 *
 * 경식님 [Front] 수정사항 확인(26-10-28):
 * - 팝업의 `비고` → `검사항목` 콤보 (Q-011). 고른 코드는 품질검사 API 의 itmRmk 로 간다 —
 *   API 에 검사항목 칸이 따로 없다.
 * - 불량유형은 [1700] 수입검사와 똑같이 `/qlt/tmp/bad` (구분 G). 검사번호 · 순번은 수주번호 ·
 *   순번이다 (목록의 inspNo 는 모두 비어 있다). 행추가 · 행삭제는 화면에만 남고 `저장` 때 보낸다.
 *   저장하지 않고 다른 건을 고르거나 다시 조회하면 취소된다.
 */
export const ShippingInspection = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedId, setSelectedId] = useTabState<string | null>("selectedId", null);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  // 조회단 `검색` — 출하검사 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");
  const filterValues = useFilter((s) => s.values);

  const queryClient = useQueryClient();
  const listQuery = useQltSlOutInspList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
  });
  const updateMutation = useUpdateQltSlOutInsp();

  const inspectionItemQuery = useSysCodeByClass(INSPECTION_ITEM_CLSS);
  const inspectionItemOptions = useMemo(
    () => toOptions(inspectionItemQuery.data),
    [inspectionItemQuery.data],
  );
  const defectCodeQuery = useSysCodeByClass(DEFECT_CODE_CLSS);
  const defectCodeOptions = useMemo(
    () => toOptions(defectCodeQuery.data),
    [defectCodeQuery.data],
  );

  const allRows = useMemo(
    () => toShippingInspectionRows(listQuery.data ?? []),
    [listQuery.data],
  );
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  // ---------- 고른 건의 불량유형 (구분 G) ----------
  const owner: DefectOwner | null = selected
    ? { inspNo: selected.slRlseNo, inspSeq: selected.slRlseSeq }
    : null;
  const badQuery = useQltTmpBadList(
    owner
      ? {
          inspNo: owner.inspNo,
          inspSeq: String(owner.inspSeq),
          gbn: QLT_TMP_BAD_GBN.shipping,
        }
      : null,
  );
  const savedLines = useMemo(
    () => (badQuery.data ?? []).map((item) => fromBadItem(item, QLT_TMP_BAD_GBN.shipping)),
    [badQuery.data],
  );
  // 그리드에는 사본을 준다 — 셀 편집이 행 객체를 직접 고쳐 비교 기준이 바뀌지 않게 ([1700] 과 같다)
  const gridLines = useMemo(() => savedLines.map((line) => ({ ...line })), [savedLines]);

  // 화면에서 고친 불량유형 — 고른 건에만 붙는다
  const [edit, setEdit] = useState<{ id: string; lines: DefectLine[] } | null>(null);
  const lines = edit && selected && edit.id === selected.id ? edit.lines : gridLines;
  const changes = defectChanges(lines, savedLines);
  const isDirty =
    changes.added.length > 0 || changes.edited.length > 0 || changes.removed.length > 0;
  useUnsavedChangesRegistration(isDirty);

  const [lineKey, setLineKey] = useState<string | null>(null);
  const selectedLine = lines.find((line) => line.key === lineKey) ?? null;
  const newCounter = useRef(0);
  const saveMutation = useSaveQltTmp();

  /** 저장하지 않은 행추가 · 수량 수정 · 행삭제를 버린다 — 다른 건을 고르거나 다시 조회할 때 */
  const discardEdits = () => {
    setEdit(null);
    setLineKey(null);
  };

  const changeLines = (update: (lines: DefectLine[]) => DefectLine[]) => {
    if (!selected) return;
    const id = selected.id;
    setEdit((prev) => ({
      id,
      lines: update(prev && prev.id === id ? prev.lines : gridLines),
    }));
  };

  const addLine = () => {
    if (!selected) return;
    newCounter.current += 1;
    const line = newDefectLine(newCounter.current, QLT_TMP_BAD_GBN.shipping);
    changeLines((prev) => [...prev, line]);
    setLineKey(line.key);
  };

  // 행삭제 — 화면에서만 뺀다. 저장된 줄은 `저장` 때 서버에서 지운다
  const removeLine = () => {
    if (!selectedLine) return;
    changeLines((prev) => prev.filter((line) => line.key !== selectedLine.key));
    setLineKey(null);
  };

  const saveDefects = () => {
    if (!owner || !isDirty || saveMutation.isPending) return;
    const message = validateDefects(lines, [...changes.added, ...changes.edited]);
    if (message) {
      toast.error(message);
      return;
    }
    saveMutation.mutate(
      {
        inspection: null,
        badDeletes: changes.removed.map((line) => toBadKey(owner, line)),
        badInserts: changes.added.map((line) => toBadRequest(owner, line)),
        badUpdates: changes.edited.map((line) => toBadRequest(owner, line)),
      },
      {
        onSuccess: () => {
          discardEdits();
          toast.success("저장되었습니다.");
        },
        onError: (error) => toast.error(errorMessage(error, "저장하지 못했습니다.")),
      },
    );
  };

  /** 저장된 비고가 검사항목 코드면 그 코드, 아니면 (수주 비고 등) 고르지 않은 채로 연다 */
  const savedInspectionItem =
    selected && inspectionItemOptions.some((o) => o.value === selected.remark)
      ? selected.remark
      : "";

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "출하검사 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  const saveInspection = (value: InspectionInput) => {
    if (!selected) return;
    if (!value.inspectionDate) {
      toast.error("검사일을 입력해주세요.");
      return;
    }
    if (!value.judgement) {
      toast.error("판정을 선택해주세요.");
      return;
    }
    updateMutation.mutate(
      {
        slRlseNo: selected.slRlseNo,
        slRlseSeq: selected.slRlseSeq,
        inspDt: value.inspectionDate,
        inspFlg: value.judgement,
        inspQty: value.inspectionQty,
        // 검사항목을 고르면 그 코드, 안 고르면 원래 비고를 그대로 둔다 — 비우면 수주 비고가 지워진다.
        // 검사항목 코드를 지운 경우만 비운다
        itmRmk:
          value.inspectionItem ||
          (savedInspectionItem ? null : selected.remark.trim() || null),
      },
      {
        onSuccess: () => {
          toast.success("저장되었습니다.");
          setInspectionOpen(false);
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "출하검사를 저장하지 못했습니다.")),
      },
    );
  };

  // VER.3 [1701] — 화면 고유 버튼 "출하검사" 는 리본 왼쪽 그룹, 아이콘 없이 텍스트만.
  // 마스터 행을 골라야 활성화되고, 누르면 출하검사(품질검사) 팝업이 열린다 (Figma 6220:59919).
  // 행추가 · 행삭제 · 저장은 아래 불량유형 줄 — 행삭제는 불량유형 줄을 골랐을 때만 켜진다.
  useRegisterRibbon([
    {
      key: "custom",
      id: "shipping-inspection",
      // 줄바꿈 위치는 Figma 시안 그대로 (출하 / 검사)
      label: "출하\n검사",
      disabled: !selected,
      onClick: () => setInspectionOpen(true),
    },
    { key: "rowAdd", disabled: !selected, onClick: addLine },
    { key: "rowDelete", disabled: !selectedLine, onClick: removeLine },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      disabled: !isDirty || saveMutation.isPending,
      onClick: saveDefects,
    },
  ]);

  return (
    <div className="layout">
      {/* 시안 7069:69525 — 윗줄 `수주일자` 기간, 아랫줄 `검색` */}
      <FilterGroup
        mainLabel="수주일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          // 다시 조회하면 저장하지 않은 불량유형 수정은 취소된다 — 기간이 같아도 다시 받는다
          discardEdits();
          void queryClient.invalidateQueries({ queryKey: qltSlOutInspKeys.all });
        }}
      />
      <main className="container shipping-inspection">
        {/* VER.3 [1701]: 시안은 출하검사 목록과 불량유형을 같은 높이로 나눈다
            (Figma 6220:59930 / 6220:59986 — 둘 다 444) */}
        <ResizableLayout
          axis="y"
          first={
            <div className="shipping-inspection__panel panel">
              <PanelHeader title="출하검사 목록" count={rows.length} />
              <ShippingInspectionTable
                rows={rows}
                isFetching={listQuery.isFetching}
                restoreId={selectedId}
                onSelectionChange={(row) => {
                  const id = row?.id ?? null;
                  if (id !== selectedId) discardEdits();
                  setSelectedId(id);
                }}
              />
            </div>
          }
          second={
            <DefectLinesTable
              lines={lines}
              isFetching={badQuery.isFetching}
              hasSelection={Boolean(selected)}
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
          minFirstSize={220}
          minSecondSize={180}
        />
      </main>

      <ShippingInspectionModal
        open={inspectionOpen}
        onClose={() => setInspectionOpen(false)}
        judgementOptions={JUDGEMENT_OPTIONS}
        inspectionItemOptions={inspectionItemOptions}
        initialValue={
          selected
            ? {
                // 검사 전이면 오늘로 연다
                inspectionDate: selected.inspectionDate || dayjs().format("YYYY-MM-DD"),
                judgement: selected.inspFlg === "Y" || selected.inspFlg === "N" ? selected.inspFlg : "",
                // 수주 비고는 채우지 않는다 — 저장된 검사항목 코드만 고른 채로 연다
                inspectionItem: savedInspectionItem,
              }
            : undefined
        }
        onSave={saveInspection}
        saving={updateMutation.isPending}
      />
    </div>
  );
};
