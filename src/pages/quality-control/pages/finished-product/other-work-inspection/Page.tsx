import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { PanelHeader, ResizableLayout, Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useSysCodeByClass } from "@/entities/sys-code";
import {
  queryKeys as qltEtcInspKeys,
  useQltEtcInspList,
  useUpdateQltEtcInsp,
} from "@/entities/qlt-etc-insp";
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
import { OtherWorkInspectionTable } from "./ui/Table";
import {
  QualityInspectionModal,
  type QualityInspectionInput,
} from "./ui/inspection-modal/QualityInspectionModal";
import { matchesSearch, toWorkOrderRows } from "./model/map";
// [1701] 출하검사와 같은 불량유형 표 (구분만 E)
import { DefectLinesTable } from "../shipping-inspection/ui/defect-type/DefectLinesTable";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

const DEFECT_CODE_CLSS = "Q-002"; // 불량코드

/** 서버 업무 오류 문구 — 200 인데 rtnCd 가 OK 가 아니면 그 문구가 Error 로 온다 */
const errorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) return extractApiErrorMessage(error, fallback);
  return error instanceof Error && error.message ? error.message : fallback;
};

/**
 * 조회단 `구분` — 공통코드 L-1000 (맨 위 `전체`, 하드코딩 금지). 검수3 #41 · #42 하산 2026-11-06
 * "L-1000 은 구분 필터에 연결". [1703] 수입검사 현황과 같은 코드 · 같은 방식 — 고른 값은
 * `검색` 을 눌러야 목록 API 의 `insp_flg` 로 간다
 */
const DIVISION_CLSS = "L-1000";

/**
 * [1702] 계획생산 작업검사 (예전 기타작업검사, 경식님 2026-10-27 이름 변경 · API 배포).
 * 목록은 `GET /qlt/etc-insp/list` (기타지시 LOT 분할 건), 리본 `품질검사` 는 `PUT /qlt/etc-insp`.
 * 화면 틀은 VER.3 [1701] 출하검사와 같다 (구버전 시안 3824:55909 의 내용). 기간은 `검색` 을
 * 눌러야 조회 조건이 되고, `검색` 칸 글자는 받은 목록을 바로 거른다.
 *
 * 아래 불량유형은 [1701] 출하검사와 똑같이 `/qlt/tmp/bad` — 구분 E, 검사번호 · 순번은 LOT
 * 분할번호 · 순번 (노션 [영업관리 / 품질관리 신규메뉴 개발 확인건] 10장, 검수3 #52 · #110
 * "행추가, 삭제 버튼 기능 안함"). 행추가 · 행삭제는 화면에만 남고 `저장` 때 보낸다.
 * 저장하지 않고 다른 건을 고르거나 다시 조회하면 취소된다.
 */
export const OtherWorkInspection = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedId, setSelectedId] = useTabState<string | null>("selectedId", null);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  // 조회단 `검색` — 목록을 화면에서 거른다 (지우면 원래 목록)
  const [searchText, setSearchText] = useState("");
  const filterValues = useFilter((s) => s.values);
  const queryClient = useQueryClient();
  const [division, setDivision] = useTabState("division", "");
  const [appliedDivision, setAppliedDivision] = useTabState("appliedDivision", "");

  const divisionQuery = useSysCodeByClass(DIVISION_CLSS);
  const divisionOptions = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(divisionQuery.data ?? []).map((code) => ({
        label: code.clssDesc.trim(),
        value: code.clssCd,
      })),
    ],
    [divisionQuery.data],
  );

  const listQuery = useQltEtcInspList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    insp_flg: appliedDivision,
  });
  const updateMutation = useUpdateQltEtcInsp();

  const defectCodeQuery = useSysCodeByClass(DEFECT_CODE_CLSS);
  const defectCodeOptions = useMemo(
    () =>
      (defectCodeQuery.data ?? []).map((code) => ({
        label: code.clssDesc.trim(),
        value: code.clssCd,
      })),
    [defectCodeQuery.data],
  );

  const allRows = useMemo(() => toWorkOrderRows(listQuery.data ?? []), [listQuery.data]);
  const rows = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? allRows.filter((row) => matchesSearch(row, term)) : allRows;
  }, [allRows, searchText]);
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  // ---------- 고른 건의 불량유형 (구분 E) ----------
  const owner: DefectOwner | null = selected
    ? { inspNo: selected.lotDivNo, inspSeq: selected.lotDivSeq }
    : null;
  const badQuery = useQltTmpBadList(
    owner
      ? {
          inspNo: owner.inspNo,
          inspSeq: String(owner.inspSeq),
          gbn: QLT_TMP_BAD_GBN.planned,
        }
      : null,
  );
  const savedLines = useMemo(
    () => (badQuery.data ?? []).map((item) => fromBadItem(item, QLT_TMP_BAD_GBN.planned)),
    [badQuery.data],
  );
  // 그리드에는 사본을 준다 — 셀 편집이 행 객체를 직접 고쳐 비교 기준이 바뀌지 않게 ([1701] 과 같다)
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
    const line = newDefectLine(newCounter.current, QLT_TMP_BAD_GBN.planned);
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

  useEffect(() => {
    if (listQuery.isError) {
      toast.error(
        extractApiErrorMessage(listQuery.error, "계획생산 작업검사 목록을 불러오지 못했습니다."),
      );
    }
  }, [listQuery.isError, listQuery.error]);

  const saveInspection = (value: QualityInspectionInput) => {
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
        lotDivNo: selected.lotDivNo,
        lotDivSeq: selected.lotDivSeq,
        inspDt: value.inspectionDate,
        inspFlg: value.judgement,
        gdQty: value.goodQty,
        badQty: value.defectiveQty,
        inspDesc: value.remark.trim() || null,
        // 화면에서 고치지 않는 칸은 받은 값 그대로
        mtrlMakeDt: selected.mtrlMakeDt,
        lotNo: selected.lotNo,
      },
      {
        onSuccess: () => {
          toast.success("저장되었습니다.");
          setInspectionOpen(false);
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "품질검사를 저장하지 못했습니다.")),
      },
    );
  };

  // [1701] 과 같은 구성 — 행추가 · 행삭제 · 저장은 아래 불량유형 줄.
  // 행삭제는 불량유형 줄을 골랐을 때만 켜진다
  useRegisterRibbon([
    {
      key: "custom",
      id: "quality-inspection",
      label: "품질\n검사",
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
      {/* VER.3 템플릿 라벨은 띄어쓰기 없이 */}
      <FilterGroup
        mainLabel="작업지시일자"
        onSearchChange={setSearchText}
        onSearchClick={() => {
          // 다시 조회하면 저장하지 않은 불량유형 수정은 취소된다
          discardEdits();
          // 구분이 바뀌면 새 조건으로 받고, 같으면 다시 받는다
          if (division === appliedDivision) {
            void queryClient.invalidateQueries({ queryKey: qltEtcInspKeys.all });
          } else {
            setAppliedDivision(division);
          }
        }}
      >
        {/* 조회단 `구분` — 기간 끝에서 16, 라벨 45 · 칸 270 ([1604] · [1612] 와 같은 값) */}
        <div className="bom-registration__filter other-work-inspection__filter-field">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">구분</span>
            <Select
              className="bom-filter__select other-work-inspection__filter-select"
              data={divisionOptions}
              value={division}
              onChange={setDivision}
              loading={divisionQuery.isLoading}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="container other-work-inspection">
        <ResizableLayout
          axis="y"
          first={
            <div className="other-work-inspection__panel panel">
              {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
              <PanelHeader title="계획생산 작업검사 목록" count={rows.length} />
              <OtherWorkInspectionTable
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
              promptText="계획생산 작업검사 목록에서 항목을 선택해 주세요."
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

      <QualityInspectionModal
        open={inspectionOpen}
        onClose={() => setInspectionOpen(false)}
        initialValue={
          selected
            ? {
                // 검사 전이면 오늘로 연다
                inspectionDate: selected.inspectionDate || dayjs().format("YYYY-MM-DD"),
                goodQty: selected.goodQty,
                defectiveQty: selected.defectiveQty,
                judgement: selected.inspFlg === "Y" || selected.inspFlg === "N" ? selected.inspFlg : "",
                remark: selected.remark,
              }
            : undefined
        }
        onSave={saveInspection}
        saving={updateMutation.isPending}
      />
    </div>
  );
};
