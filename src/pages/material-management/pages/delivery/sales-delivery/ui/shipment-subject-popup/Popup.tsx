import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import { Popup } from "devextreme-react/popup";
import { DataGrid, Column, Selection, type DataGridRef } from "devextreme-react/data-grid";
import type { ShipmentSubjectProps } from "./types";
import { Close16Icon } from "@/shared/assets/images/icons";
import {
  Button,
  ConfirmPopup,
  DatePicker,
  Select,
  numberColumn,
  toCodeOptions,
} from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import {
  useCoCallListQuery,
  useDeleteIgsMutation,
  useIgsHistoryQuery,
} from "../../api";
import { mapHistoryItemToRow } from "../../model/map";

import { POPUP_MAX_HEIGHT, POPUP_MAX_WIDTH } from "@/shared/config";
import "@/shared/assets/styles/registration-popup.scss";

const ALL = "";

/** 쓰기 응답의 성공 코드 — 테스트 서버가 돌려주는 값은 `OK` */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(String(code ?? "").trim().toUpperCase());

/**
 * [1604] 판매출고 내역 팝업.
 *
 * 2026-08 에는 모양만 있었다 — 표는 고정된 한 줄, 건수는 `전체 123건` 이라는
 * 글자, 거래처는 `전체` 하나, 조회·저장·삭제·확인은 아무 일도 하지 않았다.
 *
 * - 조회  `GET /inaud/igs/history`  기간 + 거래처(비우면 전체)
 * - 삭제  `DELETE /inaud/igs/{판매등록번호}/{순번}?insrlNo&insrlSeq`
 *
 * 삭제 흐름은 [1600] 가입고 내역과 같다 (김연식 2026-09-14) — `삭제` 는 고른 행에
 * 삭제 표시만 하고, 실제 삭제는 `저장` 에서 부른다. 저장하기 전에 창을 닫으면
 * 표시는 사라진다. 표는 읽기 전용이다.
 */
export const ShipmentSubjectPopup: React.FC<ShipmentSubjectProps> = ({
  open,
  onClose,
}) => {
  // 기간·거래처는 `조회` 를 눌러야 반영된다 — 입력값과 적용값을 나눠 둔다
  const gridRef = useRef<DataGridRef>(null);
  const [fromDraft, setFromDraft] = useState("");
  const [toDraft, setToDraft] = useState("");
  const [customerDraft, setCustomerDraft] = useState(ALL);
  const [applied, setApplied] = useState({ fmDt: "", toDt: "", coNo: ALL });
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  /** `삭제` 로 지우기로 표시한 행 — `저장` 을 눌러야 서버에서 지워진다 */
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [confirmSave, setConfirmSave] = useState(false);

  // 열 때마다 최근 한 달 · 전체 거래처로 되돌리고 바로 조회한다
  useEffect(() => {
    if (!open) return;
    const toDt = dayjs().format("YYYY-MM-DD");
    const fmDt = dayjs().subtract(1, "month").format("YYYY-MM-DD");
    setFromDraft(fmDt);
    setToDraft(toDt);
    setCustomerDraft(ALL);
    setApplied({ fmDt, toDt, coNo: ALL });
    setCheckedKeys([]);
    // 저장하지 않은 삭제 표시는 창을 닫으면 없던 일이 된다
    setMarkedIds([]);
  }, [open]);

  const historyQuery = useIgsHistoryQuery(
    applied.fmDt,
    applied.toDt,
    applied.coNo,
    open,
  );
  const deleteMutation = useDeleteIgsMutation();
  const customersQuery = useCoCallListQuery();

  // 리본 조회단과 같은 `코드 / 코드명` 콤보에 `전체` 를 앞에 붙인다
  const customerOptions = useMemo(
    () => [
      { label: "전체", value: ALL, code: "", name: "전체" },
      ...toCodeOptions(customersQuery.data, { code: "coNo", name: "coNm" }),
    ],
    [customersQuery.data],
  );

  /** 내역의 거래처명이 비어 오면(테스트 서버) 거래처 목록에서 이름을 찾는다 */
  const rows = useMemo(() => {
    const nameOf = new Map(
      (customersQuery.data ?? []).map((c) => [c.coNo ?? "", c.coNm ?? ""]),
    );
    return (historyQuery.data ?? []).map((item, index) => {
      const row = mapHistoryItemToRow(item, index);
      return row.correspondent
        ? row
        : {
            ...row,
            correspondent:
              nameOf.get(row.correspondentCd) || row.correspondentCd,
          };
    });
  }, [historyQuery.data, customersQuery.data]);

  const checkedRows = useMemo(
    () => rows.filter((r) => checkedKeys.includes(r.id)),
    [rows, checkedKeys],
  );

  /** 저장을 기다리는 삭제 표시 행 */
  const markedRows = useMemo(
    () => rows.filter((r) => markedIds.includes(r.id)),
    [rows, markedIds],
  );

  /** `삭제` — 서버는 건드리지 않고 고른 행에 삭제 표시만 남긴다 */
  const handleMarkForDelete = () => {
    setMarkedIds((prev) => Array.from(new Set([...prev, ...checkedKeys])));
    setCheckedKeys([]);
  };

  /** `저장` — 표시해 둔 행을 실제로 지운다. API 가 한 건씩 받아서 줄마다 부른다 */
  const handleSave = async () => {
    const failures: string[] = [];
    for (const row of markedRows) {
      try {
        const result = await deleteMutation.mutateAsync({
          slOrdNo: row.slOrdNo,
          slOrdSeq: row.slOrdSeq,
          insrlNo: row.insrlNo,
          insrlSeq: row.insrlSeq,
        });
        if (!isSuccessCode(result?.rtnCd)) {
          failures.push(result?.rtnMsg || row.salesNumber);
        }
      } catch (error) {
        failures.push(extractApiErrorMessage(error, row.salesNumber));
      }
    }

    const total = markedRows.length;
    setConfirmSave(false);
    setCheckedKeys([]);
    setMarkedIds([]);
    void historyQuery.refetch();

    if (failures.length > 0) {
      toast.error(`저장에 실패했습니다. (${failures[0]})`);
      return;
    }
    toast.success(`${total}건 삭제되었습니다`);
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
      {/* [1604] VER.3 시안 (Figma `popup.VER.3` = 6543:66982) — 다섯 내역 팝업 공통 스타일로 그린다 */}
      <div className="registration-popup">
        <div className="registration-popup__header">
          <h4 className="registration-popup__header-title">판매출고 내역</h4>
          <Close16Icon
            className="registration-popup__header-close"
            width={16}
            height={16}
            onClick={onClose}
          />
        </div>
        <div className="registration-popup__fields-wrapper">
          {/* [1604] 2026-08-25: 조회 항목명 — 가입고 일자 > 판매출고 일자 */}
          <span className="registration-popup__fields-label">판매출고 일자</span>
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
          <span className="registration-popup__fields-label">거래처</span>
          <Select
            className="registration-popup__fields-select"
            data={customerOptions}
            value={customerDraft}
            onChange={(next) => setCustomerDraft(String(next ?? ALL))}
            loading={customersQuery.isFetching}
            placeholder="전체"
          />
          <Button
            className="registration-popup__fields-btn"
            onClick={() => {
              const next = { fmDt: fromDraft, toDt: toDraft, coNo: customerDraft };
              const unchanged =
                next.fmDt === applied.fmDt &&
                next.toDt === applied.toDt &&
                next.coNo === applied.coNo;
              setApplied(next);
              setCheckedKeys([]);
              // 조건을 그대로 두고 눌렀을 때도 다시 불러야 한다 — 조회 키가
              // 같으면 캐시가 그대로라 요청도, 화면 변화도 없다 ([1600] 과 같은 이유).
              // 조건이 바뀌었으면 새 키로 알아서 부르므로 한 번만 보낸다
              if (unchanged) void historyQuery.refetch();
            }}
          >
            조회
          </Button>
          {/* VER.3(6543:67013) 는 저장·삭제를 건수 줄이 아니라 조회와 같은 줄
              오른쪽 끝에 둔다. 파란 버튼은 없다 — 둘 다 테두리만 */}
          <div className="registration-popup__fields-actions">
            {/* 표시해 둔 삭제를 확정한다 — 표시가 없으면 할 일이 없다 */}
            <Button
              className="registration-popup__fields-action"
              disabled={markedRows.length === 0 || deleteMutation.isPending}
              onClick={() => setConfirmSave(true)}
            >
              저장
            </Button>
            <Button
              className="registration-popup__fields-action"
              disabled={checkedRows.length === 0 || deleteMutation.isPending}
              onClick={handleMarkForDelete}
            >
              삭제
            </Button>
          </div>
        </div>
        <div className="registration-popup__table">
          {/* VER.3(6543:67020) 는 건수만 남는다 — 저장·삭제는 위 필터 줄로 갔다 */}
          <div className="registration-popup__table-header">
            <p className="registration-popup__table-header-text">
              전체 {rows.length}건
            </p>
          </div>
          <div className="registration-popup__grid-wrapper">
            <DataGrid
              // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
              height="100%"
              ref={gridRef}
              className="registration-popup__grid"
              keyExpr={"id"}
              dataSource={rows}
              selectedRowKeys={checkedKeys}
              onSelectionChanged={(e) =>
                setCheckedKeys(e.selectedRowKeys.map(String))
              }
              showBorders
              showColumnHeaders
              showColumnLines
              showRowLines
              allowColumnResizing
              noDataText={
                historyQuery.isFetching ? "로딩 중..." : "데이터가 없습니다."
              }
              onRowPrepared={(e) => {
                if (e.rowType !== "data") return;
                // 저장 전까지는 지워질 예정이라는 표시만 남긴다
                e.rowElement.classList.toggle(
                  "row-marked-delete",
                  markedIds.includes(String(e.key)),
                );
              }}
            >
              {/* 지울 행을 고르는 체크 칸 — 시안에는 없다([1600] 과 같은 추가) */}
              {/* 체크는 체크박스 칸을 눌렀을 때만 — "onClick"(기본) 이면 다른 칸을 눌러도 체크가
                  바뀌고, 한 줄만 고른 동안에는 나머지 줄의 체크박스가 숨었다 (#687 과 같은 방식) */}
              <Selection mode="multiple" showCheckBoxesMode="always" />
              <Column type="selection" width={60} />
              {/* 시안은 60 이지만 시안 표에는 필터 아이콘이 없다 — 우리 그리드는
                  HeaderFilter 가 켜져 있어 60 이면 `순번` 이 `순` 으로 잘린다.
                  디테일 그리드에서 같은 문제를 고친 방식(#243)대로 80 으로 넓힌다 */}
              <Column
                caption="순번"
                dataField="turn"
                alignment="center"
                width={80}
              />
              <Column
                caption="거래처"
                dataField="correspondent"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              {/* `S251022-0001 / 1` (수주번호 / 순번) 은 132 — 115 에서 잘렸다 */}
              <Column
                caption="수주번호"
                dataField="orderNumber"
                alignment="center"
                minWidth={140}
              />
              <Column
                caption="수주일자"
                dataField="orderDate"
                alignment="center"
                minWidth={115}
              />
              <Column
                caption="출고일자"
                dataField="deliveryDate"
                alignment="center"
                minWidth={115}
              />
              <Column
                caption="품번"
                dataField="productNumber"
                alignment="center"
                minWidth={115}
              />
              <Column
                caption="품명"
                dataField="productName"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                caption="규격"
                dataField="standard"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
              <Column
                caption="단위"
                dataField="unit"
                alignment="center"
                minWidth={80}
              />
              <Column
                caption="수주수량"
                dataField="orderQuantity"
                minWidth={120}
                {...numberColumn("quantity")}
              />
              <Column
                caption="출고수량"
                dataField="deliveryQuantity"
                minWidth={120}
                {...numberColumn("quantity")}
              />
              {/* [1604] 2026-08-25: 출고수량 뒤에 잔량 */}
              <Column
                caption="잔량"
                dataField="remainingQuantity"
                minWidth={115}
                {...numberColumn("quantity")}
              />
              <Column
                caption="단가"
                dataField="unitPrice"
                minWidth={115}
                {...numberColumn("price")}
              />
              <Column
                caption="공급가"
                dataField="supplyPrice"
                minWidth={120}
                {...numberColumn("amount")}
              />
              <Column
                caption="부가세"
                dataField="surtax"
                minWidth={115}
                {...numberColumn("amount")}
              />
              {/* [1604] 2026-08-25: 부가세 뒤에 합계 · 판매번호 */}
              <Column
                caption="합계"
                dataField="total"
                minWidth={115}
                {...numberColumn("amount")}
              />
              <Column
                caption="판매번호"
                dataField="salesNumber"
                alignment="center"
                minWidth={120}
              />
              <Column
                caption="비고"
                dataField="note"
                alignment="center"
                minWidth={115}
                cellRender={({ value }) => (
                  <div className="custom-table-cell left">{value}</div>
                )}
              />
            </DataGrid>
          </div>
        </div>
        <div className="registration-popup__footer">
          {/* VER.3(6543:67069·67070) — 확인도 테두리만, 파랑이 아니다.
              표는 읽기 전용이라 확인·취소 모두 창을 닫는다 */}
          <Button className="registration-popup__footer-btn" onClick={onClose}>
            확인
          </Button>
          <Button className="registration-popup__footer-btn" onClick={onClose}>
            취소
          </Button>
        </div>
      </div>

      {/* 되돌릴 수 없는 쪽은 삭제 표시가 아니라 저장이라 확인은 여기서 받는다 */}
      {confirmSave && (
        <ConfirmPopup
          isOpen
          btnCount="double"
          text={`삭제 표시한 ${markedRows.length}건을 삭제합니다. 저장하시겠습니까?`}
          okText="저장"
          cancelText="취소"
          confirmDisabled={deleteMutation.isPending}
          cancelDisabled={deleteMutation.isPending}
          onConfirm={handleSave}
          onCancel={() => setConfirmSave(false)}
        />
      )}
    </Popup>
  );
};
