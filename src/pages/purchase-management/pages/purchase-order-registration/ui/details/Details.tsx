import { forwardRef } from "react";
import { PanelHeader, ResizableLayout, SelectPrompt } from "@/shared";
import {
  PurchaseOrderDetailsTable,
  type PurchaseOrderDetailsTableHandle,
} from "../details-table/Table";
import { OrderInfoForm } from "../order-info-form/OrderInfoForm";
import type { CoCallItem } from "../../api";
import type {
  MasterListItem,
  OrderInfoReadOnly,
  OrderInfoValues,
} from "../../model/types";
import "./styles.scss";

/** 처음 높이 — VER.3 MRP발주서등록 상세정보 패널(6507:66957)과 같은 176
 *  (머리글 32 + 36 × 4). 우리 표는 두 줄 + 비고라 비고가 남은 72 를 받는다.
 *  스플리터 칸은 패널보다 위아래 테두리 1 씩 커서 +2 */
const INFO_INITIAL_HEIGHT = 178;
/** 줄이면 표가 패널 안에서 굴러간다 — 머리글 + 첫 줄은 남긴다 */
const MIN_INFO_HEIGHT = 120;
const MIN_ITEMS_HEIGHT = 160;

type PurchaseOrderDetailsProps = {
  selectedRow: MasterListItem | null;
  /** 신규 등록 중 — 마스터 선택 없이도 폼을 열어 둔다 */
  isNew: boolean;
  /** 고른 발주의 상세를 서버가 주지 않는 상태 (매입처 없는 발주) */
  detailUnavailable?: boolean;
  values: OrderInfoValues;
  readOnlyValues: OrderInfoReadOnly;
  purchasers: CoCallItem[];
  purchasersLoading?: boolean;
  onChange: (patch: Partial<OrderInfoValues>) => void;
  /** 물품 내역 편집 상태 — 리본 `저장`/`행삭제` 활성화 판단 */
  onDetailDirtyChange?: (dirty: boolean) => void;
  onDetailSelectionChange?: (hasSelection: boolean) => void;
};

export const PurchaseOrderDetails = forwardRef<
  PurchaseOrderDetailsTableHandle,
  PurchaseOrderDetailsProps
>(function PurchaseOrderDetails(
  {
    selectedRow,
    isNew,
    detailUnavailable = false,
    values,
    readOnlyValues,
    purchasers,
    purchasersLoading,
    onChange,
    onDetailDirtyChange,
    onDetailSelectionChange,
  },
  detailTableRef,
) {
  // 2차 테스트 "그리드 세개": 발주 마스터 목록 | 상세 정보 | 발주 물품 내역 을
  // 각각 다른 패널로 둔다. 오른쪽은 위 상세 정보(표 폼) · 아래 물품 내역.
  // 10-06 테스트: 마스터처럼 위아래 사이도 스플리터로 높이를 나눈다
  // (수주등록과 같은 3분할)
  const info = (
    <div className="panel purchase-order-details__info">
      <PanelHeader title="상세정보" />
      <div className="purchase-order-details__info-body">
        {detailUnavailable && (
          <p className="purchase-order-details__notice">
            이 발주는 매입처가 비어 있어 서버가 상세 정보를 주지 않습니다. 물품
            내역도 조회에 매입처가 필요해 표시하지 못합니다.
          </p>
        )}
        <OrderInfoForm
          values={values}
          readOnlyValues={readOnlyValues}
          purchasers={purchasers}
          purchasersLoading={purchasersLoading}
          disabled={(!selectedRow && !isNew) || detailUnavailable}
          // 새 발주도 첨부할 수 있다 — 등록 뒤 수정으로 함께 보낸다 (검수3 #72)
          canAttach={Boolean(selectedRow) || isNew}
          onChange={onChange}
        />
      </div>
    </div>
  );

  // 발주 물품 내역은 마스터 행을 골라야 조회된다 — 들어오면 첫 발주가 골라져
  // 있다 (검수3 #69). 신규 등록도 발주번호가 나온 뒤에야 물품을 붙일 수 있어
  // 저장 전에는 보여 주지 않는다
  const items =
    selectedRow && !detailUnavailable ? (
      <PurchaseOrderDetailsTable
        ref={detailTableRef}
        purOrdNo={selectedRow.orderNumber}
        purCoCd={selectedRow.purchaserCode}
        defaultItemDeliveryDate={values.dueDate}
        onDirtyChange={onDetailDirtyChange}
        onSelectionChange={onDetailSelectionChange}
      />
    ) : (
      <div className="panel panel--list purchase-order-details__empty">
        <PanelHeader title="발주 물품 내역" count={0} />
        <SelectPrompt />
      </div>
    );

  return (
    <div className="purchase-order-details">
      <ResizableLayout
        axis="y"
        initialFirstSize={INFO_INITIAL_HEIGHT}
        minFirstSize={MIN_INFO_HEIGHT}
        minSecondSize={MIN_ITEMS_HEIGHT}
        first={info}
        second={items}
      />
    </div>
  );
});
