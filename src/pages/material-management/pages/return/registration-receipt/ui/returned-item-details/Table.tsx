import { useEffect } from "react";
import dayjs from "dayjs";
import {
  DataGrid,
  Column,
  Editing,
  Lookup,
  Paging,
  Scrolling,
} from "devextreme-react/data-grid";
import { useExportAsDocs } from "@/features/export-docs";
import { PanelHeader, numberColumn } from "@/shared";
import { ReturnStatusBadge } from "@/entities/sales-return";
import {
  isEditable,
  type ReturnLine,
  type ReturnLineRow,
} from "../../model/lines";
import "./styles.scss";

/** 고칠 수 있는 칸 — 반품일자는 새 반품만 (서버 수정 API 에 반품일자가 없다) */
type EditableField = "rtnDt" | "rtnQty" | "rtnPrc" | "rtnTaxAmt" | "rtnRsn" | "rtnLocCd" | "rtnRmk";

type ReturnItemDetailsProps = {
  rows: ReturnLineRow[];
  isFetching?: boolean;
  /** 위에서 출고를 골랐는지 — 안 골랐으면 비어 있다 */
  hasShipment: boolean;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onLineChange: (key: string, patch: Partial<ReturnLine>) => void;
  warehouseOptions: { label: string; value: string }[];
};

/**
 * 입고창고 칸의 고르기 목록에서 글자로 찾는다 (검수3 #68 "콤보박스에 검색기능" —
 * 이 칸은 공용 Select 가 아니라 DevExtreme Lookup 이라 검색이 빠져 있었다).
 * 모듈 상수로 둔다: 렌더마다 새 객체를 주면 편집 중인 칸이 다시 그려진다
 */
const WAREHOUSE_EDITOR_OPTIONS = { searchEnabled: true, searchMode: "contains" };

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

const StatusCell = ({ data }: { data: ReturnLineRow }) =>
  data.isNew ? null : <ReturnStatusBadge status={data.rtnSt} name={data.rtnStNm} />;

/**
 * 반품 등록 내역 — 위에서 고른 출고의 반품 (`GET /inaud/sal/return/reg/list`, R · A · C 전체).
 * 시안 7347:44756: 손잡이 20 · 순번 · 반품번호 · 반품일자 · 원출고순번 · 수주번호 · 품번 · 품명 ·
 * 규격 · 반품수량 · 반품단가 · 공급가액 · 부가세 · 반품금액 · 반품사유 · 상태 · 입고창고 · 비고.
 * 새 반품(행추가)과 승인대기(R)만 고친다 — 수량 · 단가 · 부가세 · 반품사유 · 입고창고 · 비고,
 * 새 반품은 반품일자도. 공급가액 = 수량 × 단가, 반품금액 = 공급가액 + 부가세 (서버 값이 최종).
 */
export const ReturnItemDetails = ({
  rows,
  isFetching = false,
  hasShipment,
  selectedKey,
  onSelect,
  onLineChange,
  warehouseOptions,
}: ReturnItemDetailsProps) => {
  const { gridRef, handleContextMenuPreparing } = useExportAsDocs();

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [gridRef, isFetching]);

  return (
    <div className="return-item-details panel">
      {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄 (유진선 2026-08-07) */}
      <PanelHeader
        title="반품 등록 내역"
        count={hasShipment ? rows.length : 0}
        // 돋보기를 누르면 헤더에 검색칸이 열리고 이 표를 바로 거른다 (searchByText)
        onSearch={() => {}}
      />
      <div className="table-wrapper">
        <DataGrid
          keyExpr="key"
          ref={gridRef}
          dataSource={hasShipment ? rows : []}
          height="100%"
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          focusedRowEnabled
          focusedRowKey={selectedKey ?? undefined}
          onFocusedRowChanged={(e) => {
            const key = e.row?.data?.key;
            if (key && key !== selectedKey) onSelect(key);
          }}
          onEditingStart={(e) => {
            const line = e.data as ReturnLineRow;
            if (!isEditable(line) || (e.column?.dataField === "rtnDt" && !line.isNew)) {
              e.cancel = true;
            }
          }}
          onRowUpdating={(e) => {
            const patch: Partial<ReturnLine> = {};
            const data = e.newData as Partial<Record<EditableField, unknown>>;
            if ("rtnQty" in data) patch.rtnQty = Math.max(Number(data.rtnQty) || 0, 0);
            if ("rtnPrc" in data) patch.rtnPrc = Math.max(Number(data.rtnPrc) || 0, 0);
            if ("rtnTaxAmt" in data) patch.rtnTaxAmt = Math.max(Number(data.rtnTaxAmt) || 0, 0);
            if ("rtnDt" in data) {
              const value = data.rtnDt;
              patch.rtnDt = value ? dayjs(value as string | Date).format("YYYY-MM-DD") : "";
            }
            if ("rtnRsn" in data) patch.rtnRsn = String(data.rtnRsn ?? "");
            if ("rtnLocCd" in data) patch.rtnLocCd = String(data.rtnLocCd ?? "");
            if ("rtnRmk" in data) patch.rtnRmk = String(data.rtnRmk ?? "");
            onLineChange(e.key as string, patch);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
        >
          <Editing mode="cell" allowUpdating />
          <Scrolling mode="standard" showScrollbar="always" useNative />
          <Paging enabled={false} />
          {/* 폭 — 시안 순번 50 · 반품수량 80 · 금액 넷 100 · 반품사유 · 비고 150, 나머지 107.
              `QC261021-0002` · 머리글(헤더 필터 자리 포함)이 들어가도록 몇 칸은 넓혔다 */}
          <Column
            name="row-handle"
            caption=""
            width={20}
            cssClass="registration-receipt__row-handle"
            allowResizing={false}
            allowEditing={false}
            cellRender={() => null}
          />
          <Column
            caption="순번"
            alignment="center"
            width={50}
            allowEditing={false}
            cellRender={({ rowIndex }) => <>{rowIndex + 1}</>}
          />
          <Column caption="반품번호" dataField="rtnNo" alignment="center" width={130} allowEditing={false} />
          <Column
            caption="반품일자"
            dataField="rtnDt"
            alignment="center"
            width={110}
            dataType="date"
            format="yyyy-MM-dd"
            editorOptions={{ dateSerializationFormat: "yyyy-MM-dd", displayFormat: "yyyy-MM-dd" }}
          />
          <Column caption="원출고순번" dataField="orgInsrlSeq" alignment="center" width={110} allowEditing={false} />
          <Column caption="수주번호" dataField="slRlseNo" alignment="center" width={120} allowEditing={false} />
          <Column caption="품번" dataField="itmCd" alignment="center" width={110} allowEditing={false} />
          <Column caption="품명" dataField="itmNm" alignment="center" minWidth={110} allowEditing={false} cellRender={LeftText} />
          <Column caption="규격" dataField="itmSzNm" alignment="center" minWidth={110} allowEditing={false} cellRender={LeftText} />
          <Column caption="반품수량" dataField="rtnQty" width={96} {...numberColumn("quantity")} />
          <Column caption="반품단가" dataField="rtnPrc" width={100} {...numberColumn("price")} />
          <Column caption="공급가액" dataField="rtnSupplyAmt" width={100} allowEditing={false} {...numberColumn("amount")} />
          <Column caption="부가세" dataField="rtnTaxAmt" width={100} {...numberColumn("amount")} />
          <Column caption="반품금액" dataField="rtnAmt" width={100} allowEditing={false} {...numberColumn("amount")} />
          <Column caption="반품사유" dataField="rtnRsn" alignment="center" width={150} cellRender={LeftText} />
          <Column
            caption="상태"
            dataField="rtnStNm"
            alignment="center"
            width={96}
            allowEditing={false}
            cssClass="registration-receipt__state"
            cellRender={StatusCell}
          />
          <Column
            caption="입고창고"
            dataField="rtnLocCd"
            alignment="center"
            width={110}
            editorOptions={WAREHOUSE_EDITOR_OPTIONS}
          >
            <Lookup dataSource={warehouseOptions} valueExpr="value" displayExpr="label" />
          </Column>
          <Column caption="비고" dataField="rtnRmk" alignment="center" width={150} cellRender={LeftText} />
        </DataGrid>
      </div>
    </div>
  );
};
