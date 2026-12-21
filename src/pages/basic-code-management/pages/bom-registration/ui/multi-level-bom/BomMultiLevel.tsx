import {
  ConfirmPopup,
  CodeSelectBox,
  PanelHeader,
  numberColumn,
  toCodeOptions,
  toItemOptions,
} from "@/shared";
import {
  DataGrid,
  Column,
  Selection,
  Scrolling,
  Editing,
  type DataGridRef,
} from "devextreme-react/data-grid";
import { Guid } from "devextreme/common";
import { toast } from "sonner";
import { extractApiErrorMessage } from "@/shared/lib";
import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { useRegisterRibbon } from "@/features/ribbon";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import {
  useBomDtlQuery,
  useBomListQuery,
  useItemListByClassQuery,
  useRoutListQuery,
  useInsertBomMutation,
  useUpdateBomMutation,
  useDeleteBomMutation,
} from "../../api/queries";
import { useBomRegistrationStore } from "../../model/store";
import { filterBomComponentItems } from "../../model/item-classes";
import { cyclicItemCodes } from "../../model/bom-ancestors";
import "./styles.scss";

const DEFAULT_END_DATE = "2999-12-31";
/** 직접순환(assyCd == cmpoCd) 안내 — 백엔드 정우현 2026-10-19 지정 문구 */
const SELF_COMPONENT_MESSAGE = "품번 자신을 구성품으로 등록할 수 없습니다.";
const today = () => dayjs().format("YYYY-MM-DD");
const fmtDate = (v: unknown) =>
  v ? dayjs(v as string).format("YYYY-MM-DD") : "";

type BomItemRow = {
  rowKey: string;
  isNew?: boolean;
  assySeq: number;
  cmpoCd: string;
  itmNm: string;
  itmSzNm: string;
  uomCd: string;
  uomNm: string;
  inpQty: number;
  routCd: string;
  bomDesc: string;
  useStDt: string;
  useEndDt: string;
};

/** 기존 행 변경 감지용 시그니처 (수정 가능한 필드만) — 품번도 바꿀 수 있다 (하산 PPT 6쪽) */
const rowSig = (r: BomItemRow) =>
  JSON.stringify({
    cmpoCd: r.cmpoCd ?? "",
    inpQty: Number(r.inpQty) || 0,
    useStDt: fmtDate(r.useStDt),
    useEndDt: fmtDate(r.useEndDt),
    routCd: r.routCd ?? "",
    bomDesc: r.bomDesc ?? "",
  });

/** 오른쪽 — 품목 목록 (선택한 BOM 행의 자재 리스트 + 추가/저장/삭제) */
export const ItemList = () => {
  const selectedDtlAssyCd = useBomRegistrationStore((s) => s.selectedDtlAssyCd);
  const queriedAssyCd = useBomRegistrationStore((s) => s.queriedAssyCd);
  const { data } = useBomDtlQuery(selectedDtlAssyCd || null);
  // 왼쪽 다단계 BOM 과 같은 조회 (캐시를 함께 쓴다) — 순환 품번을 고르는 데 쓴다
  const bomListQuery = useBomListQuery(queriedAssyCd || null);
  /**
   * `품번` 후보는 상단 조회기준 `분류` 를 따르지 않는다 — 분류와 상관없이
   * 원자재·부자재·반제품(M/B/W) 을 가져온다 (하산 2026-09-18).
   * 전 품목을 한 번 받아 그중 구성품이 될 수 있는 분류만 남긴다.
   */
  const itemListQuery = useItemListByClassQuery("");
  const routQuery = useRoutListQuery();
  const insertMutation = useInsertBomMutation();
  const updateMutation = useUpdateBomMutation();
  const deleteMutation = useDeleteBomMutation();

  const gridRef = useRef<DataGridRef>(null);
  const [rows, setRows] = useState<BomItemRow[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [popupType, setPopupType] = useState<
    "idle" | "confirm-delete" | "deleted" | "saved"
  >("idle");
  // 로드 시점의 원본 값 (rowKey → 시그니처) — 저장 시 변경 감지용
  const originalRef = useRef<Map<string, string>>(new Map());
  // D-4: 필드 단위 수정 비교용 원본 행
  const originalRowsRef = useRef<Map<string, BomItemRow>>(new Map());
  // D-4: 저장 시도에서 필수값이 빈 셀(신규 행)을 빨갛게 표시
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);

  // 서버 데이터 → 행 매핑 (드래프트는 유지)
  useEffect(() => {
    const mapped: BomItemRow[] = (data ?? []).map((d) => ({
      rowKey: `${d.cmpoCd}::${d.assySeq}`,
      assySeq: d.assySeq,
      cmpoCd: d.cmpoCd,
      itmNm: d.itmNm,
      itmSzNm: d.itmSzNm,
      uomCd: d.uomCd,
      uomNm: d.uomNm,
      inpQty: d.inpQty,
      routCd: d.routCd,
      bomDesc: d.bomDesc,
      useStDt: (d.useStDt ?? "").slice(0, 10),
      useEndDt: (d.useEndDt ?? "").slice(0, 10),
    }));
    const map = new Map<string, string>();
    const rowMap = new Map<string, BomItemRow>();
    mapped.forEach((r) => {
      map.set(r.rowKey, rowSig(r));
      // 복사본을 둔다 — 셀 편집은 그리드가 행 객체를 그 자리에서 고치므로, 같은
      // 객체를 두면 "원본" 도 함께 바뀌어 변경 셀 표시(노랑)가 늘 꺼져 있었고
      // 품번을 바꾼 행이 행을 찾는 기존 품번 대신 새 품번을 보냈다 (10-20 확인)
      rowMap.set(r.rowKey, { ...r });
    });
    originalRef.current = map;
    originalRowsRef.current = rowMap;
    setRows((prev) => [...prev.filter((r) => r.isNew), ...mapped]);
    setShowRequiredErrors(false);
  }, [data]);

  const itemOptions = useMemo(
    () =>
      filterBomComponentItems(itemListQuery.data).map((i) => ({
        itmCd: i.itmCd ?? "",
        itmNm: i.itmNm ?? "",
        itmSzNm: i.itmSzNm ?? "",
        uomCd: i.uomCd ?? "",
        uomNm: i.uomNm ?? "",
        itmGrpClssNm: i.itmGrpClssNm ?? "",
      })),
    [itemListQuery.data],
  );
  /**
   * A안: 품번 콤보 — 코드와 코드명을 함께 보여 준다
   * (김연식 2026-09-16: "품번은 코드 및 코드명이 나와야").
   * 품명과 규격을 함께 보여 준다 — 같은 품명이 규격만 다른 경우가 많다.
   * 한 칸에 `품명 / 규격` 으로 이어 붙였더니 규격이 잘려서, 규격은 자기 컬럼으로
   * 분리했다 (2026-09-28).
   */
  /**
   * 고른 행의 품번 자신과 그 상위 품번은 콤보에서 뺀다 — 넣으면 순환 BOM 이
   * 된다 (`model/bom-ancestors.ts`). 기존 행 표시용 `itemOptions` 는 그대로 둔다.
   */
  const itemSelectOptions = useMemo(() => {
    const blocked = cyclicItemCodes(bomListQuery.data ?? [], selectedDtlAssyCd);
    // 분류 · 단위도 컬럼으로 함께 (검수3 #70)
    return toItemOptions(itemOptions.filter((i) => !blocked.has(i.itmCd)));
  }, [itemOptions, bomListQuery.data, selectedDtlAssyCd]);
  const routOptions = useMemo(
    () =>
      (routQuery.data ?? []).map((r) => ({
        routCd: r.routCd,
        routNm: r.routNm,
      })),
    [routQuery.data],
  );
  // A안: 공정 콤보 — 코드+코드명 2컬럼 드롭다운 옵션 (셀은 코드 저장 valueExpr=routCd)
  const routSelectOptions = useMemo(
    () => toCodeOptions(routOptions, { code: "routCd", name: "routNm" }),
    [routOptions],
  );
  // 조회 셀에서 공정코드 → 공정명 표기용 (기존 Lookup displayExpr 동작 유지)
  const routNmByCode = useMemo(
    () => new Map(routOptions.map((r) => [r.routCd, r.routNm])),
    [routOptions],
  );

  const canEdit = Boolean(selectedDtlAssyCd);

  /**
   * 추가/저장 직후 그 행을 선택하고 그 위치까지 스크롤한다. 그 순간에는 그리드
   * 내부 데이터에 아직 행이 없어 키가 버려지므로, 훅이 행이 그려진 뒤
   * (onContentReady) 적용한다. 예전 `navigateToRow` 는 전역 smooth 스크롤에
   * 막혀 실제로는 움직이지 않았다 (2026-10-05).
   */
  const { focusRow, onContentReady: handleContentReady } =
    useGridRowFocus<BomItemRow>(gridRef);

  const handleAdd = () => {
    if (!canEdit) return;
    const key = new Guid().toString();
    setRows((prev) => {
      // 순번은 지금 목록의 마지막 번호 + 1
      const nextSeq =
        prev.reduce((max, r) => Math.max(max, Number(r.assySeq) || 0), 0) + 1;
      return [
        ...prev,
        {
          rowKey: key,
          isNew: true,
          assySeq: nextSeq,
          cmpoCd: "",
          itmNm: "",
          itmSzNm: "",
          uomCd: "",
          uomNm: "",
          inpQty: 1,
          routCd: "",
          bomDesc: "",
          useStDt: today(),
          useEndDt: DEFAULT_END_DATE,
        },
      ];
    });
    // 새 행은 맨 아래에 붙는다 — 그 행으로 옮겨 품번 칸을 연다
    focusRow(key, { edit: "cmpoCd" });
  };

  const handleSave = async () => {
    const grid = gridRef.current?.instance();
    await grid?.saveEditData();
    const current = (grid?.getDataSource().items() as BomItemRow[]) ?? rows;

    // 신규 행 → POST
    const newRows = current.filter((r) => r.isNew);

    // 직접순환 — 품번 자신을 구성품으로 넣으면 저장하지 않는다. 품번 콤보는 자신과
    // 상위 품번을 이미 빼지만(#507), 화면 밖에서 들어온 값까지 저장 전에 한 번 더
    // 막는다. 간접순환은 백엔드 trigger 가 막고 그 오류를 아래에서 보여 준다
    // (정우현 2026-10-19)
    const selfRow = current.find(
      (r) =>
        r.cmpoCd === selectedDtlAssyCd &&
        (r.isNew || originalRef.current.get(r.rowKey) !== rowSig(r)),
    );
    if (selfRow) {
      toast.error(SELF_COMPONENT_MESSAGE);
      focusRow(selfRow.rowKey, { edit: "cmpoCd" });
      return;
    }

    // D-4: 필수값(품번/수량)이 빈 신규 행을 빨갛게 표시 (저장 skip 동작은 기존대로)
    const hasInvalidNew = newRows.some((r) => !r.cmpoCd || !r.inpQty);
    setShowRequiredErrors(hasInvalidNew);
    if (hasInvalidNew) grid?.repaint();

    // 저장 실패를 화면에 알린다 — 예전에는 POST·PUT 오류를 받지 않아(전역 알림은
    // GET 5xx 만) 순환 trigger 등으로 실패해도 아무 표시 없이 멈췄다.
    // 실패 전까지 저장된 신규 행은 목록에서 빼 재조회 행과 겹치지 않게 하고,
    // 아직 못 넣은 행은 그대로 둔다
    const savedNewKeys = new Set<string>();
    try {
      await saveRows(newRows, current, savedNewKeys);
    } catch (error) {
      setRows((prev) => prev.filter((r) => !savedNewKeys.has(r.rowKey)));
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    }
  };

  /** 신규 행 POST · 수정 행 PUT, 끝나면 저장한 행으로 옮기고 완료 팝업 */
  const saveRows = async (
    newRows: BomItemRow[],
    current: BomItemRow[],
    savedNewKeys: Set<string>,
  ) => {
    for (const r of newRows) {
      if (!r.cmpoCd || !r.inpQty) continue; // 필수값 미입력 행 skip
      await insertMutation.mutateAsync({
        assyCd: selectedDtlAssyCd,
        cmpoCd: r.cmpoCd,
        routCd: r.routCd,
        inpQty: Number(r.inpQty) || 0,
        torVal: 0,
        bomDesc: r.bomDesc ?? "",
        locRmk: "",
        useStDt: fmtDate(r.useStDt),
        useEndDt: fmtDate(r.useEndDt),
      });
      savedNewKeys.add(r.rowKey);
    }

    // 수정된 기존 행 → PUT (로드 시점 대비 변경된 행만)
    const editedRows = current.filter(
      (r) => !r.isNew && originalRef.current.get(r.rowKey) !== rowSig(r),
    );
    for (const r of editedRows) {
      // 품번을 바꾼 행 — 행은 불러올 때의 품번(cmpoCd)으로 찾고 새 품번은
      // newCmpoCd 로 보낸다. 바꾸지 않은 행은 newCmpoCd 를 보내지 않는다
      const originalCmpoCd =
        originalRowsRef.current.get(r.rowKey)?.cmpoCd ?? r.cmpoCd;
      const changedCmpoCd = r.cmpoCd !== originalCmpoCd ? r.cmpoCd : null;
      await updateMutation.mutateAsync({
        assyCd: selectedDtlAssyCd,
        cmpoCd: originalCmpoCd,
        ...(changedCmpoCd ? { newCmpoCd: changedCmpoCd } : {}),
        assySeq: r.assySeq,
        routCd: r.routCd,
        inpQty: Number(r.inpQty) || 0,
        torVal: 0,
        bomDesc: r.bomDesc ?? "",
        locRmk: "",
        useStDt: fmtDate(r.useStDt),
        useEndDt: fmtDate(r.useEndDt),
      });
    }

    // 저장한 행을 재조회 뒤에도 선택·스크롤한다 — 선택 중이던 행이 수정된
    // 행이면 그 행, 아니면 마지막 신규/수정 행. 신규 행의 차수(assySeq)는
    // 서버가 매기므로 키 대신 품번으로 찾는다 (같은 품번이면 마지막 행).
    const savedNew = newRows.filter((r) => r.cmpoCd && r.inpQty);
    const editedTarget =
      editedRows.find((r) => r.rowKey === selectedKey) ??
      editedRows[editedRows.length - 1];
    const newTarget = savedNew[savedNew.length - 1];
    if (newTarget) {
      focusRow((r: BomItemRow) => !r.isNew && r.cmpoCd === newTarget.cmpoCd);
    } else if (editedTarget) {
      // 행 키가 `품번::순번` 이라 품번을 바꾸면 재조회 뒤 키가 달라진다 —
      // 순번과 바뀐 품번으로 찾는다
      focusRow(
        (r: BomItemRow) =>
          !r.isNew &&
          r.assySeq === editedTarget.assySeq &&
          r.cmpoCd === editedTarget.cmpoCd,
      );
    }

    setRows((prev) => prev.filter((r) => !r.isNew));
    setPopupType("saved");
  };

  // 삭제 확인 후 실제 삭제
  const doDelete = async () => {
    if (!selectedKey) return;
    const row = rows.find((r) => r.rowKey === selectedKey);
    if (!row) return;
    if (row.isNew) {
      // 미저장 신규 행은 로컬에서만 제거
      setRows((prev) => prev.filter((r) => r.rowKey !== selectedKey));
    } else {
      await deleteMutation.mutateAsync({
        assy_cd: selectedDtlAssyCd,
        cmpo_cd: row.cmpoCd,
        assy_seq: row.assySeq,
      });
    }
    setSelectedKey(null);
    setPopupType("deleted");
  };

  // D-3: 신규 행이 있거나 기존 행이 로드 시점과 달라졌으면 dirty
  const isDirty = useMemo(
    () =>
      rows.some(
        (r) =>
          r.isNew ||
          (originalRef.current.has(r.rowKey) &&
            originalRef.current.get(r.rowKey) !== rowSig(r)),
      ),
    [rows],
  );
  useUnsavedChangesRegistration(isDirty);

  // VER.3: 추가/삭제/저장 버튼을 공통 리본으로 이전 (핸들러는 이 화면에 유지).
  // 저장은 항상 맨 오른쪽 (유진선 2026-08-08)
  useRegisterRibbon([
    { key: "add", onClick: handleAdd, disabled: !canEdit },
    {
      key: "delete",
      onClick: () => selectedKey && setPopupType("confirm-delete"),
      disabled: !selectedKey,
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      // D-3: 변경된 내용이 있을 때만 저장 활성화
      onClick: () => void handleSave(),
      disabled: !canEdit || !isDirty,
    },
  ]);

  return (
    <div className="bom-multi-level">
      <div className="multi-level__table-wrapper panel">
        {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄
            (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
        <PanelHeader title="품목 목록" count={rows.length} />
        <DataGrid<BomItemRow, string>
          ref={gridRef}
          className="bom-multi-level__treelist"
          height="100%"
          dataSource={rows}
          keyExpr="rowKey"
          showBorders
          showRowLines
          columnAutoWidth={false}
          onContentReady={handleContentReady}
          selectedRowKeys={selectedKey ? [selectedKey] : []}
          onSelectionChanged={(e) =>
            setSelectedKey((e.selectedRowKeys[0] as string) ?? null)
          }
          onRowUpdated={(e) => {
            // 셀 편집 커밋을 React 상태에 반영 (D-3 dirty 판정 근거)
            setRows((prev) =>
              prev.map((row) =>
                row.rowKey === (e.key as string) ? { ...row, ...e.data } : row,
              ),
            );
          }}
          onCellPrepared={(e) => {
            // D-4: 신규/수정 셀 노랑, 저장 시도 후 빈 필수 셀(신규 행) 빨강
            if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
            const row = e.data as BomItemRow;
            const field = e.column.dataField as keyof BomItemRow;
            const original = originalRowsRef.current.get(row.rowKey);
            const edited = row.isNew
              ? true
              : original !== undefined &&
                String(row[field] ?? "") !== String(original[field] ?? "");
            const requiredError =
              showRequiredErrors &&
              Boolean(row.isNew) &&
              ((field === "cmpoCd" && !row.cmpoCd) ||
                (field === "inpQty" && !row.inpQty));
            e.cellElement.classList.toggle("cell-state--edited", edited);
            e.cellElement.classList.toggle(
              "cell-state--required-error",
              requiredError,
            );
          }}
        >
          <Scrolling mode="standard" showScrollbar="always" useNative={true} />
          <Selection mode="single" />
          <Editing
            mode="cell"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            useIcons={false}
          />

          {/* 칸 너비는 구버전 시안 [1104] 3347:49564 — 합계 1490 넘어 가로로 스크롤된다 */}
          <Column
            dataField="assySeq"
            caption="순번"
            width={50}
            alignment="center"
            allowEditing={false}
            fixed
            fixedPosition="left"
          />
          <Column
            dataField="cmpoCd"
            caption="품번"
            width={160}
            alignment="center"
            fixed
            fixedPosition="left"
            setCellValue={(newData, value: string) => {
              const item = itemOptions.find((i) => i.itmCd === value);
              newData.cmpoCd = value;
              newData.itmNm = item?.itmNm ?? "";
              newData.itmSzNm = item?.itmSzNm ?? "";
              newData.uomCd = item?.uomCd ?? "";
            }}
            // 저장된 행도 품번을 콤보로 바꾼다 (하산 2026-10-17 PPT 6쪽) — 예전에는
            // 저장 API 가 품번을 행 찾는 키로만 받아 신규 행만 고를 수 있었다.
            // 백엔드가 PUT 에 newCmpoCd 를 더해(Notion 10/20) 기존 행도 연다.
            // 자신·상위 품번은 콤보에서 빠진다 (#507)
            editCellRender={(cell) => {
              return (
                <CodeSelectBox
                  data={itemSelectOptions}
                  value={String(cell.value ?? "")}
                  // 이 칸은 `품번` 이라 닫힌 입력창에는 코드를 둔다
                  // (품명·규격은 옆 컬럼에 따로 있다)
                  closedDisplay="code"
                  onChange={(v) => {
                    cell.setValue?.(v);
                    // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                    // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                    cell.component.closeEditCell();
                  }}
                  autoOpen
                  loading={itemListQuery.isLoading}
                />
              );
            }}
          />
          <Column
            dataField="itmNm"
            caption="품명"
            width={160}
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="itmSzNm"
            caption="규격"
            width={160}
            alignment="center"
            allowEditing={false}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
          <Column
            dataField="uomCd"
            caption="단위"
            // 시안 70 — 머리글 필터 아이콘(시안에 없음) 때문에 70 이면 `단…` 으로 잘려 72
            width={72}
            alignment="center"
            allowEditing={false}
          />
          {/* 수량 공통 규칙 — 쉼표, 칸 안 오른쪽 (numberColumn) */}
          <Column
            dataField="inpQty"
            caption="수량"
            width={72}
            {...numberColumn("quantity")}
          />
          <Column
            dataField="useStDt"
            caption="유효기간 (From)"
            width={160}
            alignment="center"
            dataType="date"
            format="yyyy-MM-dd"
          />
          <Column
            dataField="useEndDt"
            caption="유효기간 (To)"
            width={160}
            alignment="center"
            dataType="date"
            format="yyyy-MM-dd"
          />
          <Column
            dataField="routCd"
            caption="공정"
            width={160}
            alignment="center"
            // 조회 셀: 공정명 표기 — 기존 Lookup displayExpr 동작 유지
            cellRender={({ value }) => {
              const code = String(value ?? "");
              return <span>{routNmByCode.get(code) ?? code}</span>;
            }}
            // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드 저장)
            editCellRender={(cell) => (
              <CodeSelectBox
                data={routSelectOptions}
                value={String(cell.value ?? "")}
                onChange={(v) => {
                  cell.setValue(v);
                  // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                  // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                  cell.component.closeEditCell();
                }}
                autoOpen
                loading={routQuery.isLoading}
              />
            )}
          />
          <Column
            dataField="bomDesc"
            caption="비고"
            width={300}
            cellRender={({ value }) => (
              <div className="custom-table-cell left">{value}</div>
            )}
          />
        </DataGrid>
      </div>

      {/* 삭제 확인 */}
      {popupType === "confirm-delete" && (
        <ConfirmPopup
          isOpen
          text="코드를 삭제하시겠습니까?"
          btnCount="double"
          okText="확인"
          cancelText="취소"
          onCancel={() => setPopupType("idle")}
          onConfirm={() => void doDelete()}
        />
      )}

      {/* 삭제 완료 */}
      {popupType === "deleted" && (
        <ConfirmPopup
          isOpen
          text="코드가 삭제되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("idle")}
          onConfirm={() => setPopupType("idle")}
        />
      )}

      {/* 저장 완료 */}
      {popupType === "saved" && (
        <ConfirmPopup
          isOpen
          text="저장되었습니다."
          btnCount="single"
          okText="확인"
          onCancel={() => setPopupType("idle")}
          onConfirm={() => setPopupType("idle")}
        />
      )}
    </div>
  );
};
