import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FilterGroup } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup, ResizableLayout, Select } from "@/shared";
import { toCodeOptions, withLeadingOption } from "@/shared/utils";
import { OrderingMasterList } from "./ui/table/Table";
import { PurchaseOrderDetails } from "./ui/details/Details";
import type { PurchaseOrderDetailsTableHandle } from "./ui/details-table/Table";
import {
  useCoCallListQuery,
  usePurOrdMstDeleteMutation,
  usePurOrdMstInsertMutation,
  usePurOrdMstSubQuery,
  usePurOrdMstUpdateMutation,
} from "./api";
import {
  emptyOrderInfoReadOnly,
  emptyOrderInfoValues,
  newOrderInfoValues,
  mapSubItemToReadOnly,
  mapSubItemToValues,
  mapValuesToWriteBody,
  hasUpdateOnlyValues,
} from "./model/map";
import type { MasterListItem, OrderInfoValues } from "./model/types";
import { extractApiErrorMessage, focusFormField } from "@/shared/lib";
import { isAxiosError } from "axios";
import { useTabState } from "@/shared/hooks/useTabState";

/** 다른 화면과 동일하게 본사 기준 (PPT 예시도 001) */
const AREA_CD = "001";

/** 쓰기 응답의 성공 코드 — 테스트 서버가 돌려주는 값은 `OK` */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

export const PurchaseOrderRegistration = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [selectedRow, setSelectedRow] = useTabState<MasterListItem | null>("selectedRow", null);
  // 조회단 `검색` — `검색` · Enter 에서 발주 목록에 반영, 지우면 바로 전체 (검수3 #66)
  const [searchText, setSearchText] = useState("");
  // 조회단 `매입처` — `검색` 을 눌러야 목록 조회 조건이 된다 (검수3 #74)
  const [supplierDraft, setSupplierDraft] = useTabState("supplierDraft", "");
  const [supplier, setSupplier] = useTabState("supplier", "");
  /** 신규 등록 중 — 마스터 선택 없이 빈 폼을 연다 */
  const [isNew, setIsNew] = useState(false);
  const [values, setValues] = useState<OrderInfoValues>(emptyOrderInfoValues);
  const [readOnlyValues, setReadOnlyValues] = useState(emptyOrderInfoReadOnly);
  const [confirmDelete, setConfirmDelete] = useState(false);
  /** 물품 내역(디테일) — 행추가/행삭제와 저장 시 반영은 리스트가 안다 */
  const detailTableRef = useRef<PurchaseOrderDetailsTableHandle>(null);
  const [detailHasSelection, setDetailHasSelection] = useState(false);

  const purchasersQuery = useCoCallListQuery();
  const supplierOptions = useMemo(
    () =>
      withLeadingOption(
        toCodeOptions(purchasersQuery.data ?? [], { code: "coNo", name: "coNm" }),
        { label: "전체", value: "" },
      ),
    [purchasersQuery.data],
  );
  const subQuery = usePurOrdMstSubQuery(selectedRow?.orderNumber ?? null);
  const insertMutation = usePurOrdMstInsertMutation();
  const updateMutation = usePurOrdMstUpdateMutation();
  const deleteMutation = usePurOrdMstDeleteMutation();

  // 고른 발주의 상세를 폼에 채운다. 상세가 없으면(매입처 없는 발주) 앞 행의
  // 값이 그대로 남지 않도록 비운다 — 남으면 다른 발주의 정보처럼 보인다
  useEffect(() => {
    if (subQuery.isFetching) return;
    if (subQuery.data) {
      setValues(mapSubItemToValues(subQuery.data));
      setReadOnlyValues(mapSubItemToReadOnly(subQuery.data));
    } else if (selectedRow) {
      setValues(emptyOrderInfoValues());
      setReadOnlyValues(emptyOrderInfoReadOnly());
    }
  }, [subQuery.data, subQuery.isFetching, selectedRow]);

  /**
   * 매입처(pur_co_cd)가 비어 있는 발주는 `GET /pur/ord/mst/sub/{발주번호}` 가
   * `{"item": null}` 을 준다 (테스트 서버 확인 2026-08-20). 물품 내역도 조회에
   * 매입처가 필수라 요청 자체를 보내지 못한다 — 빈 폼만 두면 화면이 고장 난 것처럼
   * 보이므로 이유를 밝힌다. 서버 쪽 확인 요청해 둔 상태.
   */
  const detailUnavailable =
    !isNew &&
    Boolean(selectedRow) &&
    !subQuery.isFetching &&
    subQuery.data == null;

  const handleRowSelect = (row: MasterListItem) => {
    setIsNew(false);
    setSelectedRow(row);
  };

  /** 조회 조건을 바꿨더니 목록이 비었다 — 앞 발주의 상세가 남지 않게 비운다 */
  const handleSelectionLost = () => {
    setSelectedRow(null);
    setValues(emptyOrderInfoValues());
    setReadOnlyValues(emptyOrderInfoReadOnly());
  };

  /** 상세 정보 폼의 그 칸에 커서를 둔다 */
  const focusOrderField = (field: string) =>
    focusFormField(
      () =>
        document.querySelector<HTMLElement>(".purchase-order-details__info"),
      { selector: `[data-field="${field}"]` },
    );

  const handleAdd = () => {
    setSelectedRow(null);
    setIsNew(true);
    setValues(newOrderInfoValues());
    setReadOnlyValues(emptyOrderInfoReadOnly());
    // 발주번호는 서버가 매긴다 — 처음 고를 칸은 매입처 (10-07 Q4)
    focusOrderField("purchaserCode");
  };

  const isSaving = insertMutation.isPending || updateMutation.isPending;

  /** 물품 내역의 새 행/수정분을 저장한다. 실패하면 메시지를 띄우고 false */
  const flushDetails = async (orderNo?: string): Promise<boolean> => {
    try {
      await detailTableRef.current?.flushPendingChanges(orderNo);
      return true;
    } catch (error) {
      // 행 저장이 HTTP 200 + rtn_msg 로 실패하면 그 문구를 담은 Error 가,
      // HTTP 오류면 axios 오류가 온다 — axios 의 message("Request failed
      // with status code 500")는 사용자용이 아니라 서버 detail 로 바꾼다.
      toast.error(
        isAxiosError(error)
          ? extractApiErrorMessage(error, "물품 내역 저장에 실패했습니다.")
          : error instanceof Error && error.message
            ? error.message
            : "물품 내역 저장에 실패했습니다.",
      );
      return false;
    }
  };

  const handleSave = () => {
    if (!values.purchaserCode) {
      toast.error("매입처를 선택해 주세요.");
      focusOrderField("purchaserCode");
      return;
    }
    if (!values.orderDate) {
      toast.error("발주일자를 입력해 주세요.");
      focusOrderField("orderDate");
      return;
    }

    const body = mapValuesToWriteBody(values, AREA_CD);
    const onDone = (result: { rtn_cd: string; rtn_msg: string }) => {
      if (!isSuccessCode(result.rtn_cd)) {
        toast.error(result.rtn_msg || "저장에 실패했습니다.");
        return false;
      }
      return true;
    };

    if (isNew) {
      const needsUpdate = hasUpdateOnlyValues(values);
      insertMutation.mutate(body, {
        onSuccess: async (result) => {
          if (!onDone(result)) return;
          // 등록 API 는 첨부파일 · 발주명 · 계약명 · 지급조건을 받지 않는다 — 값이 있으면
          // 방금 받은 발주번호로 한 번 더 수정한다 (검수3 #72: 새 발주에 파일 첨부)
          // 수정이 실패해도 발주는 이미 만들어졌다 — 알리고 그 발주를 이어서 보여 준다
          // (새 등록 상태로 두면 다시 저장할 때 발주가 하나 더 생긴다)
          let updateFailed = false;
          if (result.pur_ord_no && needsUpdate) {
            try {
              const updated = await updateMutation.mutateAsync({
                purOrdNo: result.pur_ord_no,
                body,
              });
              updateFailed = !onDone(updated);
            } catch (error) {
              updateFailed = true;
              toast.error(
                extractApiErrorMessage(error, "첨부파일 · 상세정보 저장에 실패했습니다."),
              );
            }
          }
          if (!updateFailed) toast.success(result.rtn_msg || "저장되었습니다.");
          setIsNew(false);
          // 서버가 발번한 발주번호로 방금 만든 건을 이어서 보여 준다
          if (result.pur_ord_no) {
            setSelectedRow({
              id: result.pur_ord_no,
              orderNumber: result.pur_ord_no,
              purchaser: "",
              purchaserCode: values.purchaserCode,
            });
          }
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "저장에 실패했습니다.")),
      });
      return;
    }

    if (!selectedRow) {
      toast.error("먼저 발주를 선택해 주세요.");
      return;
    }
    updateMutation.mutate(
      { purOrdNo: selectedRow.orderNumber, body },
      {
        onSuccess: async (result) => {
          if (!onDone(result)) return;
          // 마스터가 저장된 뒤에 물품 내역의 새 행/수정분을 흘려보낸다
          const detailsSaved = await flushDetails(selectedRow.orderNumber);
          if (!detailsSaved) return;
          toast.success(result.rtn_msg || "저장되었습니다.");
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "저장에 실패했습니다.")),
      },
    );
  };

  const handleDelete = () => {
    if (!selectedRow) return;
    deleteMutation.mutate(selectedRow.orderNumber, {
      onSuccess: (result) => {
        setConfirmDelete(false);
        if (!isSuccessCode(result.rtn_cd)) {
          toast.error(result.rtn_msg || "삭제에 실패했습니다.");
          return;
        }
        toast.success(result.rtn_msg || "삭제되었습니다.");
        setSelectedRow(null);
        setIsNew(false);
        setValues(emptyOrderInfoValues());
        setReadOnlyValues(emptyOrderInfoReadOnly());
      },
      onError: (error) => {
        setConfirmDelete(false);
        toast.error(extractApiErrorMessage(error, "삭제에 실패했습니다."));
      },
    });
  };

  // VER.3: 패널 버튼을 공통 리본으로 이전 — 발주 마스터 목록(Master)=추가,
  // 상세 정보=저장/삭제/발주서 인쇄, 발주 물품 내역(Detail)=행추가/행삭제
  // (UI GUIDE 03. Ribbon).
  useRegisterRibbon([
    { key: "add", onClick: handleAdd },
    {
      key: "delete",
      disabled: !selectedRow || deleteMutation.isPending,
      onClick: () => setConfirmDelete(true),
    },
    {
      key: "rowAdd",
      // 물품 내역은 발주번호가 있어야 붙일 수 있다 — 신규는 저장 후부터
      disabled: !selectedRow,
      onClick: () => detailTableRef.current?.addRow(),
    },
    {
      key: "rowDelete",
      disabled: !detailHasSelection,
      onClick: () => detailTableRef.current?.deleteRow(),
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      disabled: (!selectedRow && !isNew) || isSaving,
      onClick: handleSave,
    },
  ]);

  return (
    <div className="layout">
      {/* 2026-08-27 구매관리 PPT 1쪽 — 조회 조건 명칭은 `작성일자` 가 아니라 `수주일자` */}
      {/* 윗줄 발주일자 · 검색, 아랫줄 매입처 — [1505] 거래처별 매입현황과 같은 배치 */}
      <FilterGroup
        className="filter--search-beside-dates"
        // 시안 [1500] 조회 영역: "발주 일자" (예전엔 수주등록에서 옮긴 "수주일자") — 붙여 쓴다
        mainLabel="발주일자"
        startDate={true}
        endDate={true}
        select={false}
        onSearchChange={setSearchText}
        onSearchClick={() => setSupplier(supplierDraft)}
      >
        <div className="filter__second-row">
          <span className="filter__label">매입처</span>
          <Select
            className="filter__second-row-select"
            data={supplierOptions}
            value={supplierDraft}
            onChange={(value) => setSupplierDraft(String(value ?? ""))}
            placeholder="전체"
            loading={purchasersQuery.isFetching}
          />
        </div>
      </FilterGroup>
      <main className="container page-wrapper">
        {/* VER.3 D-2: 발주 마스터 목록 / 상세 정보 패널을 스플리터로 함께 리사이즈 */}
        <ResizableLayout
          first={
            <OrderingMasterList
              searchText={searchText}
              purCoCd={supplier}
              isAdding={isNew}
              onRowSelect={handleRowSelect}
              onSelectionLost={handleSelectionLost}
              selectedRowKey={selectedRow?.id ?? null}
            />
          }
          second={
            <PurchaseOrderDetails
              selectedRow={selectedRow}
              isNew={isNew}
              detailUnavailable={detailUnavailable}
              values={values}
              readOnlyValues={readOnlyValues}
              purchasers={purchasersQuery.data ?? []}
              purchasersLoading={purchasersQuery.isFetching}
              onChange={(patch) => setValues((prev) => ({ ...prev, ...patch }))}
              onDetailSelectionChange={setDetailHasSelection}
              ref={detailTableRef}
            />
          }
          // 목록 644 (1920 기준) — [1103]·[1301] 과 같은 비율, 작은 화면에서는 비례 축소
          initialRatio={0.3809}
          minFirstSize={320}
          minSecondSize={480}
        />
      </main>
      {confirmDelete && (
        <ConfirmPopup
          isOpen
          btnCount="double"
          text={`발주번호 ${selectedRow?.orderNumber ?? ""} 를 삭제하시겠습니까?`}
          okText="삭제"
          cancelText="취소"
          confirmDisabled={deleteMutation.isPending}
          cancelDisabled={deleteMutation.isPending}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
};
