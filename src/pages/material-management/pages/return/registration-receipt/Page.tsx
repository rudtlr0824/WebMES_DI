import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup, ResizableLayout, Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useAuthStore } from "@/entities/auth";
import { useSysCodeByClass } from "@/entities/sys-code";
import {
  useCancelSalesReturns,
  useSalesReturnIgsList,
  useSalesReturnRegList,
  useSaveSalesReturns,
} from "@/entities/sales-return";
import { useCoCallListQuery } from "./api/co-call";
import {
  changesOf,
  fromReturnItem,
  isEditable,
  matchesSearch,
  newLine,
  toInsertRequests,
  toLineRow,
  toShipmentRow,
  toUpdateRequest,
  validateLines,
  type ReturnLine,
} from "./model/lines";
import { DeliveryList } from "./ui/delivery-list/Table";
import { ReturnItemDetails } from "./ui/returned-item-details/Table";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** 입고창고 — 자재 화면들과 같은 창고 분류 (100 본사창고 …) */
const WAREHOUSE_CLSS_TP_CD = "L-100";

/**
 * [1606] 반품 등록관리 (예전 메뉴명 `반품(등록)입고`) — 시안 7347:44756 (유진선 2026-10-22),
 * `/inaud/sal/return/*` (노션 [영업관리 신규메뉴 개발 확인건] 4. 반품등록관리).
 *
 * 위 `출고 목록` 에서 판매출고 한 줄을 고르면 아래에 그 출고의 반품이 나온다.
 * `행추가` 로 새 반품을 만들고(수량 · 단가 · 부가세 · 사유 · 창고 · 비고), `저장` 하면 신청된다
 * (승인대기 R). 승인대기는 고쳐 저장하거나 `행삭제` 로 신청취소(C) 한다 — 승인 · 승인해제는
 * [1607] 반품 승인관리에서. 반품 신청은 재고를 바꾸지 않는다.
 * 출고일자 · 거래처는 `검색` 을 눌러야 걸리고, `검색` 칸 글자는 출고 목록을 바로 거른다.
 */
export const RegistrationReceipt = () => {
  const [searchText, setSearchText] = useState("");
  const [customer, setCustomer] = useTabState("customer", "");
  const [appliedCustomer, setAppliedCustomer] = useTabState("appliedCustomer", "");
  const filterValues = useFilter((s) => s.values);
  const userId = useAuthStore((s) => s.user?.usrId) ?? "";

  // ---------- 위: 출고 목록 ----------
  const igsQuery = useSalesReturnIgsList({
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    ...(appliedCustomer ? { coNo: appliedCustomer } : {}),
  });
  const shipments = useMemo(
    () => (igsQuery.data ?? []).map(toShipmentRow),
    [igsQuery.data],
  );
  const visibleShipments = useMemo(() => {
    const term = searchText.trim().toLowerCase();
    return term ? shipments.filter((row) => matchesSearch(row, term)) : shipments;
  }, [shipments, searchText]);

  // 고른 행은 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 행으로 돌아갔다 (하산 2026-11-10)
  const [shipmentId, setShipmentId] = useTabState<string | null>("shipmentId", null);
  // 검색으로 고른 출고가 목록에서 빠지면 고른 것이 없는 것으로 본다 (검색을 지우면 돌아온다,
  // 고친 반품도 그대로 남는다) — 다른 출고로 옮겨 가지 않는다
  const shipment = visibleShipments.find((row) => row.id === shipmentId) ?? null;

  // ---------- 아래: 고른 출고의 반품 ----------
  const regQuery = useSalesReturnRegList(
    shipment ? { orgInsrlNo: shipment.insrlNo, orgInsrlSeq: shipment.insrlSeq } : null,
  );
  const savedLines = useMemo(
    () => (regQuery.data ?? []).map(fromReturnItem),
    [regQuery.data],
  );
  // 화면에서 고친 반품 — 고른 출고에만 붙는다
  const [edit, setEdit] = useState<{ shipmentId: string; lines: ReturnLine[] } | null>(
    null,
  );
  const lines = edit && edit.shipmentId === shipmentId ? edit.lines : savedLines;
  const changes = changesOf(lines, savedLines);
  const isDirty =
    edit?.shipmentId === shipmentId && (changes.added.length + changes.edited.length > 0);
  useUnsavedChangesRegistration(isDirty);

  const [lineKey, setLineKey] = useState<string | null>(null);
  const selectedLine = lines.find((line) => line.key === lineKey) ?? null;
  const newCounter = useRef(0);
  const [isCancelOpen, setIsCancelOpen] = useState(false);

  const saveMutation = useSaveSalesReturns();
  const cancelMutation = useCancelSalesReturns();

  const customersQuery = useCoCallListQuery();
  const customerOptions = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(customersQuery.data ?? [])
        .filter((c) => c.coNo)
        .map((c) => ({ label: c.coNm || String(c.coNo), value: String(c.coNo) })),
    ],
    [customersQuery.data],
  );
  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const warehouseOptions = useMemo(
    () =>
      (warehouseQuery.data ?? []).map((code) => ({
        label: code.clssDesc.trim(),
        value: code.clssCd,
      })),
    [warehouseQuery.data],
  );

  const loadError = igsQuery.error ?? regQuery.error;
  useEffect(() => {
    if (loadError) {
      toast.error(extractApiErrorMessage(loadError, "반품 정보를 불러오지 못했습니다."));
    }
  }, [loadError]);

  const setLines = (next: ReturnLine[]) => {
    if (shipmentId) setEdit({ shipmentId, lines: next });
  };

  const addLine = () => {
    if (!shipment) return;
    newCounter.current += 1;
    const line = newLine(shipment, dayjs().format("YYYY-MM-DD"), newCounter.current);
    setLines([...lines, line]);
    setLineKey(line.key);
  };

  // 행삭제 — 새 반품은 바로 뺀다, 승인대기는 확인 후 신청취소
  const removeLine = () => {
    if (!selectedLine) return;
    if (selectedLine.isNew) {
      setLines(lines.filter((line) => line.key !== selectedLine.key));
      setLineKey(null);
      return;
    }
    if (selectedLine.rtnSt === "R") setIsCancelOpen(true);
  };

  const confirmCancel = () => {
    if (!selectedLine?.rtnNo || selectedLine.rtnSeq === null) return;
    const target = { rtnNo: selectedLine.rtnNo, rtnSeq: selectedLine.rtnSeq };
    cancelMutation.mutate([target], {
      onSuccess: () => {
        // 같은 줄을 고친 내용이 남아 있으면 버린다 (취소된 줄은 더 못 고친다)
        if (edit) {
          setEdit({
            ...edit,
            lines: edit.lines.filter((line) => line.key !== selectedLine.key),
          });
        }
        toast.success("반품 신청을 취소했습니다.");
      },
      onError: (error) =>
        toast.error(extractApiErrorMessage(error, "반품 신청을 취소하지 못했습니다.")),
      onSettled: () => setIsCancelOpen(false),
    });
  };

  const save = () => {
    if (!shipment || saveMutation.isPending) return;
    const message = validateLines(lines, savedLines, shipment);
    if (message) {
      toast.error(message);
      return;
    }
    const { added, edited } = changesOf(lines, savedLines);
    if (!added.length && !edited.length) return;
    saveMutation.mutate(
      {
        inserts: toInsertRequests(added, shipment, userId),
        updates: edited.map((line) => ({
          rtnNo: line.rtnNo,
          rtnSeq: line.rtnSeq ?? 0,
          body: toUpdateRequest(line),
        })),
      },
      {
        onSuccess: () => {
          setEdit(null);
          setLineKey(null);
          toast.success("저장되었습니다.");
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "저장하지 못했습니다.")),
      },
    );
  };

  // 리본 — 시안 7347:44756: 행추가 · 행삭제 · 저장 · 인쇄 (`반품등록 내역` 버튼은 뺐다)
  useRegisterRibbon([
    {
      key: "rowAdd",
      onClick: addLine,
      disabled: !shipment || shipment.rtnAvailQty <= 0,
    },
    {
      key: "rowDelete",
      onClick: removeLine,
      disabled:
        !selectedLine || !isEditable(selectedLine) || cancelMutation.isPending,
    },
    { key: "save", onClick: save, disabled: !isDirty || saveMutation.isPending },
    // B 화면 공통 — 리본 끝의 인쇄 (화면 전체, 2026-10-19 user)
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      {/* 시안 7347:44756 — 윗줄 `출고일자` [123 ~ 123] · `거래처` [160], 아랫줄 `검색` [270] */}
      <FilterGroup
        className="registration-receipt-filter"
        mainLabel="출고일자"
        onSearchChange={setSearchText}
        onSearchClick={() => setAppliedCustomer(customer)}
      >
        <div className="bom-registration__filter">
          <div className="bom-select__wrapper">
            <span className="bom-select__label">거래처</span>
            <Select
              className="bom-filter__select registration-receipt__customer"
              data={customerOptions}
              value={customer}
              onChange={setCustomer}
            />
          </div>
        </div>
      </FilterGroup>
      <main className="registration-receipt container">
        {/* VER.3 D-2: 위/아래 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          axis="y"
          first={
            <DeliveryList
              rows={visibleShipments}
              isFetching={igsQuery.isFetching}
              selectedId={shipment?.id ?? null}
              onSelect={(id) => {
                setShipmentId(id);
                setLineKey(null);
              }}
            />
          }
          second={
            <ReturnItemDetails
              rows={lines.map(toLineRow)}
              isFetching={regQuery.isFetching}
              hasShipment={Boolean(shipment)}
              selectedKey={lineKey}
              onSelect={setLineKey}
              onLineChange={(key, patch) =>
                setLines(lines.map((line) => (line.key === key ? { ...line, ...patch } : line)))
              }
              warehouseOptions={warehouseOptions}
            />
          }
          initialRatio={0.5}
          minFirstSize={200}
          minSecondSize={200}
        />
      </main>
      <ConfirmPopup
        isOpen={isCancelOpen}
        text={`반품 ${selectedLine?.rtnNo ?? ""} 신청을 취소하시겠습니까?`}
        okText="신청취소"
        cancelText="닫기"
        btnCount="double"
        onCancel={() => setIsCancelOpen(false)}
        onConfirm={confirmCancel}
      />
    </div>
  );
};
