import { PanelHeader, numberColumn } from "@/shared";
import {
  DataGrid,
  Column,
  Editing,
  LoadPanel,
  Scrolling,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import {
  useManJbMaterialList,
  useSaveManInaudMutation,
  type ManInaudSaveItem,
  type ManJbMaterial,
} from "@/entities/man-jb";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { InputMaterialHistoryModal } from "../input-material-history-modal";
import { usePerformanceRibbon } from "../../model/ribbon.store";
import "./styles.scss";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { extractApiErrorMessage } from "@/shared/lib";

/*
 * 투입자재정보 — VER.3 [1402] 실적등록 (Figma 6128:61413).
 *
 * 2-test "투입자재 정보 안뜨고 있음": 이 표는 투입 이력(`GET /man/jb/mtrl-his`)을
 * 보여 주고 있어, 아직 투입하지 않은 자재는 보이지 않았다. 시안의 이 표는
 * 작지에 필요한 자재 목록이다 — 품번 · 품명 · 규격 · 총수량 · 기투입수량 · 잔량
 * 에 이번 투입수량 · 투입일자 · 비고를 적는다. 그래서 작지의 자재 목록
 * (`GET /man/jb/mtrl-list?lotDivNo={작지번호}`) 을 보여 준다.
 * 지난 투입 이력은 리본의 "투입자재 이력" 팝업에서 그대로 본다.
 *
 * 저장(리본)은 투입수량을 적은 행만 `POST /man/inaud/save` 로 보낸다.
 * 투입 이력의 ordNo/ordSeq 가 자재 목록의 lotDivNo/lotDivSeq 와 같아서
 * 그 값으로 묶는다 (기투입수량이 이력의 합과 맞는 것을 확인함).
 */

type InputMaterialsTableProps = {
  /** 작업지시번호 — 자재 목록의 lotDivNo */
  lotDivNo: string;
  rqstEmpeId: string;
};

type MaterialEdit = {
  inputQty?: number | null;
  inputDt?: string | null;
  inputRmk?: string | null;
};

type MaterialRow = ManJbMaterial & {
  rowKey: string;
  seqNo: number;
  inputQty: number | null;
  inputDt: string;
  inputRmk: string;
};

type CellRenderArgs = {
  value?: unknown;
};

const EMPTY_MATERIALS: ManJbMaterial[] = [];

const todayYmd = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const rowKeyOf = (row: ManJbMaterial) => `${row.mtrlItmCd}-${row.mtrlItmSeq}`;

const leftCell = (value: string) => (
  <div className="input-material-cell left">{value}</div>
);
const requiredHeader = (title: string) => (
  <div className="required-header">
    <span>{title}</span>
    <span className="required-header__star">*</span>
  </div>
);

// Stable module-level render functions — prevents DevExtreme template manager infinite loop
const renderLeftCell = ({ value }: CellRenderArgs) =>
  leftCell(String(value ?? ""));
const requiredHeaderPinNo = () => requiredHeader("품번");
const requiredHeaderInputQty = () => requiredHeader("투입수량");
const requiredHeaderInputDate = () => requiredHeader("투입일자");

export const InputMaterialsTable = ({
  lotDivNo,
  rqstEmpeId,
}: InputMaterialsTableProps) => {
  const [materialHistoryOpen, setMaterialHistoryOpen] = useState(false);
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
  const { data, isFetching, isLoading } = useManJbMaterialList({ lotDivNo });
  const materials = data ?? EMPTY_MATERIALS;

  /** 행 키 → 이번에 적은 투입수량 · 투입일자 · 비고 */
  const [edits, setEdits] = useState<Record<string, MaterialEdit>>({});
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);

  // 다른 작지를 불러오면 적던 값은 버린다
  useEffect(() => {
    setEdits({});
    setShowRequiredErrors(false);
  }, [lotDivNo]);

  const rows = useMemo<MaterialRow[]>(
    () =>
      materials.map((material, index) => {
        const rowKey = rowKeyOf(material);
        const edit = edits[rowKey] ?? {};
        return {
          ...material,
          rowKey,
          seqNo: index + 1,
          inputQty: edit.inputQty ?? null,
          inputDt: edit.inputDt ?? todayYmd(),
          inputRmk: edit.inputRmk ?? "",
        };
      }),
    [materials, edits],
  );

  const pendingRows = rows.filter((row) => Number(row.inputQty) > 0);
  const isDirty = Object.values(edits).some(
    (edit) => Number(edit.inputQty) > 0 || Boolean(edit.inputRmk?.trim()),
  );

  useUnsavedChangesRegistration(isDirty);

  const { mutateAsync: saveInaud, isPending: isSaving } =
    useSaveManInaudMutation();

  const handleSave = async () => {
    // 투입수량을 적은 행은 투입일자가 있어야 한다
    if (pendingRows.some((row) => !row.inputDt)) {
      setShowRequiredErrors(true);
      return;
    }

    // 투입일자는 저장 단위(헤더)의 값이라 날짜별로 나눠 보낸다
    const byDate = new Map<string, ManInaudSaveItem[]>();
    pendingRows.forEach((row) => {
      const list = byDate.get(row.inputDt) ?? [];
      list.push({
        itmCd: row.mtrlItmCd,
        qty: Number(row.inputQty),
        locCd: "",
        ordNo: row.lotDivNo,
        ordSeq: row.lotDivSeq,
        inaudPrc: 0,
        routCd: "",
        clzFlg: "",
        slOrdNo: "",
        slOrdSeq: 0,
        inaudFlg: "",
        lotNo: "",
        inspNo: "",
        inpLotNo: "",
        prvOrdNo: "",
        prvOrdSeq: 0,
        lotDivNo: "",
        inaudRmk: row.inputRmk,
      });
      byDate.set(row.inputDt, list);
    });

    try {
      for (const [inaudDt, insertList] of byDate) {
        await saveInaud({
          areaCd: "001",
          inaudDt,
          rqstEmpeId,
          coNo: "SY",
          ordTpCd: "IGF",
          inaudOrgNo: "",
          insertList,
          updateList: [],
          deleteList: [],
        });
      }
      gridRef.current?.instance()?.cancelEditData();
      setEdits({});
      setShowRequiredErrors(false);
      toast.success("저장되었습니다.");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    }
  };

  const hasLotDivNo = Boolean(lotDivNo.trim());
  const isGridLoading = hasLotDivNo && (isLoading || isFetching);

  // VER.3 [1402]: "투입자재이력"·"저장" 은 리본으로 이동 — 동작만 올려 둔다.
  // 핸들러는 매 렌더 새로 만들어지므로 ref 로 우회하고, 스토어에는 표시 상태가
  // 바뀔 때만 다시 올린다 (매 렌더 올리면 Page 재렌더 → 무한 루프)
  const saveRef = useRef(handleSave);
  saveRef.current = handleSave;
  const canSaveMaterials = !isSaving && hasLotDivNo && pendingRows.length > 0;

  useEffect(() => {
    usePerformanceRibbon.getState().setMaterials({
      openHistory: () => setMaterialHistoryOpen(true),
      save: () => void saveRef.current(),
      canSave: canSaveMaterials,
    });
    return () => usePerformanceRibbon.getState().setMaterials(null);
  }, [canSaveMaterials]);

  return (
    <div className="input-material-table panel">
      {/* VER.3 [1402]: 디테일 리스트 헤더 — 제목 | 전체 N건 + 검색 + 인쇄 */}
      <PanelHeader title="투입자재정보" count={rows.length} onSearch={() => {}} />
      {materialHistoryOpen && (
        <InputMaterialHistoryModal
          open
          onClose={() => setMaterialHistoryOpen(false)}
          ordNo={lotDivNo}
          rqstEmpeId={rqstEmpeId}
          onConfirm={() => setMaterialHistoryOpen(false)}
        />
      )}
      <DataGrid
        className="input-material-table__datagrid"
        ref={gridRef}
        keyExpr="rowKey"
        dataSource={rows}
        showBorders
        showColumnHeaders
        showColumnLines
        showRowLines
        height="100%"
        width="100%"
        allowColumnResizing
        noDataText={isGridLoading || !hasLotDivNo ? "" : "데이터가 없습니다."}
        onContextMenuPreparing={handleContextMenuPreparing}
        onRowUpdating={(e) => {
          // 값은 edits 상태로만 들고 간다 — 그리드가 행 객체를 직접 고치면
          // 저장 뒤 새 목록(기투입수량)이 와도 고친 값이 남아 화면이 그대로였다
          e.cancel = true;
          const key = String(e.key);
          const next = e.newData as Partial<MaterialRow>;
          setEdits((prev) => {
            const edit: MaterialEdit = { ...prev[key] };
            if ("inputQty" in next) edit.inputQty = next.inputQty ?? null;
            if ("inputDt" in next) edit.inputDt = next.inputDt ?? null;
            if ("inputRmk" in next) edit.inputRmk = next.inputRmk ?? null;
            return { ...prev, [key]: edit };
          });
        }}
        onCellPrepared={(e) => {
          if (e.rowType !== "data" || !e.data || !e.column.dataField) return;
          const row = e.data as MaterialRow;
          const field = e.column.dataField as keyof MaterialEdit;
          const edit = edits[row.rowKey];
          e.cellElement.classList.toggle(
            "cell-state--edited",
            Boolean(edit && field in edit),
          );
          e.cellElement.classList.toggle(
            "cell-state--required-error",
            showRequiredErrors &&
              Number(row.inputQty) > 0 &&
              field === "inputDt" &&
              !row.inputDt,
          );
        }}
      >
        <LoadPanel enabled={isGridLoading} showIndicator showPane />
        <Editing
          mode="cell"
          allowUpdating
          allowAdding={false}
          allowDeleting={false}
          startEditAction="dblClick"
        />
        <Scrolling mode="standard" useNative={true} showScrollbar="always" />
        {/* 폭 (시안 6128:61413): 순번 50 · 총수량/기투입수량/잔량/투입수량 100, 나머지 6 개는
            남은 폭을 똑같이 (시안 121.2). 기투입수량은 100 이면 머리글 필터에 글자가 3 가려져 104 */}
        <Column
          caption="순번"
          dataField="seqNo"
          alignment="center"
          width={50}
          allowEditing={false}
        />
        <Column
          caption="품번"
          dataField="mtrlItmCd"
          alignment="left"
          allowEditing={false}
          cellRender={renderLeftCell}
          headerCellRender={requiredHeaderPinNo}
        />
        <Column
          caption="품명"
          dataField="itmNm"
          alignment="center"
          allowEditing={false}
          cellRender={renderLeftCell}
        />
        <Column
          caption="규격"
          dataField="itmSzNm"
          alignment="center"
          allowEditing={false}
          cellRender={renderLeftCell}
        />
        <Column
          caption="총수량"
          dataField="ttlQty"
          width={100}
          allowEditing={false}
          {...numberColumn("quantity")}
        />
        <Column
          caption="기투입수량"
          dataField="inaudQty"
          width={104}
          allowEditing={false}
          {...numberColumn("quantity")}
        />
        <Column
          caption="잔량"
          dataField="rmnQty"
          width={100}
          allowEditing={false}
          {...numberColumn("quantity")}
        />
        <Column
          caption="투입수량"
          dataField="inputQty"
          width={100}
          {...numberColumn("quantity")}
          headerCellRender={requiredHeaderInputQty}
        />
        <Column
          caption="투입일자"
          dataField="inputDt"
          dataType="date"
          alignment="center"
          format="yyyy-MM-dd"
          editorOptions={{ dateSerializationFormat: "yyyy-MM-dd" }}
          headerCellRender={requiredHeaderInputDate}
        />
        <Column
          caption="비고"
          dataField="inputRmk"
          alignment="center"
          cellRender={renderLeftCell}
        />
      </DataGrid>
    </div>
  );
};
