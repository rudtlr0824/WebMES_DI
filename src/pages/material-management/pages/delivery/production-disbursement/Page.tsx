import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import { FilterGroup, useFilter } from "@/features/filter";
import { useRegisterRibbon } from "@/features/ribbon";
import {
  ResizableLayout,
  Select,
  formatCodeLabel,
  toCodeOptions,
  type CodeSelectColumn,
} from "@/shared";
import { formatNumber } from "@/shared/utils";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import { useSysCodeByClass } from "@/entities/sys-code";
import { useWorkOrderListQuery } from "./api";
import { WORK_ORDER_SEQ, workOrderCode, workOrderName } from "./model/map";
import { DEFAULT_LOC_CD, WAREHOUSE_CLSS_TP_CD } from "./model/constants";
import {
  DisbursementList,
  type DisbursementListHandle,
} from "./ui/disbursement-list/Table";
import { MaterialRequirement } from "./ui/material-requirement/Table";
import type { RequirementRow } from "./model/types";
import { useTabState } from "@/shared/hooks/useTabState";
import "./styles.scss";

/** `lot_div_no` 와 `lot_div_seq` 를 한 값으로 묶어 셀렉트에 담는다 */
const WORK_ORDER_SEP = "::";

/**
 * 작업지시 목록 컬럼 — 경식님 2026-10-23 (노션 [Back] 10-21 #10): 작업지시번호 · 수주번호 ·
 * 지시일자 · 품명 · 품번 · 규격 · 지시수량 순서. 폭은 실제 값(`S261007-0002001` ·
 * `S261007-0002` · `2026-10-02`)이 잘리지 않게, 품명 · 규격은 남는 폭을 나눈다
 */
const WORK_ORDER_COLUMNS: CodeSelectColumn[] = [
  { dataField: "code", caption: "작업지시번호", width: 144 },
  { dataField: "prodOrdNo", caption: "수주번호", width: 120 },
  { dataField: "prodPlnDt", caption: "지시일자", width: 100 },
  { dataField: "itmNm", caption: "품명", alignment: "left" },
  { dataField: "itmCd", caption: "품번", width: 120 },
  { dataField: "itmSzNm", caption: "규격", alignment: "left" },
  { dataField: "lotDivQty", caption: "지시수량", width: 90, alignment: "right" },
];
const WORK_ORDER_DROPDOWN_WIDTH = 860;

export const ProductionDisbursement = () => {
  const filterValues = useFilter((s) => s.values);
  // 문서 2026.08.21: 조회단의 작업지시는 기간으로 조회한다.
  // 기간을 고르는 즉시 이 목록(=구분 옵션)이 다시 채워진다 — 표를 거르는 게
  // 아니므로 `조회` 를 누를 때까지 기다리지 않는다.
  const [range, setRange] = useState(() => ({
    start: String(filterValues.start ?? ""),
    end: String(filterValues.end ?? ""),
  }));
  // 이 화면이 FilterGroup 보다 먼저 그려져 처음 값은 앞 화면의 기간일 수 있다 — 스토어가
  // 바뀌면(FilterGroup 이 이 탭의 기간을 되살릴 때, `검색`) 따라간다
  useEffect(() => {
    setRange({
      start: String(filterValues.start ?? ""),
      end: String(filterValues.end ?? ""),
    });
  }, [filterValues.start, filterValues.end]);
  const workOrderQuery = useWorkOrderListQuery(range.start, range.end);
  const [workOrderKey, setWorkOrderKey] = useTabState("workOrderKey", "");
  // 콤보에서 고르는 것은 아직 "조회하라"는 뜻이 아니다 — `조회` 를 눌러야
  // 상단·하단 표가 그 작업지시로 채워진다.
  const [appliedKey, setAppliedKey] = useTabState("appliedKey", "");

  // 코드성 옵션으로 만들어 공용 `코드 / 코드명` 2컬럼 드롭다운을 쓴다
  // (정우현 2026-07-24 A안 — 모든 콤보박스 공통)
  const workOrderOptions = useMemo(
    () =>
      (workOrderQuery.data ?? [])
        .filter((item) => item.lot_div_no)
        .map((item) => {
          const code = workOrderCode(item);
          const name = workOrderName(item);
          return {
            value: `${item.lot_div_no}${WORK_ORDER_SEP}${WORK_ORDER_SEQ}`,
            label: formatCodeLabel(code, name),
            code,
            name,
            prodOrdNo: item.prod_ord_no ?? "",
            prodPlnDt: (item.prod_pln_dt ?? "").slice(0, 10),
            itmNm: item.itm_nm ?? "",
            itmCd: item.itm_cd ?? "",
            itmSzNm: item.itm_sz_nm ?? "",
            lotDivQty: formatNumber(item.lot_div_qty, "quantity"),
          };
        }),
    [workOrderQuery.data],
  );

  const [lotDivNo, lotDivSeq] = useMemo(() => {
    if (!appliedKey) return [null, null] as [null, null];
    const [no, seq] = appliedKey.split(WORK_ORDER_SEP);
    return [no || null, Number(seq) || 0] as [string | null, number];
  }, [appliedKey]);

  // 새 행의 기본값 — 출고일자는 오늘, 창고는 본사창고. 행에서 고친다
  // (2-test: 출고 버튼을 떼고 출고일자·창고를 마스터 행에서 수정)
  const deliveryDate = dayjs().format("YYYY-MM-DD");
  const warehouseCd = DEFAULT_LOC_CD;
  const warehouseQuery = useSysCodeByClass(WAREHOUSE_CLSS_TP_CD);
  const warehouseOptions = useMemo(
    () =>
      toCodeOptions(warehouseQuery.data, {
        code: "clssCd",
        name: "clssDesc",
      }),
    [warehouseQuery.data],
  );

  // 시안 6547:67409 — 조회단에 `검색` 칸이 있다. 목록을 화면에서 거른다
  const [searchText, setSearchText] = useState("");

  const [requirementRows, setRequirementRows] = useState<RequirementRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const disbursementRef = useRef<DisbursementListHandle>(null);

  useUnsavedChangesRegistration(dirty);

  const handleSave = async () => {
    // 필수 칸이 비어 저장을 막았을 때도 "저장되었습니다" 가 떴다
    const saved = await disbursementRef.current?.save();
    if (saved) toast.success("저장되었습니다");
  };

  // 문서 2026.08.21: 하단은 상단으로 행을 올리기 위한 목록이다 —
  // 하단 리스트 헤더의 `추가` 는 체크한 자품목을 상단에 새 행으로 넣는다.
  const handleAddFromRequirement = () => {
    if (requirementRows.length === 0) {
      toast.warning("자재 소요량에서 항목을 선택해 주세요");
      return;
    }
    requirementRows.forEach((row) =>
      disbursementRef.current?.addFromRequirement(row),
    );
  };

  // 시안 6547:67412 의 화면 고유 `출고` 는 뗐다 (2-test "출고버튼 떼야함") —
  // 출고일자·창고는 행에서 고친다. 리본 `추가` 는 빈 행 하나를 넣는다
  // (2-test "상단의 추가시에 빈칸 한행이 추가되어야함").
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => disbursementRef.current?.addEmptyRow(),
      disabled: !lotDivNo,
    },
    {
      key: "delete",
      onClick: () => disbursementRef.current?.deleteRow(),
      disabled: !hasSelection,
    },
    { key: "print", onClick: () => window.print() },
    {
      key: "save",
      onClick: () => void handleSave(),
      disabled: !dirty,
    },
  ]);

  const FilterFields = (
    <div className="bom-registration__filter">
      <div className="bom-select__wrapper">
        <span className="bom-select__label">작업지시</span>
        <Select
          className="bom-filter__select production-disbursement__work-order"
          data={workOrderOptions}
          value={workOrderKey}
          onChange={(next) => setWorkOrderKey(String(next ?? ""))}
          loading={workOrderQuery.isFetching}
          placeholder="작업지시를 선택하세요"
          // 품명은 여러 작업지시에서 겹치므로 닫힌 칸에는 번호를 보여 준다
          closedDisplay="code"
          // 작업지시 목록은 7 컬럼 (WORK_ORDER_COLUMNS)
          columns={WORK_ORDER_COLUMNS}
          dropDownWidth={WORK_ORDER_DROPDOWN_WIDTH}
        />
      </div>
    </div>
  );

  return (
    <div className="layout">
      {/* 시안 6547:67393 — 왼쪽에 `지시일자`/`작업지시` 두 줄, 그 오른쪽에 `검색`.
          공통 규칙(조건 윗줄·검색 아랫줄)과 배치가 달라 이 화면 스타일시트에서만
          자리를 바꾼다 */}
      <FilterGroup
        className="production-disbursement-filter"
        mainLabel="지시일자"
        onDateChange={setRange}
        onSearchChange={setSearchText}
        onSearchClick={() => setAppliedKey(workOrderKey)}
        children={FilterFields}
      />
      <main className="container production-disbursement">
        <ResizableLayout
          axis="y"
          first={
            <DisbursementList
              ref={disbursementRef}
              lotDivNo={lotDivNo}
              lotDivSeq={lotDivSeq}
              deliveryDate={deliveryDate}
              warehouseCd={warehouseCd}
              warehouseOptions={warehouseOptions}
              warehouseLoading={warehouseQuery.isLoading}
              searchText={searchText}
              onDirtyChange={setDirty}
              onSelectionChange={setHasSelection}
            />
          }
          second={
            <MaterialRequirement
              lotDivNo={lotDivNo}
              lotDivSeq={lotDivSeq}
              onSelectionChange={setRequirementRows}
              onAdd={handleAddFromRequirement}
            />
          }
          initialRatio={0.5}
          minFirstSize={200}
          minSecondSize={200}
        />
      </main>
    </div>
  );
};
