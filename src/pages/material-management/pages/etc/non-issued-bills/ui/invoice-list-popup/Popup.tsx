import { useCallback, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { Popup } from "devextreme-react/popup";
import {
  DataGrid,
  Column,
  Selection,
  type DataGridRef,
} from "devextreme-react/data-grid";
import type {
  CellPreparedEvent,
  RowPreparedEvent,
  SelectionChangedEvent,
} from "devextreme/ui/data_grid";
import { toast } from "sonner";
import { Close16Icon } from "@/shared/assets/images/icons";
import { Button, ConfirmPopup, DatePicker, numberColumn } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { toSysUserNames, useSysUserList } from "@/entities/sys-user";
import {
  useDeleteIssueHistoryMutation,
  useIssueHistoryQuery,
} from "../../api";
import { useItemNames } from "../../model/item-names";
import { toIssueHistoryRow } from "../../model/map";
import type { IssueHistoryRow } from "../../model/types";
import type { InvoiceListProps } from "./types";

import { POPUP_MAX_HEIGHT, POPUP_MAX_WIDTH } from "@/shared/config";
import "@/shared/assets/styles/registration-popup.scss";
import "./styles.scss";

const renderLeftCell = ({ value }: { value?: string }) => (
  <div className="custom-table-cell left">{value}</div>
);

/** 마감된 이력은 흐리게 — 삭제할 수 없다 */
const markClosedRow = (e: RowPreparedEvent<IssueHistoryRow, string>) => {
  if (e.rowType !== "data") return;
  e.rowElement.classList.toggle("issue-history__row--closed", e.data.closed);
};

/** 마감된 이력의 체크박스는 눌리지 않는다 */
const disableClosedCheck = (e: CellPreparedEvent<IssueHistoryRow, string>) => {
  if (e.rowType !== "data" || e.column.type !== "selection") return;
  e.cellElement.classList.toggle("issue-history__check--disabled", e.data.closed);
};

/**
 * [1616] 출고불출내역 팝업 — 청구서와 상관없이 기간 안의 출고이력을 회차별로 보인다
 * (`GET /comm/item/out/history?fmDt=&toDt=`, 명세 API ④ 의 19개 컬럼 순서, 검수3 #104).
 *
 * - `불출일자` 기간은 서버가 거른다 (비우면 전체 기간).
 * - `삭제` — 고른 이력을 확인 팝업 뒤 `DELETE /comm/item/out/history` 로 한 줄씩
 *   지운다 (키는 출고번호 + 출고순번). 서버가 청구 누적출고를 되돌리고 재고를
 *   복구하므로 화면에서 재고를 따로 고치지 않는다. 마감된 이력은 고를 수 없다.
 * - 예전 시안의 `저장` 은 이 창에서 저장할 것이 없어 뺐다 (표는 읽기 전용).
 */
export const InvoiceListPopup: React.FC<InvoiceListProps> = ({
  open,
  onClose,
}) => {
  // 기간은 `조회` 를 눌러야 반영된다 — 입력값과 적용값을 나눠 둔다.
  // 열 때마다 Page 가 새로 그려 기간은 한 달 전 ~ 오늘(다른 화면 조회기간과 같다)로,
  // 고른 것은 지워진 채 시작한다. 예전에는 비어 있었다 (검수3 #51 — 오늘 표시)
  const [fromDraft, setFromDraft] = useState(() =>
    dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  );
  const [toDraft, setToDraft] = useState(() => dayjs().format("YYYY-MM-DD"));
  const [range, setRange] = useState(() => ({
    fmDt: fromDraft,
    toDt: toDraft,
  }));
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const gridRef = useRef<DataGridRef>(null);

  const historyQuery = useIssueHistoryQuery(range, open);
  const deleteMutation = useDeleteIssueHistoryMutation();
  const usersQuery = useSysUserList();
  const itemNames = useItemNames();

  const rows = useMemo(() => {
    const names = toSysUserNames(usersQuery.data);
    return (historyQuery.data ?? []).map((item) =>
      toIssueHistoryRow(item, names, itemNames),
    );
  }, [historyQuery.data, usersQuery.data, itemNames]);

  const checkedRows = useMemo(
    () => rows.filter((row) => checkedKeys.includes(row.id) && !row.closed),
    [rows, checkedKeys],
  );

  /** 마감된 이력은 고르지 않는다 — 전체 선택으로 들어와도 뺀다 */
  const handleSelectionChanged = useCallback(
    (e: SelectionChangedEvent<IssueHistoryRow, string>) => {
      const closed = e.selectedRowsData
        .filter((row) => row.closed)
        .map((row) => row.id);
      if (closed.length > 0) {
        void e.component.deselectRows(closed);
        return;
      }
      setCheckedKeys(e.selectedRowKeys);
    },
    [],
  );

  const handleSearch = () => {
    if (fromDraft && toDraft && fromDraft > toDraft) {
      toast.error("시작일이 종료일보다 늦습니다.");
      return;
    }
    setCheckedKeys([]);
    // 기간이 같아도 `조회` 를 누르면 다시 받는다 — 바뀌면 키가 달라져 알아서 받는다
    if (fromDraft === range.fmDt && toDraft === range.toDt) {
      void historyQuery.refetch();
      return;
    }
    setRange({ fmDt: fromDraft, toDt: toDraft });
  };

  /** 한 줄씩 지운다 — API 가 출고번호·순번 하나씩만 받는다 */
  const handleDelete = async () => {
    setConfirmDelete(false);
    const targets = checkedRows;
    const failures: string[] = [];
    for (const row of targets) {
      try {
        await deleteMutation.mutateAsync({
          insrlNo: row.issueNo,
          insrlSeq: row.issueSeq,
        });
      } catch (error) {
        failures.push(
          extractApiErrorMessage(error, `${row.issueNo}-${row.issueSeq}`),
        );
      }
    }
    setCheckedKeys([]);

    if (failures.length > 0) {
      // 없는 이력을 지우면 서버가 500 을 줄 수 있다 (명세 API ⑤ 알려진 오류) —
      // 목록은 이미 다시 받았으니 지금 상태를 확인하게 한다
      toast.error(
        `${failures.length}건을 삭제하지 못했습니다. 출고불출내역을 다시 확인해 주세요. (${failures[0]})`,
      );
      return;
    }
    toast.success(`${targets.length}건 삭제되었습니다.`);
  };

  return (
    <Popup
      className="registartion-popup"
      visible={open}
      onHiding={onClose}
      // 열리는 애니메이션(축소 → 원래 크기)이 끝난 뒤 표 높이를 다시 잰다 — 애니메이션
      // 중에 잰 행 높이가 작게 나와, 높이가 정해진 표에 세로 스크롤이 괜히 생겼다
      onShown={() => gridRef.current?.instance().updateDimensions()}
      showTitle={false}
      hideOnOutsideClick
      // VER.3 popup.VER.3 (6543:66983) — 1523×714. 상자(r8 · 그림자 없음)는 공통 스타일의 __wrapper
      width={1523}
      height={714}
      // 화면이 작으면 둘레 24 를 남기고 줄어든다 — 표는 안에서 스크롤 (유진선 2026-10-13)
      maxWidth={POPUP_MAX_WIDTH}
      maxHeight={POPUP_MAX_HEIGHT}
      wrapperAttr={{ class: "registration-popup__wrapper" }}
    >
      <div className="registration-popup issue-history">
        <div className="registration-popup__header">
          <h4 className="registration-popup__header-title">출고불출내역</h4>
          <Close16Icon
            className="registration-popup__header-close"
            width={16}
            height={16}
            onClick={onClose}
          />
        </div>
        <div className="registration-popup__fields-wrapper">
          {/* 옛 시안(3872:50389) — `불출 일자` 기간 + 조회 */}
          <span className="registration-popup__fields-label">불출일자</span>
          <div className="registration-popup__fields-datepickers">
            <DatePicker
              className="registration-popup__fields-datepicker"
              value={fromDraft}
              onChange={setFromDraft}
            />
            <span className="registration-popup__fields-label">~</span>
            <DatePicker
              className="registration-popup__fields-datepicker"
              value={toDraft}
              onChange={setToDraft}
            />
          </div>
          <Button
            className="registration-popup__fields-btn"
            onClick={handleSearch}
          >
            조회
          </Button>
          {/* 삭제 — VER.3 에서는 건수 줄이 아니라 조회 줄 오른쪽 끝 (6543:67013) */}
          <div className="registration-popup__fields-actions">
            <Button
              className="registration-popup__fields-action"
              disabled={checkedRows.length === 0 || deleteMutation.isPending}
              onClick={() => setConfirmDelete(true)}
            >
              삭제
            </Button>
          </div>
        </div>
        <div className="registration-popup__table">
          <div className="registration-popup__table-header">
            <p className="registration-popup__table-header-text">
              전체 {rows.length}건
            </p>
          </div>
          <div className="registration-popup__grid-wrapper">
            <DataGrid
              className="registration-popup__grid"
              height="100%"
              ref={gridRef}
              keyExpr="id"
              dataSource={rows}
              selectedRowKeys={checkedKeys}
              onSelectionChanged={handleSelectionChanged}
              onRowPrepared={markClosedRow}
              onCellPrepared={disableClosedCheck}
              showBorders
              showColumnHeaders
              showColumnLines
              showRowLines
              allowColumnResizing
              noDataText={
                historyQuery.isFetching ? "로딩 중..." : "데이터가 없습니다."
              }
            >
              {/* 체크는 체크박스 칸을 눌렀을 때만 — "onClick"(기본) 이면 다른 칸을 눌러도 체크가
                  바뀌고, 한 줄만 고른 동안에는 나머지 줄의 체크박스가 숨었다 (#687 과 같은 방식) */}
              <Selection mode="multiple" showCheckBoxesMode="always" />
              {/* 명세 API ④ 최종 컬럼 순서 — 출고순번 뒤에 청구번호 · 청구순번.
                  번호 칸은 130 — `DO261028-0001` 이 120 에서 잘렸다.
                  80 칸은 머리글 필터를 끈다 (네 글자 머리글이 아이콘 자리 때문에 잘린다) */}
              <Column
                caption="불출일자"
                dataField="issueDate"
                alignment="center"
                minWidth={100}
              />
              <Column
                caption="청구일자"
                dataField="requestDate"
                alignment="center"
                minWidth={100}
              />
              <Column
                caption="출고번호"
                dataField="issueNo"
                alignment="center"
                minWidth={130}
              />
              <Column
                caption="출고순번"
                dataField="issueSeq"
                alignment="center"
                width={80}
                allowHeaderFiltering={false}
              />
              <Column
                caption="청구번호"
                dataField="requestNo"
                alignment="center"
                minWidth={130}
              />
              <Column
                caption="청구순번"
                dataField="requestSeq"
                alignment="center"
                width={80}
                allowHeaderFiltering={false}
              />
              <Column
                caption="분류"
                dataField="category"
                alignment="center"
                minWidth={80}
              />
              <Column
                caption="품번"
                dataField="itemCode"
                alignment="center"
                minWidth={110}
              />
              <Column
                caption="품명"
                dataField="itemName"
                alignment="center"
                minWidth={120}
                cellRender={renderLeftCell}
              />
              <Column
                caption="규격"
                dataField="spec"
                alignment="center"
                minWidth={120}
                cellRender={renderLeftCell}
              />
              <Column
                caption="단위"
                dataField="unit"
                alignment="center"
                minWidth={80}
              />
              <Column
                caption="청구수량"
                dataField="requestQty"
                width={80}
                allowHeaderFiltering={false}
                {...numberColumn("quantity")}
              />
              <Column
                caption="불출수량"
                dataField="issueQty"
                width={80}
                allowHeaderFiltering={false}
                {...numberColumn("quantity")}
              />
              <Column
                caption="잔여수량"
                dataField="remainQty"
                width={80}
                allowHeaderFiltering={false}
                {...numberColumn("quantity")}
              />
              <Column
                caption="청구사유"
                dataField="reason"
                alignment="center"
                minWidth={120}
                cellRender={renderLeftCell}
              />
              <Column
                caption="요청부서"
                dataField="department"
                alignment="center"
                minWidth={100}
              />
              <Column
                caption="요청자"
                dataField="requester"
                alignment="center"
                minWidth={90}
              />
              <Column
                caption="비고"
                dataField="remark"
                alignment="center"
                minWidth={150}
                cellRender={renderLeftCell}
              />
            </DataGrid>
          </div>
        </div>
        {/* 확인/취소가 똑같이 창만 닫고 있어 `닫기` 하나로 둔다 ([1600] 가입고 내역과 같다) */}
        <div className="registration-popup__footer">
          <Button className="registration-popup__footer-btn" onClick={onClose}>
            닫기
          </Button>
        </div>
      </div>

      {confirmDelete && (
        <ConfirmPopup
          isOpen
          text={`선택한 출고이력 ${checkedRows.length}건을 삭제하시겠습니까? 재고와 청구잔량이 원래대로 돌아갑니다.`}
          btnCount="double"
          cancelText="취소"
          okText="삭제"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => void handleDelete()}
        />
      )}
    </Popup>
  );
};
