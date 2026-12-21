import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import dayjs from "dayjs";
import { DateBox } from "devextreme-react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { CodeSelectBox, PanelHeader, ResizableLayout } from "@/shared";
import { toCodeOptions } from "@/shared/utils/code-options";
import { extractApiErrorMessage, focusFormField } from "@/shared/lib";
import { useTabState } from "@/shared/hooks/useTabState";
import { filterRowsBySearch } from "@/shared/utils";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { useSlMstListQuery } from "../required-quantity-development/api";
import {
  useCoCallListQuery,
  usePurOrdMstInsertMutation,
  usePurOrdMstSubQuery,
  usePurOrdMstUpdateMutation,
} from "../purchase-order-registration/api";
import {
  emptyOrderInfoReadOnly,
  mapSubItemToReadOnly,
} from "../purchase-order-registration/model/map";
import {
  PurchaseOrderDetailsTable,
  type PurchaseOrderDetailsTableHandle,
} from "../purchase-order-registration/ui/details-table/Table";
import "../purchase-order-registration/ui/details/styles.scss";
import {
  mrpOrdKeys,
  usePurMrpOrdMstListQuery,
  usePurOrdCoMtrlListQuery,
  usePurOrdMtrlListQuery,
} from "./api";
import {
  emptyMrpOrderValues,
  hasUpdateOnlyValues,
  mapCoMtrlItemToRow,
  mapListItemToMrpValues,
  mapMrpMstItemToRow,
  mapMrpValuesToListItem,
  mapMrpValuesToWriteBody,
  mapMtrlItemToRow,
  mapSubItemToMrpValues,
  newMrpOrderValues,
  toOrderLine,
} from "./model/map";
import type { MrpMasterRow, MrpOrderValues } from "./model/types";
import { MrpMasterList } from "./ui/master-list/MrpMasterList";
import { MrpOrderInfoForm } from "./ui/order-info-form/MrpOrderInfoForm";
import { SupplierList } from "./ui/supplier-list/SupplierList";
import { RequirementList } from "./ui/requirement-list/RequirementList";
import "./styles.scss";

/** 발주 사업장 — 구매발주등록과 같은 본사(001) */
const AREA_CD = "001";
/** 수주 사업장 — 수주 API 는 100(본사), 소요량 전개와 같다 (백엔드 B4) */
const SL_AREA_CD = "100";

/** 쓰기 응답의 성공 코드 — 테스트 서버가 돌려주는 값은 `OK` */
const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

const toDay = (value?: unknown) => dayjs(value as Date).format("YYYY-MM-DD");

/**
 * 상세정보 처음 높이 — 시안 6507:66957 의 네 줄(36 × 4)이 스크롤 없이 보이는 높이.
 * 잰 값: 머리글 31 + 줄 144 + 패널 선 2 = 177, 스플리터 칸은 그보다 2 크게 잡는다
 * (178 이면 1px 모자라 스크롤이 생겼다)
 */
const INFO_INITIAL_HEIGHT = 179;

/**
 * [1506] MRP발주등록 — 시안 6507:66745, 노션 `[1506] MRP발주서등록`,
 * 하산 2026-11-02 PPT (`mrp발주등록 2026.11.02.pptx`).
 *
 * 마스터가 둘이다 (노션): 발주 마스터 정보 → 상세정보 · 발주 목록,
 * 매입처 목록 → 소요량 목록. 조회하면 두 마스터를 따로 받고, 매입처를 골라
 * 소요량을 체크한 뒤 `추가` 를 누르면 발주 목록에 행으로 붙는다.
 * 발주 목록은 구매발주등록과 같은 발주(`/pur/ord/*`)라 그 화면의 표를 쓰고,
 * 상세정보는 시안 그대로의 네 줄 폼(MrpOrderInfoForm)이다.
 */
export const MrpOrderRegistration = () => {
  const queryClient = useQueryClient();

  // ── 조회 조건 ─────────────────────────────────────────────
  // 윗줄 `발주일자` 는 공용 조회 기간 (발주 마스터 정보). 아랫줄 `수주일자` 는
  // 수주번호 목록만 바꾼다 — 고치는 즉시 다시 받는다 (노션: 수주일자를 바꾸면
  // 수주번호가 같이 조회된다)
  const [slDateRange, setSlDateRange] = useTabState("slDateRange", () => ({
    start: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
    end: dayjs().format("YYYY-MM-DD"),
  }));
  const ordersQuery = useSlMstListQuery({
    fm_dt: slDateRange.start,
    to_dt: slDateRange.end,
    area_cd: SL_AREA_CD,
  });
  const orderOptions = useMemo(
    () =>
      toCodeOptions(ordersQuery.data, {
        code: "sl_rlse_no",
        name: "sl_co_nm",
      }),
    [ordersQuery.data],
  );
  /** 콤보에서 고른 수주번호 — `검색` 을 눌러야 목록에 반영된다 */
  const [orderNo, setOrderNo] = useTabState("orderNo", "");
  /** 마지막 `검색` 때의 수주번호 — 매입처 · 소요량 목록과 새 발주가 쓴다 */
  const [appliedOrderNo, setAppliedOrderNo] = useTabState(
    "appliedOrderNo",
    "",
  );

  // 수주일자를 바꿔 고른 수주번호가 목록에서 빠지면 비운다 (소요량 전개와 같다)
  useEffect(() => {
    if (!orderNo || ordersQuery.isFetching || !ordersQuery.isSuccess) return;
    if (orderOptions.some((o) => o.value === orderNo)) return;
    setOrderNo("");
  }, [
    orderOptions,
    orderNo,
    ordersQuery.isFetching,
    ordersQuery.isSuccess,
    setOrderNo,
  ]);

  // ── 발주 마스터 정보 ──────────────────────────────────────
  const filterValues = useFilter((s) => s.values);
  const mstParams = useMemo(
    () => ({
      fm_dt: String(filterValues.start ?? ""),
      to_dt: String(filterValues.end ?? ""),
      area_cd: AREA_CD,
      ...(appliedOrderNo ? { sl_rlse_no: appliedOrderNo } : {}),
    }),
    [filterValues.start, filterValues.end, appliedOrderNo],
  );
  const mstQuery = usePurMrpOrdMstListQuery(mstParams);
  // 조회단 `검색` — `검색` · Enter 에서 발주 마스터 목록에 반영, 지우면 바로 전체 (검수3 #66)
  const [searchText, setSearchText] = useState("");
  const masterRows = useMemo(
    () =>
      filterRowsBySearch((mstQuery.data ?? []).map(mapMrpMstItemToRow), searchText, [
        "purchaser",
        "orderNumber",
      ]),
    [mstQuery.data, searchText],
  );

  // ── 매입처 목록 · 소요량 목록 ─────────────────────────────
  const [supplierCode, setSupplierCode] = useTabState("supplierCode", "");
  const coQuery = usePurOrdCoMtrlListQuery(appliedOrderNo || null);
  const supplierRows = useMemo(
    () => (coQuery.data ?? []).map(mapCoMtrlItemToRow),
    [coQuery.data],
  );
  const mtrlQuery = usePurOrdMtrlListQuery(
    appliedOrderNo || null,
    supplierCode || null,
  );
  const requirementRows = useMemo(
    () => (mtrlQuery.data ?? []).map(mapMtrlItemToRow),
    [mtrlQuery.data],
  );
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  useEffect(() => {
    setCheckedKeys([]);
  }, [appliedOrderNo, supplierCode]);

  // ── 상세정보 · 발주 목록 (구매발주등록과 같은 발주) ───────
  // 고른 발주도 탭에 기억한다 — 다른 메뉴에 갔다 오면 첫 발주로 돌아갔다 (하산 2026-11-10)
  const [selectedRow, setSelectedRow] = useTabState<MrpMasterRow | null>("selectedRow", null);
  /** 신규 등록 중 — 마스터 선택 없이 빈 폼을 연다 */
  const [isNew, setIsNew] = useState(false);
  const [values, setValues] = useState<MrpOrderValues>(emptyMrpOrderValues);
  const [readOnlyValues, setReadOnlyValues] = useState(emptyOrderInfoReadOnly);
  const detailTableRef = useRef<PurchaseOrderDetailsTableHandle>(null);
  const [detailHasSelection, setDetailHasSelection] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);

  const purchasersQuery = useCoCallListQuery();
  /**
   * 폼의 매입처 콤보 — 거래처 목록(`/cd/co-call`)에 매입처 목록의 매입처를 더한다.
   * 매입단가가 없는 자재는 매입처 목록에 `XXXXXX 기타거래처` 로 오는데 거래처
   * 목록에는 없어, 그 매입처로 새 발주를 열면 칸이 `매입처 선택` 으로 비어 보였다.
   * 고른 발주의 매입처도 같은 이유로 더한다 (예: P251209-0002 의 `test20251022`)
   */
  const purchasers = useMemo(() => {
    const listed = purchasersQuery.data ?? [];
    const known = new Set(listed.map((co) => co.coNo));
    const extra = [
      ...supplierRows.map((row) => ({ coNo: row.code, coNm: row.name })),
      ...(selectedRow
        ? [{ coNo: selectedRow.purchaserCode, coNm: selectedRow.item.co_nm }]
        : []),
    ].filter((co) => {
      if (!co.coNo || known.has(co.coNo)) return false;
      known.add(co.coNo);
      return true;
    });
    return [...listed, ...extra.map((co) => ({ ...co, coNm: co.coNm || co.coNo }))];
  }, [purchasersQuery.data, supplierRows, selectedRow]);
  const subQuery = usePurOrdMstSubQuery(selectedRow?.orderNumber ?? null);
  const insertMutation = usePurOrdMstInsertMutation();
  const updateMutation = usePurOrdMstUpdateMutation();

  /**
   * 고른 발주의 상세를 폼에 채운다. 매입처가 거래처 목록에 없는 발주(`XXXXXX
   * 기타거래처`)는 `mst/sub` 가 `{"item": null}` 이라, 예전에는 폼이 비고 잠기며
   * 발주 목록까지 감춰 저장한 발주를 고칠 수도 지울 수도 없었다 (11-02 e2e).
   * 그때는 목록이 준 같은 발주의 값으로 채운다
   */
  useEffect(() => {
    if (subQuery.isFetching || !selectedRow) return;
    if (subQuery.data) {
      setValues(mapSubItemToMrpValues(subQuery.data));
      setReadOnlyValues(mapSubItemToReadOnly(subQuery.data));
    } else {
      setValues(mapListItemToMrpValues(selectedRow.item));
      setReadOnlyValues({
        fileName: selectedRow.item.pur_doc_file_nm ?? "",
        fileData: "",
      });
    }
  }, [subQuery.data, subQuery.isFetching, selectedRow]);

  const handleSearch = () => {
    // 다른 수주로 조회하면 고른 매입처는 그 수주에 없을 수 있다
    if (orderNo !== appliedOrderNo) setSupplierCode("");
    setAppliedOrderNo(orderNo);
    // 조회는 새로 시작한다 — 리본에 `추가` 가 없어(시안) 새 발주는 고른 발주가
    // 없을 때 소요량 `추가` 로 연다. 고른 발주를 그대로 두면 새 발주를 열 길이 없다
    setSelectedRow(null);
    setIsNew(false);
    setValues(emptyMrpOrderValues());
    setReadOnlyValues(emptyOrderInfoReadOnly());
    // 같은 조건이어도 `검색` 은 다시 받는다
    void queryClient.invalidateQueries({ queryKey: mrpOrdKeys.all });
  };

  /** 폼의 `수주번호` — 고른 발주의 연계 수주, 새 발주는 조회한 수주 */
  const linkedOrderNo = selectedRow
    ? selectedRow.slRlseNo
    : isNew
      ? appliedOrderNo
      : "";

  const focusOrderField = (field: string) =>
    focusFormField(() => infoRef.current, {
      selector: `[data-field="${field}"]`,
    });

  const startNewOrder = (purchaserCode: string) => {
    setSelectedRow(null);
    setIsNew(true);
    setValues(newMrpOrderValues(purchaserCode));
    setReadOnlyValues(emptyOrderInfoReadOnly());
  };

  /** MRP 발주는 수주에서 나온다 — 수주번호로 조회한 뒤에만 만든다 */
  const requireOrderNo = () => {
    if (appliedOrderNo) return true;
    toast.error("수주번호를 선택하고 검색해 주세요.");
    return false;
  };

  const handleRowSelect = (row: MrpMasterRow) => {
    setIsNew(false);
    setSelectedRow(row);
  };
  // 들어오면 첫 발주를 골라 상세정보 · 발주 목록을 바로 보여 준다 (검수3 #69).
  // `검색` 은 선택을 비우고 새로 시작한다 — 그 뒤에는 다시 고르지 않는다
  useAutoSelectFirstRow(
    masterRows,
    Boolean(selectedRow) || isNew,
    handleRowSelect,
  );

  /** 소요량 목록 `추가` — 체크한 자재를 발주 목록에 행으로 붙인다 (노션 [1506]) */
  const handleAddRequirements = () => {
    const picked = requirementRows.filter((row) =>
      checkedKeys.includes(row.id),
    );
    if (picked.length === 0 || !supplierCode) return;

    // 한 발주는 한 매입처 · 한 수주 — 다른 매입처의 자재를 섞지 않는다
    if (selectedRow) {
      if (selectedRow.purchaserCode !== supplierCode) {
        toast.error(
          "고른 발주와 매입처가 다릅니다. 같은 매입처의 발주를 고르거나 다시 검색해 새 발주를 만들어 주세요.",
        );
        return;
      }
      if (selectedRow.slRlseNo !== appliedOrderNo) {
        toast.error(
          `고른 발주는 수주번호 ${selectedRow.slRlseNo || "-"} 의 발주입니다.`,
        );
        return;
      }
    } else if (isNew) {
      if (values.purchaserCode && values.purchaserCode !== supplierCode) {
        toast.error("작성 중인 발주와 매입처가 다릅니다.");
        return;
      }
      if (!values.purchaserCode) {
        setValues((prev) => ({ ...prev, purchaserCode: supplierCode }));
      }
    } else {
      // 발주를 고르지 않았으면 이 매입처로 새 발주를 연다
      startNewOrder(supplierCode);
    }

    const dueDate = dayjs().format("YYYY-MM-DD");
    const added =
      detailTableRef.current?.addRows(
        picked.map((row) => toOrderLine(row, dueDate)),
      ) ?? 0;
    const skipped = picked.length - added;
    if (added === 0) {
      toast.info("고른 품번은 이미 발주 목록에 있습니다.");
      return;
    }
    if (skipped > 0) {
      toast.info(`발주 목록에 이미 있는 품번 ${skipped}건은 빼고 추가했습니다.`);
    }
    setCheckedKeys([]);
  };

  const isSaving = insertMutation.isPending || updateMutation.isPending;

  /** 발주 목록의 새 행/수정분을 저장한다. 실패하면 메시지를 띄우고 false */
  const flushDetails = async (orderNoToSave?: string): Promise<boolean> => {
    try {
      await detailTableRef.current?.flushPendingChanges(orderNoToSave);
      return true;
    } catch (error) {
      toast.error(
        isAxiosError(error)
          ? extractApiErrorMessage(error, "발주 목록 저장에 실패했습니다.")
          : error instanceof Error && error.message
            ? error.message
            : "발주 목록 저장에 실패했습니다.",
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
    // 새 발주는 마스터를 먼저 만든다 — 만든 뒤 행에서 막히면 빈 발주만 남으므로
    // 발주 목록의 필수 칸부터 본다
    try {
      detailTableRef.current?.validatePendingChanges();
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "발주 목록을 확인해 주세요.",
      );
      return;
    }

    const body = mapMrpValuesToWriteBody(values, AREA_CD);
    const isDone = (result: { rtn_cd: string; rtn_msg: string }) => {
      if (isSuccessCode(result.rtn_cd)) return true;
      toast.error(result.rtn_msg || "저장에 실패했습니다.");
      return false;
    };

    if (isNew) {
      if (!requireOrderNo()) return;
      const slRlseNo = appliedOrderNo;
      const purchaserCode = values.purchaserCode;
      const needsUpdate = hasUpdateOnlyValues(values);
      insertMutation.mutate(
        { ...body, sl_rlse_no: slRlseNo },
        {
          onSuccess: async (result) => {
            if (!isDone(result)) return;
            const newNo = result.pur_ord_no;
            if (newNo) {
              // 등록 API 는 발주명 · 계약서 · 대금지급조건 · 대분류 · 중분류를 받지
              // 않는다 — 값이 있으면 방금 받은 발주번호로 한 번 더 수정한다
              if (needsUpdate) {
                try {
                  const updated = await updateMutation.mutateAsync({
                    purOrdNo: newNo,
                    body,
                  });
                  isDone(updated);
                } catch (error) {
                  toast.error(
                    extractApiErrorMessage(error, "상세정보 저장에 실패했습니다."),
                  );
                }
              }
              // 서버가 발번한 발주번호로 행을 저장하고, 방금 만든 발주를 이어서 보여 준다
              const detailsSaved = await flushDetails(newNo);
              setIsNew(false);
              setSelectedRow({
                id: newNo,
                orderNumber: newNo,
                purchaser:
                  supplierRows.find((r) => r.code === purchaserCode)?.name ||
                  purchaserCode,
                purchaserCode,
                slRlseNo,
                item: mapMrpValuesToListItem(values, newNo, slRlseNo),
              });
              if (!detailsSaved) return;
            } else {
              setIsNew(false);
            }
            toast.success(result.rtn_msg || "저장되었습니다.");
          },
          onError: (error) =>
            toast.error(extractApiErrorMessage(error, "저장에 실패했습니다.")),
        },
      );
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
          if (!isDone(result)) return;
          // 마스터가 저장된 뒤에 발주 목록의 새 행/수정분을 흘려보낸다
          const detailsSaved = await flushDetails(selectedRow.orderNumber);
          if (!detailsSaved) return;
          toast.success(result.rtn_msg || "저장되었습니다.");
        },
        onError: (error) =>
          toast.error(extractApiErrorMessage(error, "저장에 실패했습니다.")),
      },
    );
  };

  // 리본 — 시안 6507:66918 의 네 개뿐: 행추가 · 행삭제 · 인쇄 · 저장.
  // 새 발주는 소요량 `추가` 로 연다 (PPT 2쪽의 추가 · 삭제는 넣지 않는다 — 2026-11-02 결정)
  useRegisterRibbon([
    {
      key: "rowAdd",
      // 새 발주도 행을 먼저 붙이고 저장할 때 발주번호와 함께 저장한다
      disabled: !selectedRow && !isNew,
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

  const infoPanel = (
    <div className="panel purchase-order-details__info" ref={infoRef}>
      <PanelHeader title="상세정보" />
      <div className="purchase-order-details__info-body">
        <MrpOrderInfoForm
          values={values}
          readOnlyValues={readOnlyValues}
          linkedOrderNo={linkedOrderNo}
          purchasers={purchasers}
          purchasersLoading={purchasersQuery.isFetching}
          disabled={!selectedRow && !isNew}
          canAttach={Boolean(selectedRow) && !isNew}
          onChange={(patch) => setValues((prev) => ({ ...prev, ...patch }))}
        />
      </div>
    </div>
  );

  // 발주 목록은 늘 둔다 — 발주를 고르기 전에도 소요량 `추가` 로 새 발주의 행을 붙인다.
  // 행은 발주번호로 받는다 (매입처가 거래처 목록에 없는 발주도 행은 온다)
  const orderLines = (
    <PurchaseOrderDetailsTable
      ref={detailTableRef}
      variant="mrp"
      purOrdNo={selectedRow?.orderNumber ?? null}
      purCoCd={selectedRow?.purchaserCode ?? null}
      slOrdNo={linkedOrderNo || null}
      defaultItemDeliveryDate={dayjs().format("YYYY-MM-DD")}
      onSelectionChange={setDetailHasSelection}
    />
  );

  const supplierPanels = (
    <ResizableLayout
      // 시안 6507:67058: 매입처 목록 360 · 소요량 목록 962
      initialRatio={360 / 1326}
      minFirstSize={240}
      minSecondSize={480}
      first={
        <SupplierList
          rows={supplierRows}
          loading={coQuery.isFetching}
          emptyText={
            appliedOrderNo ? undefined : "수주번호를 선택하고 검색해 주세요."
          }
          selectedKey={supplierCode || null}
          onSelect={(row) => setSupplierCode(row.id)}
        />
      }
      second={
        <RequirementList
          rows={requirementRows}
          loading={mtrlQuery.isFetching}
          emptyText={supplierCode ? undefined : "매입처를 선택해 주세요."}
          checkedKeys={checkedKeys}
          onCheckedChange={setCheckedKeys}
          onAdd={handleAddRequirements}
        />
      }
    />
  );

  return (
    <div className="layout">
      {/* 조회 조건 — 시안 6507:66897 + PPT 2쪽: 윗줄 발주일자, 아랫줄 수주일자 ·
          수주번호 (시안은 수주번호가 윗줄이었다). 배치는 styles.scss */}
      <FilterGroup
        className="mrp-order-filter"
        mainLabel="발주일자"
        startDate={true}
        endDate={true}
        rememberInTab
        onSearchChange={setSearchText}
        onSearchClick={handleSearch}
      >
        <span className="filter__label mrp-order__filter-label">수주일자</span>
        <div className="mrp-order__filter-row">
          <div className="mrp-order__date-range">
            <DateBox
              width={123}
              displayFormat="yyyy-MM-dd"
              useMaskBehavior
              value={slDateRange.start}
              onValueChange={(val) =>
                setSlDateRange((prev) => ({ ...prev, start: toDay(val) }))
              }
            />
            <span className="filter__label filter__label--tilde">~</span>
            <DateBox
              width={123}
              displayFormat="yyyy-MM-dd"
              useMaskBehavior
              value={slDateRange.end}
              onValueChange={(val) =>
                setSlDateRange((prev) => ({ ...prev, end: toDay(val) }))
              }
            />
          </div>
          <span className="filter__label mrp-order__order-label">수주번호</span>
          {/* 닫힌 칸에는 수주처가 아니라 수주번호를 보인다 */}
          <CodeSelectBox
            className="mrp-order__order-no"
            data={orderOptions}
            value={orderNo}
            onChange={(value) => setOrderNo(String(value ?? ""))}
            placeholder="수주번호 선택"
            loading={ordersQuery.isFetching}
            closedDisplay="code"
            clearable
          />
        </div>
      </FilterGroup>
      <main className="container page-wrapper mrp-order-registration">
        <ResizableLayout
          first={
            <MrpMasterList
              rows={masterRows}
              loading={mstQuery.isFetching}
              selectedRowKey={selectedRow?.id ?? null}
              onRowSelect={handleRowSelect}
            />
          }
          second={
            <div className="purchase-order-details mrp-order-details">
              <ResizableLayout
                axis="y"
                initialFirstSize={INFO_INITIAL_HEIGHT}
                minFirstSize={120}
                minSecondSize={360}
                first={infoPanel}
                second={
                  <ResizableLayout
                    axis="y"
                    // 시안: 발주 목록 352 · 아래 두 목록 350
                    initialRatio={0.5}
                    minFirstSize={160}
                    minSecondSize={180}
                    first={orderLines}
                    second={supplierPanels}
                  />
                }
              />
            </div>
          }
          // 시안: 발주 마스터 정보 360 (1920 기준), 작은 화면에서는 비례 축소
          initialRatio={360 / 1696}
          minFirstSize={260}
          minSecondSize={640}
        />
      </main>
    </div>
  );
};
