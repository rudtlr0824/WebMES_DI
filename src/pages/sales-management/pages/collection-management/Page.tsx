import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import { ConfirmPopup, ResizableLayout, Select } from "@/shared";
import { extractApiErrorMessage } from "@/shared/lib";
import { filterRowsBySearch } from "@/shared/utils";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useAuthStore } from "@/entities/auth";
import { useSysCodeByClass } from "@/entities/sys-code";
import {
  COLLECTION_AREA_CD,
  useCltBilDetail,
  useCltBilList,
  useCltBilMstList,
  useDeleteCltBils,
  useInsertCltBil,
  useUpdateCltBil,
} from "@/entities/collection";
import { useCoCallListQuery } from "./api/co-call";
import {
  appendOrders,
  fromDetail,
  newDraft,
  toAllocationRows,
  toInsertRequest,
  toNumber,
  toUpdateRequest,
  validateDraft,
  type CollectionDraft,
} from "./model/draft";
import {
  ListPanel,
  type CollectionRow,
  type ListTab,
  type OrderRow,
} from "./ui/ListPanel";
import { CollectionForm } from "./ui/CollectionForm";
import { AllocationPanel } from "./ui/AllocationPanel";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/**
 * 입금정보(cltBilCd) — 시스템 코드 S-035 입금방법 (현금 · 어음(자수) · 통장 · 카드 …).
 * 노션 7-1 "기존 공통코드 확인 후 연결, 임의 코드 금지". 시안 입금정보 첫 칸의 `현금` 과 같다.
 */
const DEPOSIT_CLSS_TP_CD = "S-035";
/**
 * 수금방법(cltCd) — 시스템 코드 S-034 수금구분 (대금 · 반제 …). 시안에는 칸이 없지만
 * 개발명세서대로 담당자 다음에 둔다 (유진선 2026-10-26 "개발명세서대로")
 */
const METHOD_CLSS_TP_CD = "S-034";
/** 담당자 — 시스템 코드 S-042 수금등록(담당자). API 에는 이름(cltUsrNm)으로 보낸다 */
const MANAGER_CLSS_TP_CD = "S-042";

/**
 * [1304] 수금관리 — 시안 7281:74821 (수주 목록) · 7281:74434 (수주 고름) ·
 * 7281:74013 (수금 내역) · 7281:108233 (수금 고름). 왼쪽 목록 848 | 오른쪽 수금등록 /
 * 수주별 수금내역. 2026-10-22 `/sal/clt/bil/*` 6개 API 에 연결 (노션
 * [영업관리 신규메뉴 개발 확인건] 2. 수금관리).
 *
 * 수주 목록에서 같은 거래처 수주를 체크하고 `추가` → 오른쪽에 새 수금이 열린다
 * (열린 새 수금이 같은 거래처면 거기에 더한다 — 이미 있는 수주는 빼고).
 * 수금 내역에서 줄을 누르면 상세를 받아 열고, 고쳐 저장하거나 체크해서 `삭제` 한다.
 * 기간 · 거래처는 `검색` 을 눌러야 걸린다 (수주 목록 = 수주일자, 수금 내역 = 수금일자).
 */
export const CollectionManagement = () => {
  // 탭에 기억한다 — 다른 메뉴에 갔다 오면 처음으로 돌아갔다 (하산 2026-11-10)
  const [tab, setTab] = useTabState<ListTab>("tab", "orders");
  const [customer, setCustomer] = useTabState("customer", "");
  const [appliedCustomer, setAppliedCustomer] = useTabState("appliedCustomer", "");
  // 조회단 `검색` — `검색` · Enter 에서 두 목록에 반영, 지우면 바로 전체 (검수3 #66)
  const [searchText, setSearchText] = useState("");
  const filterValues = useFilter((s) => s.values);
  const userName = useAuthStore((s) => s.user?.usrN1stNm) ?? "";

  // ---------- 조회 ----------
  const params = {
    fmDt: String(filterValues.start ?? ""),
    toDt: String(filterValues.end ?? ""),
    ...(appliedCustomer ? { coNo: appliedCustomer } : {}),
  };
  const ordersQuery = useCltBilMstList(params);
  const collectionsQuery = useCltBilList(params);

  const orderRows = useMemo<OrderRow[]>(
    () =>
      (ordersQuery.data ?? [])
        .filter((o) => o.slRlseNo)
        .map((o) => ({
          slRlseNo: o.slRlseNo ?? "",
          slRlseDt: o.slRlseDt ?? "",
          coNo: o.coNo ?? "",
          coNm: o.coNm ?? "",
          slAmt: toNumber(o.slAmt),
          cltAmt: toNumber(o.cltAmt),
          rmnAmt: toNumber(o.rmnAmt),
          cltSt: o.cltSt ?? "",
        })),
    [ordersQuery.data],
  );
  const collectionRows = useMemo<CollectionRow[]>(
    () =>
      (collectionsQuery.data ?? [])
        .filter((c) => c.cltBilNo)
        .map((c) => ({
          cltBilNo: c.cltBilNo ?? "",
          cltBilDt: c.cltBilDt ?? "",
          areaCd: c.areaCd ?? COLLECTION_AREA_CD,
          coNo: c.coNo ?? "",
          coNm: c.coNm ?? "",
          cltAmt: toNumber(c.cltAmt),
          bilRmk: c.bilRmk ?? "",
        })),
    [collectionsQuery.data],
  );
  // 화면에 보이는 줄 — 삭제도 보이는 줄에서 체크한 것만 지운다
  const visibleOrderRows = useMemo(
    () =>
      filterRowsBySearch(orderRows, searchText, [
        "slRlseNo",
        "coNo",
        "coNm",
        "cltSt",
      ]),
    [orderRows, searchText],
  );
  const visibleCollectionRows = useMemo(
    () =>
      filterRowsBySearch(collectionRows, searchText, [
        "cltBilNo",
        "coNo",
        "coNm",
        "bilRmk",
      ]),
    [collectionRows, searchText],
  );

  // ---------- 콤보 ----------
  const customersQuery = useCoCallListQuery();
  const customerFilter = useMemo(
    () => [
      { label: "전체", value: "" },
      ...(customersQuery.data ?? [])
        .filter((c) => c.coNo)
        .map((c) => ({ label: c.coNm || String(c.coNo), value: String(c.coNo) })),
    ],
    [customersQuery.data],
  );
  const managerQuery = useSysCodeByClass(MANAGER_CLSS_TP_CD);
  const managerOptions = useMemo(() => {
    const names = (managerQuery.data ?? [])
      .map((code) => code.clssDesc.trim())
      .filter(Boolean);
    return [...new Set(names)].map((name) => ({ label: name, value: name }));
  }, [managerQuery.data]);
  const methodQuery = useSysCodeByClass(METHOD_CLSS_TP_CD);
  const methodOptions = useMemo(
    () =>
      (methodQuery.data ?? []).map((code) => ({
        label: code.clssDesc,
        value: code.clssCd,
      })),
    [methodQuery.data],
  );
  const depositQuery = useSysCodeByClass(DEPOSIT_CLSS_TP_CD);
  const depositOptions = useMemo(
    () =>
      (depositQuery.data ?? []).map((code) => ({
        label: code.clssDesc,
        value: code.clssCd,
      })),
    [depositQuery.data],
  );

  // ---------- 오른쪽 수금 ----------
  const [checkedOrders, setCheckedOrders] = useState<string[]>([]);
  const [checkedCollections, setCheckedCollections] = useState<string[]>([]);
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  // 연 수금 (수금 내역에서 고른 것) — 없으면 새 수금이거나 빈 폼.
  // 탭에 기억한다 — 저장하지 않은 새 수금 · 고친 내용(edit)은 남기지 않는다
  const [opened, setOpened] = useTabState<{ cltBilNo: string; areaCd: string } | null>(
    "opened",
    null,
  );
  // 화면에서 고친 내용 — 열린 수금(또는 "new")에만 붙는다
  const [edit, setEdit] = useState<{ key: string; draft: CollectionDraft } | null>(
    null,
  );
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const detailQuery = useCltBilDetail(opened);
  const savedDraft = useMemo(
    () => (opened && detailQuery.data ? fromDetail(detailQuery.data) : null),
    [opened, detailQuery.data],
  );
  const draftKey = opened?.cltBilNo ?? "new";
  const draft = edit?.key === draftKey ? edit.draft : savedDraft;
  const isDirty =
    edit?.key === draftKey &&
    JSON.stringify(edit.draft) !== JSON.stringify(savedDraft);
  useUnsavedChangesRegistration(isDirty);

  const updateDraft = (next: CollectionDraft) =>
    setEdit({ key: next.cltBilNo ?? "new", draft: next });

  const insertMutation = useInsertCltBil();
  const updateMutation = useUpdateCltBil();
  const deleteMutation = useDeleteCltBils();
  const saving = insertMutation.isPending || updateMutation.isPending;

  // 목록 · 상세를 못 받으면 알린다
  const loadError = ordersQuery.error ?? collectionsQuery.error ?? detailQuery.error;
  useEffect(() => {
    if (loadError) {
      toast.error(extractApiErrorMessage(loadError, "수금 정보를 불러오지 못했습니다."));
    }
  }, [loadError]);

  const addCollection = () => {
    const picked = (ordersQuery.data ?? []).filter(
      (o) => o.slRlseNo && checkedOrders.includes(o.slRlseNo),
    );
    if (!picked.length) return;
    if (new Set(picked.map((o) => o.coNo)).size > 1) {
      toast.error("같은 거래처의 수주만 함께 수금할 수 있습니다.");
      return;
    }
    if (picked.some((o) => toNumber(o.rmnAmt) <= 0)) {
      toast.error("미수잔액이 없는 수주는 수금할 수 없습니다.");
      return;
    }
    // 열린 새 수금이 같은 거래처면 거기에 더한다 (같은 수주는 다시 넣지 않는다)
    if (draft && !draft.cltBilNo && draft.coNo === picked[0].coNo) {
      updateDraft(appendOrders(draft, picked));
    } else {
      setOpened(null);
      updateDraft(newDraft(picked, dayjs().format("YYYY-MM-DD"), userName));
    }
    setCheckedOrders([]);
    setCheckedItems([]);
  };

  /**
   * 행추가 — 열린 수금(새 수금이든 저장된 수금이든)에 수주 목록에서 체크한 수주를 더한다
   * (유진선 2026-10-26: 저장된 수금에 수주를 더하는 버튼). 저장하면 수정 API 가 하단 전체를
   * 최종 목록으로 받아 새 수주도 함께 저장한다
   */
  const addRows = () => {
    if (!draft) return;
    const picked = (ordersQuery.data ?? []).filter(
      (o) => o.slRlseNo && checkedOrders.includes(o.slRlseNo),
    );
    if (!picked.length) return;
    if (picked.some((o) => o.coNo !== draft.coNo)) {
      toast.error("열린 수금과 같은 거래처의 수주만 추가할 수 있습니다.");
      return;
    }
    const have = new Set(draft.items.map((item) => item.slRlseNo));
    const fresh = picked.filter((o) => !have.has(o.slRlseNo ?? ""));
    if (!fresh.length) {
      toast.info("이미 추가된 수주입니다.");
      return;
    }
    if (fresh.some((o) => toNumber(o.rmnAmt) <= 0)) {
      toast.error("미수잔액이 없는 수주는 수금할 수 없습니다.");
      return;
    }
    updateDraft(appendOrders(draft, fresh));
    setCheckedOrders([]);
  };

  const openCollection = (row: CollectionRow) => {
    setOpened({ cltBilNo: row.cltBilNo, areaCd: row.areaCd });
    setEdit(null);
    setCheckedItems([]);
  };

  const removeCheckedItems = () => {
    if (!draft || !checkedItems.length) return;
    updateDraft({
      ...draft,
      items: draft.items.filter((item) => !checkedItems.includes(item.slRlseNo)),
    });
    setCheckedItems([]);
  };

  const save = () => {
    if (!draft || saving) return;
    const message = validateDraft(draft);
    if (message) {
      toast.error(message);
      return;
    }
    const onError = (error: Error) =>
      toast.error(extractApiErrorMessage(error, "저장하지 못했습니다."));
    if (!draft.cltBilNo) {
      insertMutation.mutate(toInsertRequest(draft), {
        onSuccess: (result) => {
          setOpened({ cltBilNo: result.cltBilNo, areaCd: draft.areaCd });
          setEdit(null);
          toast.success("저장되었습니다.");
        },
        onError,
      });
    } else {
      updateMutation.mutate(toUpdateRequest(draft), {
        onSuccess: () => {
          setEdit(null);
          toast.success("저장되었습니다.");
        },
        onError,
      });
    }
  };

  // 삭제 — 수금 내역에서 체크한 것, 없으면 열린 수금
  const deleteTargets = checkedCollections.length
    ? visibleCollectionRows
        .filter((row) => checkedCollections.includes(row.cltBilNo))
        .map((row) => ({ cltBilNo: row.cltBilNo, areaCd: row.areaCd }))
    : opened
      ? [opened]
      : [];

  const confirmDelete = () => {
    deleteMutation.mutate(deleteTargets, {
      onSuccess: () => {
        if (opened && deleteTargets.some((t) => t.cltBilNo === opened.cltBilNo)) {
          setOpened(null);
          setEdit(null);
        }
        setCheckedCollections([]);
        toast.success("삭제되었습니다.");
      },
      onError: (error) =>
        toast.error(extractApiErrorMessage(error, "삭제하지 못했습니다.")),
      onSettled: () => setIsDeleteOpen(false),
    });
  };

  // 리본 — 시안 7402:148479: 추가 · 삭제 · 행삭제 · 저장 · 인쇄 + 행추가 (유진선 2026-10-26)
  useRegisterRibbon([
    {
      key: "add",
      onClick: addCollection,
      disabled: tab !== "orders" || checkedOrders.length === 0,
    },
    {
      key: "delete",
      onClick: () => setIsDeleteOpen(true),
      disabled:
        tab !== "collections" || deleteTargets.length === 0 || deleteMutation.isPending,
    },
    {
      key: "rowAdd",
      onClick: addRows,
      disabled: !draft || tab !== "orders" || checkedOrders.length === 0,
    },
    {
      key: "rowDelete",
      onClick: removeCheckedItems,
      disabled: !draft || checkedItems.length === 0,
    },
    { key: "save", onClick: save, disabled: !draft || saving },
    { key: "print", onClick: () => window.print() },
  ]);

  return (
    <div className="layout">
      <FilterGroup
        className="collection-management-filter"
        mainLabel={tab === "orders" ? "수주일자" : "수금일자"}
        onSearchChange={setSearchText}
        onSearchClick={() => setAppliedCustomer(customer)}
      >
        <div className="collection-management__filter-field">
          <span className="filter__label">거래처</span>
          <Select
            className="collection-management__customer"
            data={customerFilter}
            value={customer}
            onChange={setCustomer}
          />
        </div>
      </FilterGroup>
      <main className="container collection-management">
        <ResizableLayout
          first={
            <ListPanel
              tab={tab}
              onTabChange={setTab}
              orders={visibleOrderRows}
              checkedOrders={checkedOrders}
              onCheckedOrdersChange={setCheckedOrders}
              collections={visibleCollectionRows}
              checkedCollections={checkedCollections}
              onCheckedCollectionsChange={setCheckedCollections}
              openCollectionNo={opened?.cltBilNo ?? null}
              onCollectionOpen={openCollection}
              isFetching={
                tab === "orders" ? ordersQuery.isFetching : collectionsQuery.isFetching
              }
            />
          }
          second={
            <ResizableLayout
              axis="y"
              first={
                <CollectionForm
                  draft={draft}
                  onChange={(patch) => draft && updateDraft({ ...draft, ...patch })}
                  managerOptions={managerOptions}
                  methodOptions={methodOptions}
                  depositOptions={depositOptions}
                />
              }
              second={
                <AllocationPanel
                  rows={draft ? toAllocationRows(draft) : []}
                  checked={checkedItems}
                  onCheckedChange={setCheckedItems}
                  onRowChange={(slRlseNo, patch) =>
                    draft &&
                    updateDraft({
                      ...draft,
                      items: draft.items.map((item) =>
                        item.slRlseNo === slRlseNo ? { ...item, ...patch } : item,
                      ),
                    })
                  }
                />
              }
              initialRatio={0.5}
              minFirstSize={240}
              minSecondSize={160}
            />
          }
          initialRatio={0.5}
          minFirstSize={480}
          minSecondSize={560}
        />
      </main>
      <ConfirmPopup
        isOpen={isDeleteOpen}
        text={`선택한 수금 ${deleteTargets.length}건을 삭제하시겠습니까?`}
        okText="삭제"
        cancelText="취소"
        btnCount="double"
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </div>
  );
};
