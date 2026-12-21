import { toast } from "sonner";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ResizableLayout } from "@/shared";
import { useRef, useState } from "react";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import {
  CustomersList,
  type CustomersListHandle,
} from "./ui/customers-list/Table";
import {
  DeliveryItemManagement,
  type ItemManagementHandle,
} from "./ui/item-management/Table";
import type { CustomerListRow } from "./model/types";
import { useTabStateWhen } from "@/shared/hooks/useTabState";

export const OtherItemsShipped = () => {
  // 고른 거래처는 탭에 기억한다 — 저장 전 새 행은 돌아오면 목록에 없으므로 남기지 않는다
  const [selectedRow, setSelectedRow] = useTabStateWhen<CustomerListRow | null>(
    "selectedRow",
    null,
    (row) => !row?.isNew,
  );
  const [searchText, setSearchText] = useState("");
  const [detailDirty, setDetailDirty] = useState(false);
  const [masterDirty, setMasterDirty] = useState(false);
  const [detailHasSelection, setDetailHasSelection] = useState(false);
  const detailRef = useRef<ItemManagementHandle>(null);
  const masterRef = useRef<CustomersListHandle>(null);

  useUnsavedChangesRegistration(masterDirty || detailDirty);

  // 저장 전 새 행은 수불번호가 없다 — 로컬 키(`new::…`)로 상세를 조회하면 서버가 500 을
  // 돌려준다 (품목 기타입고와 같은 처리). 새 행의 칸을 누르면 그 행이 골라지므로
  // 상세 조회와 품목 행추가는 저장된 건으로만 한다
  const savedInsrlNo =
    selectedRow && !selectedRow.isNew ? selectedRow.id : null;

  // 저장 확인 문구는 화면당 하나 — 마스터/디테일을 모두 저장한 뒤 한 번만 띄운다
  const handleSave = async () => {
    await masterRef.current?.save();
    if (selectedRow) await detailRef.current?.save();
    toast.success("저장되었습니다");
  };

  // VER.3: 패널 버튼을 공통 리본으로 이전 — 거래처 목록(Master)=추가/삭제,
  // 품목 관리(Detail)=행추가/행삭제, 저장은 화면당 1개 (UI GUIDE 03. Ribbon).
  // 마스터 추가/삭제도 디테일과 같이 행추가 방식 (유진선 2026-08-18).
  useRegisterRibbon([
    { key: "add", onClick: () => masterRef.current?.addRow() },
    {
      key: "delete",
      onClick: () => masterRef.current?.deleteRow(),
      disabled: !selectedRow,
    },
    {
      key: "rowAdd",
      onClick: () => detailRef.current?.addRow(),
      disabled: !savedInsrlNo,
    },
    {
      key: "rowDelete",
      onClick: () => detailRef.current?.deleteRow(),
      disabled: !detailHasSelection,
    },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !masterDirty && !detailDirty,
    },
    // 인쇄는 뺀다 — 검수3 #92 "인쇄 삭제" (품목 기타입고에도 없다)
  ]);

  return (
    <div className="layout">
      {/* VER.3 템플릿 라벨은 띄어쓰기 없이 — [1603] `지시일자` · [1604] `수주일자` 와 같게 */}
      <FilterGroup
        mainLabel="출고일자"
        onSearchChange={(value) => setSearchText(value)}
      />
      <main className="page-wrapper container">
        {/* VER.3 D-2: 목록/상세 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <CustomersList
              ref={masterRef}
              onDirtyChange={setMasterDirty}
              onRowSelect={setSelectedRow}
              selectedRowKey={selectedRow?.id ?? null}
              searchText={searchText}
            />
          }
          second={
            <DeliveryItemManagement
              ref={detailRef}
              insrlNo={savedInsrlNo}
              deliveryDate={selectedRow?.deliveryDate}
              onDirtyChange={setDetailDirty}
              onSelectionChange={setDetailHasSelection}
            />
          }
          initialRatio={0.35}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>
    </div>
  );
};
