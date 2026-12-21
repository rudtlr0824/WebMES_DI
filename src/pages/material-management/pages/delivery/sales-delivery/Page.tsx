import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { ResizableLayout, Select, toCodeOptions } from "@/shared";
import { withLeadingOption } from "@/shared/utils";
import { useRegisterRibbon } from "@/features/ribbon";
import { OrdersList } from "./ui/orders-list/Table";
import {
  ShipmentSubject,
  type ShipmentSubjectHandle,
} from "./ui/shipment-subject/ShipmentSubject";
import { ShipmentSubjectPopup } from "./ui/shipment-subject-popup/Popup";
import { DeliveryPopup } from "./ui/delivery-popup/DeliveryPopup";
import { useCoCallListQuery, useInsertIgsMutation } from "./api";
import type { OrdersListRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

export const SalesDelivery = () => {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);

  const filterValues = useFilter((s) => s.values);
  const fmDt = String(filterValues.start ?? "");
  const toDt = String(filterValues.end ?? "");

  // 문서 2026.08.21: 조회단의 `구분` 은 `거래처` 로 바뀐다.
  // 고른 거래처는 `검색` 을 눌러야 조회에 쓴다 — 고를 때마다 요청하지 않는다
  // (2026-11-05: 조회 조건은 모두 검색 버튼으로)
  const [coNoDraft, setCoNoDraft] = useTabState("coNoDraft", "");
  const [coNo, setCoNo] = useTabState("coNo", "");
  const customersQuery = useCoCallListQuery();
  // 맨 앞에 `전체` — 거래처를 한 번 고르면 전체로 돌아갈 길이 없었다 (검수3 #89)
  const customerOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(customersQuery.data, { code: "coNo", name: "coNm" }),
        { label: "전체", value: "" },
      ),
    [customersQuery.data],
  );

  const [searchText, setSearchText] = useState("");
  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [selectedRow, setSelectedRow] = useTabState<OrdersListRow | null>("selectedRow", null);
  const [dirty, setDirty] = useState(false);
  const detailRef = useRef<ShipmentSubjectHandle>(null);
  const insertMutation = useInsertIgsMutation();

  /** 판매출고 팝업의 `출고일자` 로 등록한다 */
  const handleDelivery = async (deliveryDate: string) => {
    const rows = detailRef.current?.getRowsToShip() ?? [];
    const selectedCount = detailRef.current?.getSelectedCount() ?? 0;
    // 체크를 안 한 것과, 체크는 했는데 수량이 빈 것을 나눠 알려 준다
    if (selectedCount === 0) {
      toast.warning("출고할 품목을 선택해 주세요");
      return;
    }
    if (rows.length === 0) {
      toast.warning("선택한 품목의 출고수량을 입력해 주세요");
      return;
    }
    if (!deliveryDate) {
      toast.warning("출고일자를 선택해 주세요");
      return;
    }

    await Promise.all(
      rows.map((r) =>
        insertMutation.mutateAsync({
          slRlseDt: deliveryDate,
          slRlseNo: r.slRlseNo,
          slRlseSeq: r.slRlseSeq,
          itmQty: Number(r.deliveryQuantity),
          slItmPrcVal: r.unitPrice,
          itmAmt: Number(r.deliveryQuantity) * r.unitPrice,
          slItmRmk: r.note || undefined,
        }),
      ),
    );

    detailRef.current?.reset();
    setDeliveryOpen(false);
    toast.success("판매출고되었습니다");
  };

  // VER.3 [1604] — [1600] 가입고와 같은 구성 (디자이너 2026-07-28).
  // 화면 고유 버튼 2종이 왼쪽 그룹, 인쇄가 오른쪽 그룹.
  useRegisterRibbon([
    {
      key: "custom",
      id: "delivery-history",
      label: "판매출고\n내역",
      onClick: () => setHistoryOpen(true),
    },
    {
      key: "custom",
      id: "sales-delivery",
      label: "판매\n출고",
      onClick: () => setDeliveryOpen(true),
      disabled: !selectedRow,
    },
    { key: "print", onClick: () => window.print() },
  ]);

  const FilterFields = (
    <div className="bom-registration__filter">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">거래처</span>
        <Select
          className="bom-filter__select sales-delivery__customer"
          data={customerOptions}
          value={coNoDraft}
          onChange={(next) => setCoNoDraft(String(next ?? ""))}
          loading={customersQuery.isFetching}
          placeholder="전체"
        />
      </div>
    </div>
  );

  return (
    <div className="layout sales-delivery-page">
      {/* 문서 2026.08.21: `기준 일자` > `수주 일자`.
          VER.3 템플릿 라벨은 띄어쓰기 없이 — [1301] 수주등록과 같은 `수주일자` */}
      <FilterGroup
        className="sales-delivery-filter"
        mainLabel="수주일자"
        onSearchChange={(value) => setSearchText(value)}
        onSearchClick={() => setCoNo(coNoDraft)}
        children={FilterFields}
      />
      <main className="page-wrapper container">
        {/* VER.3 D-2: 목록/상세 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <OrdersList
              fmDt={fmDt}
              toDt={toDt}
              coNo={coNo}
              searchText={searchText}
              selectedRowKey={selectedRow?.id ?? null}
              onRowSelect={setSelectedRow}
            />
          }
          second={
            <ShipmentSubject
              ref={detailRef}
              slRlseNo={selectedRow?.id ?? null}
              onDirtyChange={setDirty}
            />
          }
          // VER.3 템플릿 목록:상세 = 644 : 1048 (0.3809) — 다른 B 화면과 같은 비율
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>

      <ShipmentSubjectPopup
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
      />
      <DeliveryPopup
        open={deliveryOpen}
        onClose={() => setDeliveryOpen(false)}
        onConfirm={handleDelivery}
        saving={insertMutation.isPending}
        hasChanges={dirty}
      />
    </div>
  );
};
