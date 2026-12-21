import {
  DataGrid,
  Column,
  Editing,
  Paging,
  Scrolling,
  SearchPanel,
} from "devextreme-react/data-grid";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import { CodeSelectBox, PanelHeader, SelectPrompt, numberColumn } from "@/shared";
import { toCodeOptions } from "@/shared/utils/code-options";
import { useExportAsDocs } from "@/features/export-docs";
import {
  useCoCallListQuery,
  usePurPrcMtrlDtlDeleteMutation,
  usePurPrcMtrlDtlInsertMutation,
  usePurPrcMtrlDtlListQuery,
  usePurPrcMtrlDtlUpdateMutation,
} from "../../api";
import { mapDtlItemToRow, toWriteFlag } from "../../model/map";
import type { UnitPriceHistoryRow } from "../../model/types";
import "./styles.scss";
import { extractApiErrorMessage } from "@/shared/lib";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import { useSysCodeByClass } from "@/entities/sys-code";

/** 시스템분류코드 S-007 통화코드 — KRW / USD / EUR / JPY / CNY */
const CURRENCY_CLSS_TP_CD = "S-007";
/** 행추가 때 통화 기본값 */
const DEFAULT_CURRENCY_CD = "KRW";

type HistoryRow = UnitPriceHistoryRow & {
  /** 그리드 키 — 저장 전 새 행은 서버 키가 없다 */
  _localId: string;
  isNew?: boolean;
};

export type PriceHistoryHandle = {
  /** 리본 `행추가` */
  addRow: () => void;
  /** 리본 `행삭제` */
  deleteRow: () => void;
  /** 리본 `저장` — 새 행은 insert, 고친 행은 update */
  save: () => Promise<void>;
};

type PriceHistoryProps = {
  /** 마스터에서 고른 품목코드 */
  itmCd: string | null;
  onDirtyChange?: (dirty: boolean) => void;
  onSelectionChange?: (hasSelection: boolean) => void;
  /** 품목을 고르기 전 안내 문구 — 화면마다 마스터 목록 이름이 다르다 */
  selectPromptText?: string;
  /**
   * 고른 품목 — 주면 주거래처 뒤에 품번 · 품명 · 규격 칸을 붙인다 ([1200] 제품단가관리 시안).
   * 매입단가관리는 주지 않는다
   */
  item?: { productNumber: string; productName: string; standard: string } | null;
};

/** 쓰기 응답의 성공 코드 — 실패도 HTTP 200 + rtn_cd/rtn_msg 로 온다 */
/**
 * 품목업태구분 — 정우현 2026-08-26: "itm_bztp_flg 에 전체적으로 'P' 값이
 * 고정으로 들어가면 될 것 같습니다."
 *
 * 화면에 입력란이 없어 등록 때 비워 보내고 있었고, 서버에 null 로 저장되어
 * 수정(경로가 `-` 로 채워짐)과 삭제(경로 한 칸이 빔 → 405)가 되지 않았다.
 * 등록은 항상 이 값으로 보내고, 수정·삭제는 서버가 준 값이 있으면 그것을,
 * 없으면 이 값을 쓴다.
 */
const ITM_BZTP_FLG = "P";

const SUCCESS_CODES = new Set(["", "0", "00", "0000", "OK", "S", "SUCCESS"]);
const isSuccessCode = (code?: string) =>
  SUCCESS_CODES.has(
    String(code ?? "")
      .trim()
      .toUpperCase(),
  );

/**
 * `단가` 는 숫자만 받는다 — 2026-08-27 구매관리 PPT 4쪽.
 * dataType="number" 만으로는 영문은 막히지만 한글 IME 로 조합된 글자가 그대로
 * 들어간다(조합이 끝난 뒤에야 input 에 붙어 키 입력 검사를 지나친다).
 * 그래서 입력이 붙는 순간 숫자가 아닌 글자를 지워 준다.
 */
const NUMBER_ONLY_EDITOR = {
  inputAttr: { inputMode: "numeric" },
  onInput: (e: { event?: Event }) => {
    const input = e.event?.target as HTMLInputElement | null;
    if (!input) return;
    const cleaned = input.value.replace(/[^\d.,-]/g, "");
    if (cleaned !== input.value) input.value = cleaned;
  },
};

/** 단가 편집기 — 숫자만 받고, 입력 중에도 쉼표가 보이게 (numberColumn 의 형식) */
const PRICE_EDITOR = {
  ...NUMBER_ONLY_EDITOR,
  ...numberColumn("price").editorOptions,
};

/**
 * 저장된 행의 거래처 · 적용일자는 수정 API 의 경로 키라 바꿀 수 없다 (body 에 새 값 칸이 없어
 * 바꾼 값으로 경로를 만들면 행을 못 찾았다 — Khasan 검수3 #3). 검수3 #28 (2026-10-22):
 * 고치려 하면 문구를 띄우고, 바꾸려면 새 행을 추가한다
 */
const LOCKED_KEY_FIELDS = new Set(["customerCode", "applyDate"]);
const LOCKED_KEY_MESSAGE = "해당 정보는 수정이 불가합니다. 새 행을 추가바랍니다.";

const toIsoDate = (value: unknown): string => {
  if (!value) return "";
  if (value instanceof Date) return dayjs(value).format("YYYY-MM-DD");
  return String(value).slice(0, 10);
};

export const PriceHistory = forwardRef<PriceHistoryHandle, PriceHistoryProps>(
  function PriceHistory(
    {
      itmCd,
      onDirtyChange,
      onSelectionChange,
      selectPromptText = "자재 리스트에서 항목을 선택해 주세요.",
      item = null,
    },
    ref,
  ) {
    const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
    // 품목 칸은 모든 행이 같은 값 — 고른 품목이 바뀔 때만 새로 만든다 (렌더마다 새
    // 함수면 DevExtreme 가 칸을 다시 그려 열린 편집기가 닫힌다)
    const productNumber = item?.productNumber ?? "";
    const productName = item?.productName ?? "";
    const standard = item?.standard ?? "";
    const productNumberValue = useCallback(() => productNumber, [productNumber]);
    const productNameValue = useCallback(() => productName, [productName]);
    const standardValue = useCallback(() => standard, [standard]);
    const [searchVisible, setSearchVisible] = useState(false);
    const [sourceRows, setSourceRows] = useState<HistoryRow[]>([]);
    const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
    const [editRowKey, setEditRowKey] = useState<string | null>(null);
    const prevItmCdRef = useRef<string | null | undefined>(undefined);
    const editingChangesRef = useRef<
      Array<{ key: string; data: Partial<HistoryRow> }>
    >([]);
    const [editingChanges, setEditingChanges] = useState<
      Array<{ key: string; data: Partial<HistoryRow> }>
    >([]);

    const listQuery = usePurPrcMtrlDtlListQuery(
      itmCd ? { itm_cd: itmCd } : null,
    );
    const customersQuery = useCoCallListQuery();
    const insertMutation = usePurPrcMtrlDtlInsertMutation();
    const updateMutation = usePurPrcMtrlDtlUpdateMutation();
    const deleteMutation = usePurPrcMtrlDtlDeleteMutation();

    const customerOptions = useMemo(
      () => toCodeOptions(customersQuery.data, { code: "coNo", name: "coNm" }),
      [customersQuery.data],
    );
    const { data: currencyCodes, isLoading: currencyLoading } =
      useSysCodeByClass(CURRENCY_CLSS_TP_CD);
    const currencyOptions = useMemo(
      () => toCodeOptions(currencyCodes, { code: "clssCd", name: "clssDesc" }),
      [currencyCodes],
    );

    useEffect(() => {
      const grid = gridRef.current?.instance();
      if (!grid) return;
      if (listQuery.isFetching) {
        grid.beginCustomLoading("로딩 중...");
      } else {
        grid.endCustomLoading();
      }
      return () => grid.endCustomLoading();
    }, [gridRef, listQuery.isFetching]);

    // 서버 목록 → 화면 행. 품목을 바꾸면 편집 중이던 내용은 버린다
    useEffect(() => {
      const rows = (listQuery.data ?? []).map(mapDtlItemToRow).map((row) => ({
        ...row,
        _localId: row.id,
      }));
      const isItemChange = itmCd !== prevItmCdRef.current;
      prevItmCdRef.current = itmCd;

      if (isItemChange) {
        gridRef.current?.instance()?.cancelEditData();
        editingChangesRef.current = [];
        setEditingChanges([]);
        setSourceRows(rows);
        setSelectedRowKeys([]);
        return;
      }
      setSourceRows((prev) => (prev.some((r) => r.isNew) ? prev : rows));
    }, [listQuery.data, itmCd, gridRef]);

    const isDirty =
      sourceRows.some((r) => r.isNew) || editingChanges.length > 0;

    useEffect(() => {
      onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    useEffect(() => {
      onSelectionChange?.(selectedRowKeys.length > 0);
    }, [selectedRowKeys, onSelectionChange]);

    // setCellValue 는 렌더 밖에서 불려 최신 행 목록을 클로저로 못 본다 — ref 로 준다
    const sourceRowsRef = useRef<HistoryRow[]>([]);
    useEffect(() => {
      sourceRowsRef.current = sourceRows;
    }, [sourceRows]);

    /**
     * 주거래처를 새로 체크했을 때 나머지 행의 체크를 지운다.
     * batch 편집이라 행 데이터가 아니라 그리드의 `editing.changes` 를 고친다.
     */
    const clearOtherMainCustomers = (keptKey?: string) => {
      const grid = gridRef.current?.instance();
      if (!grid) return;
      const changes = [
        ...((grid.option("editing.changes") ?? []) as Array<{
          key: unknown;
          type: string;
          data: Record<string, unknown>;
        }>),
      ];
      let touched = false;

      sourceRowsRef.current.forEach((row) => {
        if (row._localId === keptKey) return;
        const idx = changes.findIndex((c) => String(c.key) === row._localId);
        const checked =
          idx >= 0 && "isMainCustomer" in changes[idx].data
            ? Boolean(changes[idx].data.isMainCustomer)
            : row.isMainCustomer;
        if (!checked) return;

        if (idx >= 0) {
          changes[idx] = {
            ...changes[idx],
            data: { ...changes[idx].data, isMainCustomer: false },
          };
        } else {
          changes.push({
            key: row._localId,
            type: "update",
            data: { isMainCustomer: false },
          });
        }
        touched = true;
      });

      if (touched) grid.option("editing.changes", changes);
    };

    const mergedRow = (row: HistoryRow): HistoryRow => {
      const change = editingChangesRef.current.find(
        (c) => c.key === row._localId,
      );
      return change ? { ...row, ...change.data } : row;
    };

    // 선택은 화면이 prop 으로 쥐고 있어 스크롤·칸 열기만 맡긴다
    const { focusRow, onContentReady } = useGridRowFocus(gridRef);

    const handleAddRow = () => {
      if (!itmCd) return;
      // 새 행의 통화는 원화(KRW)로 둔다 — 검수3 #82 "행추가시 기본값으로 KRW"
      const krw = currencyOptions.find((o) => o.code === DEFAULT_CURRENCY_CD);
      const localId = `new::${sourceRows.length}::${sourceRows.filter((r) => r.isNew).length}`;
      setSourceRows((prev) => [
        ...prev,
        {
          _localId: localId,
          isNew: true,
          id: "",
          turn: prev.length + 1,
          customerCode: "",
          customer: "",
          customerItemCode: "",
          customerItemName: "",
          applyDate: dayjs().format("YYYY-MM-DD"),
          unitPrice: 0,
          currency: krw?.name ?? "",
          currencyCode: krw ? DEFAULT_CURRENCY_CD : "",
          isMainCustomer: false,
          isCurrentPrice: true,
          changeNote: "",
          businessType: "",
        },
      ]);
      // 새 행은 맨 아래에 붙는다 (10-07 Q5) — 그 행을 골라 거래처 칸을 연다 (Q4)
      setSelectedRowKeys([localId]);
      focusRow(localId, { select: false, edit: "customerCode" });
    };

    const handleDeleteRow = () => {
      const key = selectedRowKeys[0];
      if (!key) return;
      const row = sourceRows.find((r) => r._localId === key);
      if (!row) return;

      if (row.isNew) {
        setSourceRows((prev) => prev.filter((r) => r._localId !== key));
        editingChangesRef.current = editingChangesRef.current.filter(
          (c) => c.key !== key,
        );
        setEditingChanges(editingChangesRef.current);
      } else if (itmCd) {
        deleteMutation.mutate(
          {
            itm_cd: itmCd,
            itm_bztp_flg: row.businessType || ITM_BZTP_FLG,
            co_no: row.customerCode || undefined,
            cng_aply_dt: row.applyDate || undefined,
          },
          {
            onSuccess: (result) => {
              if (isSuccessCode(result.rtn_cd)) return;
              toast.error(result.rtn_msg || "행 삭제에 실패했습니다.");
            },
            onError: (error) =>
              toast.error(extractApiErrorMessage(error, "행 삭제에 실패했습니다.")),
          },
        );
      }
      setSelectedRowKeys([]);
    };

    const handleSave = async () => {
      if (!itmCd) return;
      const grid = gridRef.current?.instance();
      // 편집 중인 셀의 값을 changes 에 반영시킨다. saveEditData 를 쓰면 changes 가
      // 비워져 수정분을 읽을 수 없다 (저장했다고 나오면서 요청은 안 나갔었음)
      grid?.closeEditCell();
      const raw = (grid?.option("editing.changes") ?? []) as Array<{
        key: unknown;
        type: string;
        data: unknown;
      }>;
      const pending = raw.length
        ? raw
            .filter((c) => c.type === "update")
            .map((c) => ({
              key: String(c.key),
              data: (c.data ?? {}) as Partial<HistoryRow>,
            }))
        : editingChangesRef.current;
      editingChangesRef.current = pending;

      const newRows = sourceRows.filter((r) => r.isNew).map(mergedRow);
      const editedRows = pending
        .map((c) => sourceRows.find((r) => r._localId === c.key))
        .filter((r): r is HistoryRow => Boolean(r) && !r!.isNew)
        .map(mergedRow);

      if (newRows.length === 0 && editedRows.length === 0) return;

      // 등록에 필요한 값 — 거래처와 적용일자, 단가는 서버 필수 항목이다
      const invalid = newRows.find(
        (r) => !r.customerCode || !toIsoDate(r.applyDate),
      );
      if (invalid) {
        toast.warning("거래처와 적용일자는 필수 항목입니다");
        focusRow(invalid._localId, {
          select: false,
          edit: invalid.customerCode ? "applyDate" : "customerCode",
        });
        return;
      }

      const results = await Promise.all([
        ...newRows.map((r) =>
          insertMutation.mutateAsync({
            itm_cd: itmCd,
            co_no: r.customerCode,
            cng_aply_dt: toIsoDate(r.applyDate),
            co_ut_prc: Number(r.unitPrice) || 0,
            itm_bztp_flg: ITM_BZTP_FLG,
            mn_co_flg: toWriteFlag(r.isMainCustomer),
            crnt_prc_flg: toWriteFlag(r.isCurrentPrice),
            curr_cd: r.currencyCode || undefined,
            cng_his_desc: r.changeNote || undefined,
          }),
        ),
        ...editedRows.map((r) =>
          updateMutation.mutateAsync({
            key: {
              itm_cd: itmCd,
              co_no: r.customerCode,
              cng_aply_dt: toIsoDate(r.applyDate),
              itm_bztp_flg: r.businessType || ITM_BZTP_FLG,
            },
            body: {
              co_ut_prc: Number(r.unitPrice) || 0,
              mn_co_flg: toWriteFlag(r.isMainCustomer),
              crnt_prc_flg: toWriteFlag(r.isCurrentPrice),
              curr_cd: r.currencyCode || undefined,
              cng_his_desc: r.changeNote || undefined,
            },
          }),
        ),
      ]);

      const failed = results.find((r) => !isSuccessCode(r.rtn_cd));
      if (failed) {
        toast.error(failed.rtn_msg || "저장에 실패했습니다.");
        return;
      }

      gridRef.current?.instance()?.cancelEditData();
      editingChangesRef.current = [];
      setEditingChanges([]);
      setSourceRows((prev) => prev.filter((r) => !r.isNew));
      toast.success("저장되었습니다");
    };

    useImperativeHandle(ref, () => ({
      addRow: handleAddRow,
      deleteRow: handleDeleteRow,
      save: handleSave,
    }));

    if (!itmCd) {
      return (
        <div className="unit-price-history panel panel--list">
          <SelectPrompt text={selectPromptText} />
        </div>
      );
    }

    return (
      <div className="unit-price-history panel panel--list">
        {/* 리스트 헤더 — 디테일 리스트: 제목 | 전체 N건 + 검색 + 인쇄 */}
        <PanelHeader
          title="단가 이력"
          count={sourceRows.length}
          onSearch={() => setSearchVisible((prev) => !prev)}
          searchActive={searchVisible}
        />
        <div className="unit-price-history__table-wrapper">
          <DataGrid
            className={`unit-price-history__table ${searchVisible ? "grid--search-visible" : ""}`}
            ref={gridRef}
            dataSource={sourceRows}
            keyExpr="_localId"
            onContentReady={onContentReady}
            showBorders
            showRowLines
            showColumnLines
            allowColumnResizing
            selectedRowKeys={selectedRowKeys}
            selection={{ mode: "single" }}
            onSelectionChanged={(e) =>
              setSelectedRowKeys((e.selectedRowKeys ?? []) as string[])
            }
            // batch 편집이 클릭을 셀 편집으로 먹어 그리드 선택이 잡히지 않는다 —
            // 리본 `행삭제` 대상은 클릭한 행을 그대로 기억해서 정한다 (#196)
            onRowClick={(e) => {
              if (e.rowType !== "data" || e.key == null) return;
              setSelectedRowKeys([String(e.key)]);
            }}
            onContextMenuPreparing={handleContextMenuPreparing}
            onEditingStart={(e) => {
              const row = e.data as HistoryRow | undefined;
              if (row?.isNew || !LOCKED_KEY_FIELDS.has(e.column?.dataField ?? "")) {
                return;
              }
              e.cancel = true;
              // 같은 문구가 겹쳐 쌓이지 않게 하나만 띄운다
              toast.warning(LOCKED_KEY_MESSAGE, { id: "unit-price-locked-key" });
            }}
            onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
              if (e.fullName !== "editing.changes") return;
              const changes = Array.isArray(e.value) ? e.value : [];
              const next = (
                changes as Array<{ key: unknown; type: string; data: unknown }>
              )
                .filter((c) => c.type === "update")
                .map((c) => ({
                  key: String(c.key),
                  data: (c.data ?? {}) as Partial<HistoryRow>,
                }));
              editingChangesRef.current = next;
              setEditingChanges(next);
            }}
          >
            {/* 페이저 없이 스크롤 — 자재 리스트와 같은 구성 */}
            <Scrolling
              mode="standard"
              showScrollbar="always"
              useNative={true}
              preloadEnabled
            />
            <Paging enabled={false} />
            <SearchPanel
              visible={searchVisible}
              width={220}
              placeholder="검색"
            />
            <Editing
              mode="batch"
              allowAdding={false}
              allowDeleting={false}
              allowUpdating
              startEditAction="click"
              editRowKey={editRowKey}
              onEditRowKeyChange={setEditRowKey}
            />
            {/* 순번은 걸러 볼 값이 아니다 — 2026-08-27 구매관리 PPT 4쪽
                "순번에는 필터가 필요 없다" */}
            <Column
              dataField="turn"
              caption="순번"
              alignment="center"
              width={60}
              allowEditing={false}
              allowHeaderFiltering={false}
              allowFiltering={false}
            />
            {/* 거래처코드를 고르면 거래처명이 따라온다 */}
            <Column
              dataField="customerCode"
              caption="거래처코드"
              alignment="center"
              setCellValue={(newData, value) => {
                const picked = customerOptions.find((o) => o.value === value);
                newData.customerCode = String(value ?? "");
                newData.customer = picked?.name ?? "";
              }}
              editCellRender={({ value, setValue }) => (
                <CodeSelectBox
                  data={customerOptions}
                  value={String(value ?? "")}
                  onChange={(next) => setValue(next)}
                  loading={customersQuery.isFetching}
                  closedDisplay="code"
                  autoOpen
                />
              )}
            />
            <Column
              dataField="customer"
              caption="거래처명"
              alignment="left"
              allowEditing={false}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
            <Column
              dataField="applyDate"
              caption="적용일자"
              alignment="center"
              dataType="date"
              format="yyyy-MM-dd"
            />
            <Column
              dataField="unitPrice"
              caption="단가"
              {...numberColumn("price")}
              editorOptions={PRICE_EDITOR}
            />
            {/* 2-test "통화 콤보박스" — 글자 입력칸이었고, 고친 행은 화면의 통화
                이름을 그대로 curr_cd 로 보냈다. S-007 코드로 고르고 코드를 저장한다 */}
            <Column
              dataField="currencyCode"
              caption="통화"
              alignment="center"
              calculateDisplayValue={(row: HistoryRow) =>
                currencyOptions.find((o) => o.code === row.currencyCode)?.name ||
                row.currency
              }
              setCellValue={(newData, value) => {
                const code = String(value ?? "");
                newData.currencyCode = code;
                newData.currency =
                  currencyOptions.find((o) => o.code === code)?.name ?? "";
              }}
              editCellRender={({ value, setValue }) => (
                <CodeSelectBox
                  data={currencyOptions}
                  value={String(value ?? "")}
                  onChange={(next) => setValue(next)}
                  loading={currencyLoading}
                  autoOpen
                />
              )}
            />
            {/* 폭 (시안 6425:90962): 순번 60 · 주거래처 80 · 변경사유 300 고정, 나머지 5 개는
                남은 폭을 똑같이. 주거래처는 머리글 필터가 있어 80 이면 글자가 가려져 100 */}
            {/* 주거래처는 자재 하나에 한 곳뿐 — 새로 체크하면 나머지 행의
                체크가 풀린다 (2026-08-27 구매관리 PPT 4쪽) */}
            <Column
              dataField="isMainCustomer"
              caption="주거래처"
              alignment="center"
              dataType="boolean"
              width={100}
              setCellValue={(newData, value, currentRowData) => {
                const checked = Boolean(value);
                newData.isMainCustomer = checked;
                if (!checked) return;
                // 지금 행의 변경이 changes 에 들어간 뒤에 나머지를 손봐야 한다
                const key = (currentRowData as HistoryRow)?._localId;
                setTimeout(() => clearOtherMainCustomers(key), 0);
              }}
            />
            {item && (
              <Column
                caption="품번"
                alignment="center"
                width={140}
                allowEditing={false}
                calculateCellValue={productNumberValue}
              />
            )}
            {item && (
              <Column
                caption="품명"
                alignment="left"
                minWidth={140}
                allowEditing={false}
                calculateCellValue={productNameValue}
              />
            )}
            {item && (
              <Column
                caption="규격"
                alignment="left"
                width={160}
                allowEditing={false}
                calculateCellValue={standardValue}
              />
            )}
            <Column
              dataField="changeNote"
              caption="변경사유"
              alignment="left"
              width={300}
              cellRender={({ value }) => (
                <div className="custom-table-cell left">{value}</div>
              )}
            />
          </DataGrid>
        </div>
      </div>
    );
  },
);
