import { useEffect, useRef } from "react";
import {
  Column,
  DataGrid,
  type DataGridRef,
  Paging,
  Scrolling,
  Selection,
  Sorting,
} from "devextreme-react/data-grid";
import { PanelHeader, numberColumn } from "@/shared";

export type ListTab = "orders" | "collections";

/** 수주 목록 한 줄 — `GET /sal/clt/bil/mst/list` */
export type OrderRow = {
  slRlseNo: string;
  slRlseDt: string;
  coNo: string;
  coNm: string;
  slAmt: number;
  /** 기수금액 */
  cltAmt: number;
  /** 미수잔액 (할인 포함 채권 감소 뒤) */
  rmnAmt: number;
  /** 수금상태 — 서버 값 그대로 */
  cltSt: string;
};

/** 수금 내역 한 줄 — `GET /sal/clt/bil/list` (수금번호당 한 줄) */
export type CollectionRow = {
  version: number;
  cltBilNo: string;
  cltBilDt: string;
  areaCd: string;
  coNo: string;
  coNm: string;
  /** 실제 수금액 합계 */
  cltAmt: number;
  bilRmk: string;
};

/**
 * 상태 — 서버의 cltSt 로 정한다 (노션 5-3, 화면에서 다시 계산하지 않는다).
 * 색은 시안 SemiBold 12: 미수 #FF5B5B · 부분수금 #0075FF · 수금완료 #10C469,
 * 시안에 없는 초과수금 · 금액없음은 기본 글자색
 */
const STATUS_CLASS: Record<string, string> = {
  미수: "unpaid",
  부분수금: "partial",
  수금완료: "paid",
};

/** 보이는 글자는 시안(7402:148479)대로 — 서버 값 `미수` · `부분수금` 은 `미수금` · `일부 수금` 으로 */
const STATUS_LABEL: Record<string, string> = {
  미수: "미수금",
  부분수금: "일부 수금",
};

const StatusCell = ({ value }: { value: string }) => (
  <span
    className={`collection-status collection-status--${STATUS_CLASS[value] ?? "other"}`}
  >
    {STATUS_LABEL[value] ?? value}
  </span>
);

const LeftText = ({ value }: { value: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

type ListPanelProps = {
  tab: ListTab;
  onTabChange: (tab: ListTab) => void;
  orders: OrderRow[];
  checkedOrders: string[];
  onCheckedOrdersChange: (keys: string[]) => void;
  collections: CollectionRow[];
  checkedCollections: string[];
  onCheckedCollectionsChange: (keys: string[]) => void;
  /** 지금 폼에 열린 수금 — 수금 내역에서 파랑으로 */
  openCollectionNo: string | null;
  onCollectionOpen: (row: CollectionRow) => void;
  /** 목록을 받아 오는 중 */
  isFetching?: boolean;
};

/**
 * 왼쪽 목록 — 시안 7281:74614: 탭 줄 28 (`수주 목록` · `수금 내역`) + `전체 N건` 줄 28,
 * 아래 표. 수주 목록에서 체크한 수주로 `추가`, 수금 내역에서 줄을 누르면 오른쪽에 연다.
 */
export const ListPanel = ({
  tab,
  onTabChange,
  orders,
  checkedOrders,
  onCheckedOrdersChange,
  collections,
  checkedCollections,
  onCheckedCollectionsChange,
  openCollectionNo,
  onCollectionOpen,
  isFetching = false,
}: ListPanelProps) => {
  // 보이는 탭의 표 하나에만 붙는다 (탭을 바꾸면 key 가 달라 새로 그린다)
  const gridRef = useRef<DataGridRef>(null);

  useEffect(() => {
    const grid = gridRef.current?.instance();
    if (!grid) return;
    if (isFetching) grid.beginCustomLoading("로딩 중...");
    else grid.endCustomLoading();
    return () => grid.endCustomLoading();
  }, [tab, isFetching]);

  return (
    <div className="collection-list panel">
      <div className="panel-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "orders"}
          className={`panel-tabs__tab${tab === "orders" ? " is-active" : ""}`}
          onClick={() => onTabChange("orders")}
        >
          수주 목록
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "collections"}
          className={`panel-tabs__tab${tab === "collections" ? " is-active" : ""}`}
          onClick={() => onTabChange("collections")}
        >
          수금 내역
        </button>
      </div>
      <PanelHeader
        className="panel-tabs__count"
        title=""
        count={tab === "orders" ? orders.length : collections.length}
        showDivider={false}
      />
      <div className="collection-list__scroll">
        {tab === "orders" ? (
          <DataGrid
            key="orders"
            ref={gridRef}
            className="collection-grid"
            height="100%"
            dataSource={orders}
            keyExpr="slRlseNo"
            showBorders
            showRowLines
            showColumnLines
            allowColumnResizing
            selectedRowKeys={checkedOrders}
            onSelectionChanged={(e) =>
              onCheckedOrdersChange(e.selectedRowKeys as string[])
            }
          >
            <Selection mode="multiple" showCheckBoxesMode="always" />
            <Sorting mode="none" />
            <Scrolling mode="standard" showScrollbar="always" useNative />
            <Paging enabled={false} />
            {/* 칸 폭 — 시안 7281:74629: ☐ 40 · 120 · 100 · 103 · 103 · 90 ×3 · 70.
              금액 칸은 96 — `31,150,000`(75.9) + 여백 16 이 90 을 넘어 `31,150,0…` 로 잘렸다.
              모자란 폭은 거래처명(남는 폭)에서 가져온다 */}
            <Column type="selection" width={40} />
            <Column
              dataField="slRlseNo"
              caption="수주번호"
              width={153}
              alignment="center"
            />
            <Column
              dataField="slRlseDt"
              caption="수주일자"
              width={100}
              alignment="center"
            />
            <Column
              dataField="coNo"
              caption="거래처코드"
              width={103}
              alignment="center"
            />
            <Column
              dataField="coNm"
              caption="거래처명"
              minWidth={103}
              alignment="center"
              cellRender={LeftText}
            />
            <Column
              dataField="slAmt"
              caption="작업매출"
              width={96}
              {...numberColumn("amount")}
            />
            <Column
              dataField="cltAmt"
              caption="기수금액"
              width={96}
              {...numberColumn("amount")}
            />
            <Column
              dataField="rmnAmt"
              caption="미수잔액"
              width={96}
              {...numberColumn("amount")}
            />
            <Column
              dataField="cltSt"
              caption="상태"
              width={70}
              alignment="center"
              cellRender={StatusCell}
            />
          </DataGrid>
        ) : (
          <DataGrid
            key="collections"
            ref={gridRef}
            className="collection-grid"
            height="100%"
            dataSource={collections}
            keyExpr="cltBilNo"
            showBorders
            showRowLines
            showColumnLines
            allowColumnResizing
            focusedRowEnabled
            focusedRowKey={openCollectionNo ?? undefined}
            selectedRowKeys={checkedCollections}
            onSelectionChanged={(e) =>
              onCheckedCollectionsChange(e.selectedRowKeys as string[])
            }
            // 줄을 누르면(키보드로 옮겨도) 그 수금을 연다. onRowClick 만 쓰면 파란 줄
            // (focusedRowKey)을 이 화면이 정하는 탓에 마우스 클릭이 묻혀 열리지 않았다
            onFocusedRowChanged={(e) => {
              const row = e.row?.data as CollectionRow | undefined;
              if (row?.cltBilNo && row.cltBilNo !== openCollectionNo) {
                onCollectionOpen(row);
              }
            }}
          >
            <Selection mode="multiple" showCheckBoxesMode="always" />
            <Sorting mode="none" />
            <Scrolling mode="standard" showScrollbar="always" useNative />
            <Paging enabled={false} />
            {/* 칸 폭 — 시안 7281:74013: ☐ 40 · 142 · 100 · 142 · 142 · 100 · 142 */}
            <Column type="selection" width={40} />
            <Column
              dataField="cltBilNo"
              caption="수금번호"
              width={142}
              alignment="center"
            />
            <Column
              dataField="cltBilDt"
              caption="수금일자"
              width={100}
              alignment="center"
            />
            <Column
              dataField="coNo"
              caption="거래처코드"
              width={142}
              alignment="center"
            />
            <Column
              dataField="coNm"
              caption="거래처명"
              width={142}
              alignment="center"
              cellRender={LeftText}
            />
            {/* 시안 머리글은 `작업매출` 이지만 이 표는 수금 건이라 받은 금액을 보인다 */}
            <Column
              dataField="cltAmt"
              caption="수금액"
              width={100}
              {...numberColumn("amount")}
            />
            <Column
              dataField="bilRmk"
              caption="비고"
              minWidth={142}
              alignment="center"
              cellRender={LeftText}
            />
          </DataGrid>
        )}
      </div>
    </div>
  );
};
