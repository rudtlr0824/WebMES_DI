import {
  Column,
  DataGrid,
  Editing,
  LoadPanel,
  RowDragging,
} from "devextreme-react/data-grid";
import type { DataGridRef } from "devextreme-react/data-grid";
import {
  ConfirmPopup,
  CodeSelectBox,
  PanelHeader,
  toCodeOptions,
  toItemOptions,
} from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMaterialItemsList } from "@/entities/material/api/queries";
import { useProductMasterStore } from "../model/store";
import { useComboList } from "@/entities/combo/api";
import { useBomEditor } from "@/features/bom-editor/model";
import { useRoutList } from "@/entities/rout";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useMappingRowStore } from "@/features/process-transfer/model/store";
import {
  postCdItmRoutCreate,
  deleteCdItmRout,
  putCdItmRoutSeqUpdate,
  postCdMtrlItmCreate,
  putCdMtrlItmUpdate,
  deleteCdMtrlItm,
} from "../api/api.service";
import type { BomRow } from "@/features/bom-editor/model/types";
import { extractApiErrorMessage } from "@/shared/lib";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";

/** 새 BOM 행에서 비어 있는 필수 칸의 이름 (저장 전 검사) */
const missingBomFields = (row: BomRow): string[] => {
  const missing: string[] = [];
  if (!String(row.mtrl_itm_cd ?? "").trim()) missing.push("자재품번");
  if (!(Number(row.use_qty) > 0)) missing.push("소요량");
  if (!String(row.rout_cd ?? "").trim()) missing.push("공정");
  return missing;
};

/** 필수 칸 이름 → 그리드 dataField */
const BOM_REQUIRED_FIELDS: Record<string, keyof BomRow> = {
  자재품번: "mtrl_itm_cd",
  소요량: "use_qty",
  공정: "rout_cd",
};

/** 생산구분 sys-code class A-003 (사내제작=100 / 외주=200 / 구매=300) */
const PROD_CLSS_CLASS_CODE = "A-003";
const PROD_CLSS_FALLBACK_CODE: Record<string, string> = {
  사내제작: "100",
  외주: "200",
  구매: "300",
};

export const BomPanel = () => {
  const gridRef = useRef<DataGridRef>(null);
  const qc = useQueryClient();
  const { selectedProduct } = useProductMasterStore();

  const { data: routs, isLoading: routsLoading } = useRoutList({
    enabled: !!selectedProduct?.itmCd,
  });
  const { data, isLoading: comboLoading } = useComboList({
    enabled: !!selectedProduct?.itmCd,
  });

  const { isDirty, mappings, initialMappings, commitSaved } =
    useMappingRowStore();
  const { data: prodClssCodes } = useSysCodeByClass(PROD_CLSS_CLASS_CODE);

  const [savingMap, setSavingMap] = useState(false);
  const [mapPopup, setMapPopup] = useState<string | null>(null);
  /** 저장이 막힌 새 행의 빈 필수 칸을 빨갛게 */
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  /** batch 편집에 아직 반영 안 된 셀 변경이 있는지 (소요량 수정 등) */
  const [gridHasChanges, setGridHasChanges] = useState(false);

  const prodClssNameToCode = useMemo(() => {
    const m = new Map<string, string>();
    (prodClssCodes ?? []).forEach((c) => m.set(c.clssDesc, c.clssCd));
    return m;
  }, [prodClssCodes]);

  // 화살표 전송으로 추가/삭제된 맵핑을 /cd/itm/rout 로 일괄 저장
  const {
    data: materialItems,
    isLoading,
    isError,
  } = useMaterialItemsList(selectedProduct?.itmCd ?? "", {
    enabled: !!selectedProduct?.itmCd,
  });

  const materialLookup = useMemo(() => {
    return (
      data?.map((el) => ({
        itmNm: el.itmNm,
        itmCd: el.itmCd,
        itmSzNm: el.itmSzNm,
        clssDesc: el.clssDesc,
      })) ?? []
    );
  }, [data]);

  /**
   * BOM 행의 공정 콤보는 이 제품에 맵핑된 공정만 보여 준다
   * (하산 2026-09-10: "공정 콤보박스에 들어가야할 내용 — 제품&유형 맵핑에
   * 있는 공정들만 조회"). 전체 공정 목록을 그대로 쓰면 맵핑에 없는 공정도
   * 고를 수 있었다. 맵핑이 비어 있는 동안에는 고를 것이 없으므로 빈 목록이다.
   */
  const routOptions = useMemo(() => {
    const mapped = new Set(mappings.map((m) => m.rout_cd));
    return (
      routs
        ?.filter((el) => mapped.has(el.routCd))
        .map((el) => ({
          routCd: el.routCd,
          routNm: el.routNm,
        })) ?? []
    );
  }, [routs, mappings]);

  // A안: 코드+코드명 드롭다운 옵션 (셀은 코드 저장) — 분류 · 규격도 컬럼으로 (검수3 #70)
  const materialOptions = useMemo(
    () => toItemOptions(materialLookup),
    [materialLookup],
  );
  const routSelectOptions = useMemo(
    () => toCodeOptions(routOptions, { code: "routCd", name: "routNm" }),
    [routOptions],
  );
  // 조회 셀에서 공정코드 → 공정명 표기용 (기존 Lookup displayExpr 동작 유지)
  const routNmByCode = useMemo(
    () => new Map(routOptions.map((r) => [r.routCd, r.routNm])),
    [routOptions],
  );

  /**
   * 그리드에는 서버 행의 복사본을 준다. batch 편집의 saveEditData 는 데이터
   * 객체를 그 자리에서 고치는데, 원본(쿼리 캐시)을 넘기면 소요량 34 → 35 가
   * 캐시에도 박혀 "서버 값과 같다" 로 보여 수정이 전송되지 않았다 (2026-09-30).
   */
  const bomServerRows = useMemo(
    () =>
      materialItems?.items?.map((row) => ({
        ...row,
        // 저장된 행의 키는 자재 순번 — 이 제품 안에서 겹치지 않는다
        rowKey: `saved-${row.mtrl_itm_seq}`,
      })),
    [materialItems?.items],
  );

  const {
    rows,
    addRow,
    deleteRow,
    reorderRow,
    selectedRowKey,
    setSelectedRowKey,
    canAddRow,
    hasPendingChanges,
  } = useBomEditor({
    serverRows: bomServerRows,
    selectedItemCode: selectedProduct?.itmCd,
    materialLookup,
  });

  // `추가` 한 행은 목록 맨 아래에 붙는다 — 그 행을 선택하고 거기까지 스크롤한다.
  const { focusRow, onContentReady: handleFocusContentReady } =
    useGridRowFocus(gridRef);
  const handleAddRow = () => {
    const key = addRow();
    if (key) focusRow(key, { edit: "mtrl_itm_cd" });
  };

  /** 화면에서 지운 서버 행 — 저장 때 DELETE 로 보낸다 */
  const deletedServerRows = useMemo(() => {
    const serverRows = materialItems?.items ?? [];
    return serverRows.filter(
      (o) => !rows.some((r) => r.mtrl_itm_seq === o.mtrl_itm_seq),
    );
  }, [materialItems?.items, rows]);

  /**
   * 이 화면은 리본에 아무것도 등록하지 않아 상단 버튼이 전부 눌러도 반응이
   * 없었다 (하산 2026-09-10: "버튼 기능 안함"). BOM 패널에 있던 추가/삭제/저장을
   * 그대로 리본으로 올린다. 수정은 셀에서 바로 하므로 감춘다.
   */
  // VER.3 [1109] (4867:29949) 리본: 행추가 · 행삭제 · 인쇄 · 저장 — BOM 행을 더하고 빼므로
  // `행추가`/`행삭제` 이고, 저장은 늘 맨 오른쪽이다 (유진선 2026-08-08). 예전에는 추가·삭제·저장·인쇄 (2026-10-14)
  useRegisterRibbon([
    { key: "rowAdd", onClick: handleAddRow, disabled: !canAddRow },
    { key: "rowDelete", onClick: deleteRow, disabled: !selectedRowKey },
    { key: "edit", onClick: () => {}, hidden: true },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled:
        !(
          isDirty ||
          hasPendingChanges ||
          gridHasChanges ||
          deletedServerRows.length > 0
        ) || savingMap,
    },
  ]);

  useEffect(() => {
    const grid = gridRef.current?.instance();

    if (!grid) return;

    if (isLoading) {
      grid.beginCustomLoading("로딩 중...");
    } else {
      grid.endCustomLoading();
    }

    return () => {
      grid.endCustomLoading();
    };
  }, [isLoading]);

  /**
   * 저장: BOM 행(추가/수정/삭제) + 맵핑 전송 변경(POST/DELETE /cd/itm/rout) 일괄 처리.
   *
   * 2026-09-30 확인 — 예전 저장은 두 가지가 빠져 있었다.
   * 1) 셀에 입력한 값은 그리드(batch) 안에만 있고 화면 상태(rows)에 없었다.
   *    그래서 새 행을 다 채워도 "필수값 없음" 으로 걸러졌고, 걸러졌다는 안내도
   *    없이 아무 요청도 나가지 않았다. 이제 그리드 편집을 먼저 반영하고 그리드
   *    값으로 판단하며, 빈 칸이 있으면 알려 준다.
   * 2) 행 삭제와 소요량 수정은 화면에서만 바뀌고 서버로 가지 않았다.
   *    이제 서버 목록과 비교해 PUT / DELETE 를 보낸다.
   */
  const handleSave = async () => {
    const itmCd = selectedProduct?.itmCd;
    if (!itmCd || savingMap) return;

    const grid = gridRef.current?.instance();
    await grid?.saveEditData();
    const current = ((grid?.getDataSource()?.items() as BomRow[]) ??
      rows) as BomRow[];
    const serverRows = materialItems?.items ?? [];

    const createdRows = current.filter((r) => r.rowStatus === "created");
    const invalidRow = createdRows.find((r) => missingBomFields(r).length > 0);
    if (invalidRow) {
      const invalid = missingBomFields(invalidRow);
      setShowRequiredErrors(true);
      grid?.repaint();
      setMapPopup(`${invalid.join(", ")}을(를) 입력해주세요.`);
      // 팝업을 닫으면 비어 있던 첫 칸에 커서가 간다
      focusRow(invalidRow.rowKey, { edit: BOM_REQUIRED_FIELDS[invalid[0]] });
      return;
    }
    setShowRequiredErrors(false);

    // 소요량만 서버에서 바꿀 수 있다 (MtrlItmUpdRequest: use_qty)
    const updatedRows = current.filter((r) => {
      if (r.rowStatus === "created" || r.mtrl_itm_seq == null) return false;
      const origin = serverRows.find((o) => o.mtrl_itm_seq === r.mtrl_itm_seq);
      return origin != null && Number(origin.use_qty) !== Number(r.use_qty);
    });

    const mapCreate = mappings.filter(
      (m) => !initialMappings.some((i) => i.rout_cd === m.rout_cd),
    );
    const mapDelete = initialMappings.filter(
      (i) => !mappings.some((m) => m.rout_cd === i.rout_cd),
    );
    const mapSequenceUpdates = mappings.filter((mapping) => {
      const initial = initialMappings.find(
        (item) => item.rout_cd === mapping.rout_cd,
      );

      return initial && initial.rn !== mapping.rn;
    });

    if (
      createdRows.length === 0 &&
      updatedRows.length === 0 &&
      deletedServerRows.length === 0 &&
      mapCreate.length === 0 &&
      mapDelete.length === 0 &&
      mapSequenceUpdates.length === 0
    ) {
      return;
    }

    setSavingMap(true);
    try {
      // 1) BOM — 삭제 → 수정 → 추가
      for (const r of deletedServerRows) {
        await deleteCdMtrlItm({
          itmCd,
          mtrlItmCd: r.mtrl_itm_cd,
          mtrlItmSeq: Number(r.mtrl_itm_seq),
        });
      }
      for (const r of updatedRows) {
        await putCdMtrlItmUpdate({
          itmCd,
          mtrlItmCd: r.mtrl_itm_cd,
          mtrlItmSeq: Number(r.mtrl_itm_seq),
          useQty: Number(r.use_qty),
        });
      }
      for (const r of createdRows) {
        await postCdMtrlItmCreate({
          itmCd,
          mtrlItmCd: r.mtrl_itm_cd,
          useQty: Number(r.use_qty),
          routCd: r.rout_cd,
        });
      }
      // 2) 맵핑 추가/삭제
      for (const m of mapCreate) {
        const prodClssCd =
          prodClssNameToCode.get(m.prod_clss_nm) ??
          PROD_CLSS_FALLBACK_CODE[m.prod_clss_nm] ??
          "";
        await postCdItmRoutCreate({ itmCd, routCd: m.rout_cd, prodClssCd });
      }
      for (const i of mapDelete) {
        await deleteCdItmRout({ itmCd, routCd: i.rout_cd, routSeq: i.rn });
      }
      for (const mapping of mapSequenceUpdates) {
        await putCdItmRoutSeqUpdate({
          itmCd,
          routCd: mapping.rout_cd,
          routSeq: mapping.rn,
        });
      }

      await qc.invalidateQueries({
        queryKey: ["material-items", "list", itmCd],
      });
      await qc.invalidateQueries({
        queryKey: ["items", "item-routs", itmCd],
      });
      commitSaved();
      setMapPopup("저장되었습니다.");
    } catch (error) {
      setMapPopup(extractApiErrorMessage(error, "저장에 실패했습니다."));
    } finally {
      setSavingMap(false);
    }
  };

  return (
    <div className="product-master__panel product-master__panel--bom-mold">
      <div className="mold-code__table-wrapper">
        {/* 리스트 헤더 — 제목 | 전체 N건 + 인쇄; 패널 버튼은 children 으로 유지
            (유진선 2026-08-07: 리스트 헤더 기본 구성은 모든 화면에 적용) */}
        {/* 추가·삭제·저장은 상단 리본으로 옮겼다 (하산 2026-09-10:
            "bom 버튼 상단으로 올려야함") */}
        {/* 시안 머리글: 검색 + 인쇄 — 검색칸에 쓰면 이 표만 거른다 (지우면 전체) */}
        <PanelHeader
          title="BOM"
          count={isLoading ? "…" : rows.length}
          onSearch={() => {}}
        />

        {isError && (
          <p className="mold-code__table-error" role="alert">
            BOM 목록을 불러오지 못했습니다.
          </p>
        )}

        <div className="mold-code__table-scroll">
          <DataGrid
            ref={gridRef}
            className="mold-code__table"
            height="100%"
            dataSource={rows}
            keyExpr="rowKey"
            onContentReady={handleFocusContentReady}
            showColumnLines
            allowColumnResizing
            columnAutoWidth={false}
            repaintChangesOnly
            paging={{ enabled: false }}
            selection={{ mode: "single" }}
            // 리본 `삭제` 는 선택한 행 기준이다 — 예전엔 그리드 선택이 화면 상태로
            // 넘어가지 않아 행을 눌러도 삭제 버튼이 끝내 켜지지 않았다 (2026-09-30)
            selectedRowKeys={selectedRowKey != null ? [selectedRowKey] : []}
            onSelectionChanged={(e) =>
              setSelectedRowKey((e.selectedRowKeys?.[0] as string) ?? null)
            }
            onOptionChanged={(e) => {
              // batch 편집의 미반영 변경 — 저장 버튼 활성화 근거
              if (e.fullName?.startsWith("editing.changes")) {
                const changes = gridRef.current
                  ?.instance()
                  .option("editing.changes") as unknown[] | undefined;
                setGridHasChanges((changes ?? []).length > 0);
              }
            }}
            onEditingStart={(e) => {
              // 기존 행은 소요량만 고칠 수 있다 — 수정 API 가 use_qty 만 받는다.
              // 자재/공정을 바꾸려면 행을 지우고 새로 추가한다.
              // (onEditorPreparing 에서 막으면 칸만 편집 상태가 되어 값이 비어 보였다)
              const row = e.data as BomRow | undefined;
              const field = e.column?.dataField;
              if (
                row &&
                row.rowStatus !== "created" &&
                (field === "mtrl_itm_cd" || field === "rout_cd")
              ) {
                e.cancel = true;
              }
            }}
            onCellPrepared={(e) => {
              if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
              const row = e.data as BomRow;
              const missing =
                showRequiredErrors && row.rowStatus === "created"
                  ? missingBomFields(row).map((n) => BOM_REQUIRED_FIELDS[n])
                  : [];
              e.cellElement.classList.toggle(
                "cell-state--required-error",
                missing.includes(e.column.dataField as keyof BomRow),
              );
            }}
          >
            <LoadPanel enabled showIndicator showPane />


            {/* VER.3 D-1: 행 드래그로 BOM 순서 변경 — [1109] 시안대로 왼쪽 20px
                손잡이(••/••/••) 열을 잡아 옮긴다 */}
            <RowDragging
              allowReordering
              showDragIcons
              onReorder={(e) => {
                // 필터가 걸리면 화면 인덱스 ≠ 데이터 인덱스 — 키로 되짚어 계산한다
                const visibleRows =
                  gridRef.current?.instance().getVisibleRows() ?? [];
                const fromIndex = rows.findIndex(
                  (row) => row.rn === e.itemData?.rn,
                );
                const toIndex = rows.findIndex(
                  (row) => row.rn === visibleRows[e.toIndex]?.data?.rn,
                );
                if (fromIndex === -1 || toIndex === -1) return;
                reorderRow(fromIndex, toIndex);
              }}
            />

            <Editing
              mode="batch"
              allowAdding={false}
              allowDeleting={false}
              allowUpdating
              confirmDelete={false}
              useIcons
              startEditAction="dblClick"
            />

            <Column
              type="drag"
              width={20}
              cellRender={() => (
                <span className="product-master__drag-dots" aria-hidden>
                  ••
                  <br />
                  ••
                  <br />
                  ••
                </span>
              )}
            />

            {/* [1109]: 순번 80, 나머지 다섯 열은 같은 폭 */}
            <Column
              dataField="rn"
              caption="순번"
              alignment="center"
              width={80}
              allowEditing={false}
              dataType="number"
            />

            <Column
              dataField="mtrl_itm_cd"
              // 고칠 수 있는 칸에 * — 검수3 #45 (자재품번 · 소요량 · 공정, 다른 화면의 `품번*` 과 같은 표기)
              caption="자재품번*"
              alignment="center"
              // 자재 선택 시 이웃 셀(자재품명/규격) 자동 채움 — 기존 onEditorPreparing 동작 유지
              setCellValue={(
                newData: Record<string, unknown>,
                value: string,
              ) => {
                const item = materialLookup.find((i) => i.itmCd === value);
                newData.mtrl_itm_cd = value;
                newData.mtrl_itm_nm = item?.itmNm ?? "";
                newData.itm_sz_nm = item?.itmSzNm ?? "";
              }}
              // A안 편집: 코드/코드명 헤더 드롭다운 (셀에는 코드 저장)
              editCellRender={(cell) => (
                <CodeSelectBox
                  data={materialOptions}
                  value={String(cell.value ?? "")}
                  onChange={(v) => {
                    cell.setValue(v);
                    // 값을 고르면 편집을 닫는다 — 닫지 않으면 셀 편집기가
                    // 다시 그려지면서 autoOpen 이 목록을 또 펼친다.
                    cell.component.closeEditCell();
                  }}
                  autoOpen
                  loading={comboLoading}
                />
              )}
            />

            <Column
              dataField="mtrl_itm_nm"
              caption="자재품명"
              alignment="center"
              allowEditing={false}
            />

            <Column
              dataField="itm_sz_nm"
              caption="자재규격"
              alignment="center"
              allowEditing={false}
            />

            <Column
              dataField="use_qty"
              caption="소요량*"
              alignment="center"
              dataType="number"
              format="#,##0"
              cellRender={({ value }) => (
                <div className="custom-table-cell right">{value}</div>
              )}
            />

            <Column
              dataField="rout_cd"
              caption="공정*"
              alignment="center"
              // 조회 셀: 공정명 표기 — 기존 Lookup displayExpr 동작 유지
              cellRender={({ value }) => {
                const code = String(value ?? "");
                return (
                  <div className="custom-table-cell left">
                    {routNmByCode.get(code) ?? code}
                  </div>
                );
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
                  loading={routsLoading}
                />
              )}
            />
          </DataGrid>
        </div>
      </div>

      {mapPopup && (
        <ConfirmPopup
          isOpen
          text={mapPopup}
          btnCount="single"
          okText="확인"
          onConfirm={() => setMapPopup(null)}
          onCancel={() => setMapPopup(null)}
        />
      )}
    </div>
  );
};
