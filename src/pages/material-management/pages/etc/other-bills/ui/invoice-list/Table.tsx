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
import {
  DataGrid,
  Column,
  Editing,
  Selection,
} from "devextreme-react/data-grid";
import type {
  ColumnCellTemplateData,
  ColumnEditCellTemplateData,
} from "devextreme/ui/data_grid";
import { useExportAsDocs } from "@/features/export-docs";
import { useAutoSelectFirstRow } from "@/shared/hooks/useAutoSelectFirstRow";
import { CodeSelectBox, PanelHeader, type CodeOption } from "@/shared";
import { useGridRowFocus } from "@/shared/hooks/useGridRowFocus";
import type { SysUserNames } from "@/entities/sys-user";
import { useRequestListQuery } from "../../api";
import { toRequestRow } from "../../model/map";
import type { RequestRow } from "../../model/types";
import "./styles.scss";

type MasterChange = { key: string; data: Partial<RequestRow> };

export type InvoiceListHandle = {
  /** 리본 `추가` — 새 청구서 행을 붙이고 그 키를 돌려준다 (이미 있으면 그 행) */
  addRow: (defaults: Pick<RequestRow, "rqstDeptId" | "rqstUsrId">) => string;
  /** 고른 청구서 — 편집 중인 값까지 합친 것 */
  getRow: (key: string | null) => RequestRow | null;
  /** 편집 중인 값과 저장 전 새 청구서를 버린다 */
  discard: () => void;
};

type InvoiceListProps = {
  fmDt: string;
  toDt: string;
  /** 시작일이 종료일보다 늦으면 조회하지 않는다 */
  enabled: boolean;
  selectedKey: string | null;
  /** 행 클릭 — 저장 안 한 변경이 있으면 화면이 먼저 묻는다 */
  onSelect: (row: RequestRow) => void;
  searchText?: string;
  names: SysUserNames;
  departmentOptions: CodeOption[];
  userOptions: CodeOption[];
  namesLoading?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  /** 고른 청구서 — 고치는 중인 값까지 합친 것 (상세 표의 요청부서·요청자에 쓴다) */
  onSelectedRowChange?: (row: RequestRow | null) => void;
};

/** 검색어는 화면에서 거른다 — 부서·요청자는 이름으로도 찾을 수 있게 */
function rowMatchesSearch(
  row: RequestRow,
  term: string,
  names: SysUserNames,
): boolean {
  if (!term) return true;
  return [
    row.rqstDt,
    row.rqstItmNo,
    names.departments.get(row.rqstDeptId) ?? row.rqstDeptId,
    names.users.get(row.rqstUsrId) ?? row.rqstUsrId,
  ]
    .join(" ")
    .toLowerCase()
    .includes(term);
}

/** DateBox 가 Date 로 돌려줄 때도 있어 YYYY-MM-DD 로 맞춘다 */
const toDateText = (value: unknown): string => {
  if (!value) return "";
  const parsed = dayjs(value as string | Date);
  return parsed.isValid() ? parsed.format("YYYY-MM-DD") : "";
};

/**
 * [1614] 자재청구 의뢰등록 — 청구서 목록 (마스터). 고른 청구서의 청구일자·요청부서·
 * 요청자를 이 표에서 바로 고친다 — 저장은 화면의 `저장` 하나가 상세와 함께 보낸다.
 */
export const InvoiceList = forwardRef<InvoiceListHandle, InvoiceListProps>(
  function InvoiceList(
    {
      fmDt,
      toDt,
      enabled,
      selectedKey,
      onSelect,
      searchText = "",
      names,
      departmentOptions,
      userOptions,
      namesLoading,
      onDirtyChange,
      onSelectedRowChange,
    },
    ref,
  ) {
    const { gridRef, handleContextMenuPreparing } = useExportAsDocs();
    const listQuery = useRequestListQuery({ fmDt, toDt }, enabled);
    const [newRow, setNewRow] = useState<RequestRow | null>(null);
    const [changes, setChanges] = useState<MasterChange[]>([]);
    const changesRef = useRef<MasterChange[]>([]);

    const serverRows = useMemo(
      () => (listQuery.data ?? []).map(toRequestRow),
      [listQuery.data],
    );

    const rows = useMemo(() => {
      const term = searchText.trim().toLowerCase();
      const filtered = serverRows.filter((r) =>
        rowMatchesSearch(r, term, names),
      );
      return newRow ? [...filtered, newRow] : filtered;
    }, [serverRows, newRow, searchText, names]);
    // 들어오면 첫 청구서를 골라 청구 품목을 바로 보여 준다 (검수3 #69).
    // 선택 음영은 아래 focusRow 가 옮긴다
    useAutoSelectFirstRow(rows, Boolean(selectedKey), onSelect);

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

    const isDirty = Boolean(newRow) || changes.length > 0;
    useEffect(() => {
      onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const selectedRow = useMemo(() => {
      if (!selectedKey) return null;
      const base =
        newRow?.id === selectedKey
          ? newRow
          : serverRows.find((r) => r.id === selectedKey);
      if (!base) return null;
      const change = changes.find((c) => c.key === selectedKey);
      const merged = change ? { ...base, ...change.data } : base;
      return { ...merged, rqstDt: toDateText(merged.rqstDt) };
    }, [selectedKey, newRow, serverRows, changes]);
    useEffect(() => {
      onSelectedRowChange?.(selectedRow);
    }, [selectedRow, onSelectedRowChange]);

    const { focusRow, onContentReady } = useGridRowFocus<RequestRow>(gridRef);
    /** 이 행이 골라지면 열 칸 — 추가한 행의 날짜, 다른 청구서에서 누른 칸 */
    const editOnSelectRef = useRef<{ key: string; column?: string } | undefined>(
      undefined,
    );
    useEffect(() => {
      // 선택은 prop(selectedRowKeys) 대신 행이 그려진 뒤 selectRows 로 옮긴다 —
      // 추가한 행은 prop 으로 주면 그리드가 키를 미리 '선택됨' 으로 적어 두고
      // 실제로는 고르지 않아 이전 행에 음영이 남았다 (devextreme-select-added-row)
      // 추가한 행이면 첫 입력 칸(날짜)도 연다
      const pending = editOnSelectRef.current;
      const edit = pending && pending.key === selectedKey ? pending.column : undefined;
      if (edit !== undefined) editOnSelectRef.current = undefined;
      if (selectedKey) focusRow(selectedKey, { select: true, edit });
      else gridRef.current?.instance()?.clearSelection();
    }, [selectedKey, listQuery.data, focusRow, gridRef]);

    /*
     * 칸 그리기는 렌더마다 새로 만들지 않는다 — 고칠 때마다 다시 렌더되는데(변경
     * 목록·고른 청구서를 화면에 알린다) 새 함수를 넘기면 DevExtreme 가 표를 다시
     * 그려 방금 연 입력 칸이 포커스를 잃는다 (청구 품목 내역과 같은 이유)
     */
    const renderDepartment = useCallback(
      ({ value }: ColumnCellTemplateData<RequestRow>) => (
        <span>{names.departments.get(String(value ?? "")) ?? value}</span>
      ),
      [names],
    );
    const renderUser = useCallback(
      ({ value }: ColumnCellTemplateData<RequestRow>) => (
        <span>{names.users.get(String(value ?? "")) ?? value}</span>
      ),
      [names],
    );
    const renderDepartmentEditor = useCallback(
      (cell: ColumnEditCellTemplateData<RequestRow>) => (
        <CodeSelectBox
          data={departmentOptions}
          value={String(cell.value ?? "")}
          onChange={(v) => {
            cell.setValue(v);
            cell.component.closeEditCell();
          }}
          loading={namesLoading}
          autoOpen
        />
      ),
      [departmentOptions, namesLoading],
    );
    // 요청자는 고른 요청부서의 사람 중에서 고른다 — 예전에는 부서와 상관없이 모든
    // 사람이 나왔다 (검수3 #43). 부서가 비어 있으면 모두 보인다
    const usersOfDepartment = useCallback(
      (deptId: string) =>
        deptId
          ? userOptions.filter(
              (o) => names.userDepartment.get(o.value) === deptId,
            )
          : userOptions,
      [userOptions, names],
    );
    const renderUserEditor = useCallback(
      (cell: ColumnEditCellTemplateData<RequestRow>) => (
        <CodeSelectBox
          data={usersOfDepartment(String(cell.data?.rqstDeptId ?? ""))}
          value={String(cell.value ?? "")}
          onChange={(v) => {
            cell.setValue(v);
            cell.component.closeEditCell();
          }}
          loading={namesLoading}
          autoOpen
        />
      ),
      [usersOfDepartment, namesLoading],
    );
    // 요청부서를 바꾸면 그 부서 사람이 아닌 요청자는 비운다 — 새 부서에서 다시 고른다
    const setDepartment = useCallback(
      (newData: Partial<RequestRow>, value: unknown, row: RequestRow) => {
        const deptId = String(value ?? "");
        newData.rqstDeptId = deptId;
        if (row.rqstUsrId && names.userDepartment.get(row.rqstUsrId) !== deptId) {
          newData.rqstUsrId = "";
        }
      },
      [names],
    );
    // 요청자를 바꾸면 요청부서를 그 사람의 소속 부서로 맞춘다 (바꿀 수 있다)
    const setUser = useCallback(
      (newData: Partial<RequestRow>, value: unknown) => {
        const usrId = String(value ?? "");
        newData.rqstUsrId = usrId;
        const deptId = names.userDepartment.get(usrId);
        if (deptId) newData.rqstDeptId = deptId;
      },
      [names],
    );

    const setPending = (next: MasterChange[]) => {
      changesRef.current = next;
      setChanges(next);
    };

    useImperativeHandle(ref, () => ({
      addRow: (defaults) => {
        if (newRow) return newRow.id;
        const row: RequestRow = {
          id: `new::${Date.now()}`,
          isNew: true,
          turn: "",
          rqstItmNo: "",
          rqstDt: dayjs().format("YYYY-MM-DD"),
          ...defaults,
        };
        setNewRow(row);
        editOnSelectRef.current = { key: row.id, column: "rqstDt" };
        return row.id;
      },
      getRow: (key) => {
        if (!key) return null;
        // 편집 중인 칸의 값도 changes 에 넣는다
        gridRef.current?.instance()?.closeEditCell();
        const raw = (gridRef.current?.instance()?.option("editing.changes") ??
          []) as Array<{ key: unknown; type: string; data: unknown }>;
        const pending = raw.length
          ? raw
              .filter((c) => c.type === "update")
              .map((c) => ({
                key: String(c.key),
                data: (c.data ?? {}) as Partial<RequestRow>,
              }))
          : changesRef.current;
        const base =
          newRow?.id === key ? newRow : serverRows.find((r) => r.id === key);
        if (!base) return null;
        const change = pending.find((c) => c.key === key);
        const merged = change ? { ...base, ...change.data } : base;
        return { ...merged, rqstDt: toDateText(merged.rqstDt) };
      },
      discard: () => {
        gridRef.current?.instance()?.cancelEditData();
        setPending([]);
        setNewRow(null);
      },
    }));

    return (
      <div className="invoice-list panel">
        {/* 리스트 헤더 — 마스터 리스트: 제목 | 전체 N건 + 인쇄 */}
        <PanelHeader title="청구서 목록" count={rows.length} />
        <DataGrid
          // 높이를 준다 — 없으면 행 높이만큼만 차지해 가로 스크롤바가 마지막 행 밑에 붙었다 (비어 있을 때만 패널을 채웠다)
          height="100%"
          className="invoice-list__grid"
          ref={gridRef}
          keyExpr="id"
          dataSource={rows}
          onContentReady={onContentReady}
          showBorders
          showColumnHeaders
          showColumnLines
          showRowLines
          allowColumnResizing
          // batch 편집이 클릭을 셀 편집으로 먹어 그리드 선택이 잡히지 않는다 —
          // 클릭한 행을 그대로 화면에 알린다 (기타입고와 같은 처리)
          onRowClick={(e) => {
            const row = e.data as RequestRow | undefined;
            if (e.rowType !== "data" || !row?.id) return;
            // 고치지 않는 칸을 눌러 고른 경우 — 앞서 누른 칸을 열려던 것은 버린다
            editOnSelectRef.current = undefined;
            onSelect(row);
          }}
          // 고른 청구서만 고친다 — 저장은 청구서 하나씩이라 다른 행의 변경은
          // 함께 보낼 수 없다. 다른 청구서의 칸(날짜 · 요청부서 · 요청자)을 누르면
          // 편집은 막되 그 청구서를 고르고, 골라진 뒤 누른 칸을 연다 — 예전에는
          // 편집만 막혀 onRowClick 도 오지 않아 행이 골라지지 않았다 (검수3 #46)
          onEditingStart={(e) => {
            if (String(e.key) === selectedKey) return;
            e.cancel = true;
            const row = e.data as RequestRow | undefined;
            if (!row?.id) return;
            editOnSelectRef.current = { key: row.id, column: e.column?.dataField };
            onSelect(row);
          }}
          onContextMenuPreparing={handleContextMenuPreparing}
          onOptionChanged={(e: { fullName?: string; value?: unknown }) => {
            if (e.fullName !== "editing.changes") return;
            const list = Array.isArray(e.value) ? e.value : [];
            setPending(
              (list as Array<{ key: unknown; type: string; data: unknown }>)
                .filter((c) => c.type === "update")
                .map((c) => ({
                  key: String(c.key),
                  data: (c.data ?? {}) as Partial<RequestRow>,
                })),
            );
          }}
        >
          <Selection mode="single" />
          <Editing
            mode="batch"
            allowAdding={false}
            allowDeleting={false}
            allowUpdating
            startEditAction="click"
          />
          <Column
            caption="순번"
            dataField="turn"
            alignment="center"
            width={80}
            allowEditing={false}
          />
          <Column
            caption="날짜*"
            dataField="rqstDt"
            alignment="center"
            dataType="date"
            format="yyyy-MM-dd"
          />
          {/* 청구번호는 저장할 때 서버가 매긴다 */}
          <Column
            caption="청구서번호"
            dataField="rqstItmNo"
            alignment="center"
            allowEditing={false}
          />
          <Column
            caption="요청부서*"
            dataField="rqstDeptId"
            alignment="center"
            setCellValue={setDepartment}
            cellRender={renderDepartment}
            editCellRender={renderDepartmentEditor}
          />
          <Column
            caption="요청자*"
            dataField="rqstUsrId"
            alignment="center"
            setCellValue={setUser}
            cellRender={renderUser}
            editCellRender={renderUserEditor}
          />
        </DataGrid>
      </div>
    );
  },
);
