import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import DropDownBox from "devextreme-react/drop-down-box";
import type { DropDownBoxRef } from "devextreme-react/drop-down-box";
import type { DropDownBoxTypes } from "devextreme-react/drop-down-box";
import {
  DataGrid,
  Column,
  Selection,
  SearchPanel,
  Scrolling,
  Paging,
} from "devextreme-react/data-grid";
import type { DataGridTypes } from "devextreme-react/data-grid";
import type { CodeOption } from "@/shared/utils/code-options";

/**
 * A안 콤보박스 — 드롭다운을 "코드 / 코드명" 헤더가 있는 2컬럼 목록으로 표시한다.
 * ([공통] 화면 수정사항 / 정우현 수석 확답 2026.07.24: A안으로 진행,
 *  그리드 셀 콤보 포함, 검색은 코드·코드명 모두)
 *
 * - 닫힌 입력창: 코드명(label) 표시 — 표기 규칙은 formatCodeLabel 을 따름
 * - 열린 목록: 헤더(코드 / 코드명) + 2컬럼, 코드·코드명 동시 검색
 * - 옵션에 `spec`(예: 품목의 규격)이 있으면 컬럼이 하나 더 붙어
 *   코드 / 품명 / 규격 3컬럼이 된다 (BOM등록 2026-09-28)
 * - 품번 콤보는 `분류` · `단위` 도 따로 컬럼으로 붙는다 — 옵션에 `group` · `unit`
 *   이 있을 때만 (검수3 #70)
 *
 * 코드가 없는 옵션(전체/제품 필터 등)은 이 컴포넌트 대상이 아니며
 * 상위 Select 가 기존 SelectBox 로 렌더링한다.
 *
 * 목록 크기 — 김연식 2026-09-16: "높이를 줄여주세요. 너비가 왜 넓어지는지 확인
 * 바랍니다".
 *
 * 높이: 예전에는 행이 두어 개뿐이어도 264px 를 그대로 잡아 목록 대부분이 빈
 * 공백이었다. 이제 그려진 목록을 재서 그 높이에 맞추고 최대치에서만 스크롤한다.
 * 한 번 px 를 적어 두는 방식으로 했다가 실제 값(행 40px, 검색창 59px)과 달라
 * 마지막 행이 잘렸으므로(BOM등록 분류의 `반제품`), 숫자를 적지 않고 잰다.
 *
 * 너비: 예전에는 `minWidth: 320` 이 깔려 있어, 폭이 좁은 조회 조건 칸에서도
 * 목록만 320px 로 벌어졌다. 이제 입력창 폭을 바닥으로 삼고 (두 컬럼이
 * 들어가야 하니 최소 한도는 둔다) 위로는 한도를 둬서 긴 코드명이 목록을
 * 끝없이 늘리지 못하게 한다.
 */

/** 이보다 길어지면 스크롤 */
const MAX_GRID_HEIGHT = 264;
/** 두 컬럼(코드 + 코드명)이 겨우 들어가는 폭 */
const MIN_DROPDOWN_WIDTH = 240;
/** 긴 코드명이 목록을 끝없이 늘리지 않도록 */
const MAX_DROPDOWN_WIDTH = 440;
/** 규격 컬럼이 붙는 목록은 세 컬럼이므로 그만큼 넓힌다 */
const MAX_DROPDOWN_WIDTH_WITH_SPEC = 560;
/** 분류 · 단위가 더 붙으면 한 컬럼마다 이만큼 더 넓힌다 */
const EXTRA_ITEM_COLUMN_WIDTH = 90;
/**
 * 품번 목록(코드 · 품명 · 규격)의 바닥 폭 — 320 에 분류를 더한 410 에서는 품명이
 * `프론트 브라…` 로 잘렸다 (2026-11-05 확인). 분류 · 단위는 이 위에 더한다
 */
const MIN_ITEM_DROPDOWN_WIDTH = 430;
/** 품번 목록의 `코드` 컬럼 폭 */
const ITEM_CODE_WIDTH = 150;

/**
 * 마지막으로 잰 값 — 검색창+헤더(chrome)와 행 하나의 높이.
 * 처음 그릴 때부터 맞는 높이로 열기 위한 것이고, 스타일이 바뀌면 다음 측정에서
 * 저절로 갱신된다. 아직 한 번도 재지 않았다면 최대치로 열어 둔다 — 넉넉한 쪽이
 * 잘리는 쪽보다 낫다.
 */
let measuredGrid: { chrome: number; row: number } | null = null;

/** 열기 직전의 어림값 — 실제 높이는 onContentReady 에서 재서 맞춘다 */
function estimateGridHeight(rowCount: number): number {
  if (!measuredGrid) return MAX_GRID_HEIGHT;
  // 비어 있으면 "코드가 없습니다." 문구 자리로 두 줄쯤 남긴다
  const body = (rowCount > 0 ? rowCount : 2) * measuredGrid.row;
  return Math.min(Math.ceil(measuredGrid.chrome + body), MAX_GRID_HEIGHT);
}

/**
 * 목록 컬럼을 바꿔 그릴 때 한 칸 — 옵션 객체의 `dataField` 값을 보여 준다.
 * 기본 `코드 / 코드명` 으로 모자란 목록에서만 쓴다 (예: [1603] 작업지시 7 컬럼).
 */
export type CodeSelectColumn = {
  dataField: string;
  caption: string;
  width?: number;
  alignment?: "left" | "center" | "right";
};

/** 부모가 이 칸으로 커서를 옮기거나 목록을 펼칠 때 쓴다 (예: [1502] 날짜 → 수주번호) */
export type CodeSelectBoxHandle = {
  focus: () => void;
  /** 목록을 펼친다 — 고를 준비가 끝났음을 눈으로 보여 줘야 할 때 */
  open: () => void;
};

export type CodeSelectBoxProps = {
  className?: string;
  name?: string;
  placeholder?: string;
  data: CodeOption[];
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /**
   * 닫힌 입력창 표기 — 목록은 항상 코드+코드명이지만 닫힌 칸은 화면마다 다르다
   * (정우현 2026-07-24: "닫힌 입력창은 주로 코드명, 화면마다 다름").
   * "name"(기본) = 코드명 / "code" = 코드 (예: 자주검사 품번 컬럼)
   */
  closedDisplay?: "name" | "code";
  /**
   * 마운트 시 목록을 바로 펼친다 — 그리드 셀 편집기용.
   * 셀 편집기는 "편집을 시작했다" = "고르겠다" 이므로, 편집 진입 후 목록을
   * 열기 위해 한 번 더 클릭하게 두지 않는다 (2026-07-30 요청: 3~4번 눌러야 떴음).
   */
  autoOpen?: boolean;
  /**
   * `코드` 컬럼 폭 — 기본 120 (품번 목록은 150). 코드가 길어 잘리는 목록에서만 넓힌다
   * (예: [1603] 생산불출의 `작업지시번호 / 순번`).
   */
  codeWidth?: number;
  /**
   * 목록 컬럼 — 넘기면 기본 `코드 / 코드명(/ 규격)` 대신 이 컬럼들을 그린다.
   * 옵션 객체에 각 `dataField` 값이 들어 있어야 한다. 검색은 보이는 컬럼 모두에서 된다.
   */
  columns?: CodeSelectColumn[];
  /** 목록 폭 — 컬럼이 많아 기본 한도(440)에 들어가지 않는 목록에서만 준다 */
  dropDownWidth?: number;
  /**
   * 닫힌 칸에 X(지우기) 버튼을 둔다 — 지우면 `onChange("")`.
   * 조회 조건처럼 "아무것도 고르지 않은" 상태로 되돌려야 하는 칸에서만 켠다
   * (소요량 전개 수주번호, 백엔드 C1 2026-10-09)
   */
  clearable?: boolean;
};

export const CodeSelectBox = forwardRef<
  CodeSelectBoxHandle,
  CodeSelectBoxProps
>(function CodeSelectBox(
  {
    className,
    name,
    placeholder,
    data,
    value,
    onChange,
    onBlur,
    disabled,
    loading,
    closedDisplay = "name",
    autoOpen = false,
    codeWidth,
    clearable = false,
    columns,
    dropDownWidth,
  },
  ref,
) {
  const [opened, setOpened] = useState(autoOpen);
  const boxRef = useRef<DropDownBoxRef>(null);
  /** 닫힌 입력창의 실제 폭 — 목록이 그보다 좁아 보이지 않게 바닥으로 쓴다 */
  const [anchorWidth, setAnchorWidth] = useState(0);

  const measureAnchor = useCallback(() => {
    const el = boxRef.current?.instance()?.element();
    const width = el?.getBoundingClientRect().width ?? 0;
    setAnchorWidth(width > 0 ? Math.round(width) : 0);
  }, []);

  /** 목록 높이 — 그려진 뒤 실제 크기로 맞춘다 (handleGridContentReady) */
  const [gridHeight, setGridHeight] = useState(() =>
    estimateGridHeight(data.length),
  );

  /**
   * 그려진 목록을 재서 높이를 맞춘다.
   * 세 조각을 더한다: 검색창 + 코드/코드명 헤더 + 행 전체(스크롤되는 내용 높이).
   * 높이를 바꾸면 contentReady 가 다시 오므로 1px 이내면 그대로 둔다.
   */
  const handleGridContentReady = useCallback(
    (e: DataGridTypes.ContentReadyEvent<CodeOption, string>) => {
      const root = e.component.element() as HTMLElement | undefined;
      if (!root) return;
      const heightOf = (selector: string) =>
        root.querySelector(selector)?.getBoundingClientRect().height ?? 0;
      const chrome =
        heightOf(".dx-datagrid-header-panel") + heightOf(".dx-datagrid-headers");
      const scroller = root.querySelector<HTMLElement>(
        ".dx-datagrid-rowsview .dx-scrollable-container",
      );
      const body = scroller?.scrollHeight ?? 0;
      if (!chrome || !body) return;

      const next = Math.min(Math.ceil(chrome + body), MAX_GRID_HEIGHT);
      // 잘리지 않고 다 보이는 상태에서만 행 높이를 기억한다 — 스크롤이 걸린
      // 목록에서는 화면에 그려진 행 수와 내용 높이가 서로 맞지 않는다.
      // 행 수는 그려진 DOM 에서 센다 (`getVisibleRows()` 는 이 시점에 빈 배열을
      // 주는 경우가 있어 행 높이를 기억하지 못했다).
      const rowCount = root.querySelectorAll(
        ".dx-datagrid-rowsview .dx-data-row",
      ).length;
      if (rowCount > 0 && chrome + body <= MAX_GRID_HEIGHT) {
        measuredGrid = { chrome, row: body / rowCount };
      }
      setGridHeight((prev) => (Math.abs(next - prev) > 1 ? next : prev));
    },
    [],
  );

  useImperativeHandle(ref, () => ({
    focus: () => boxRef.current?.instance()?.focus(),
    open: () => {
      measureAnchor();
      setOpened(true);
    },
  }));

  // 셀 편집기처럼 마운트되자마자 펼쳐지는 경우에도 폭을 재 둔다
  useEffect(() => {
    if (autoOpen) measureAnchor();
  }, [autoOpen, measureAnchor]);

  const handleOptionChanged = useCallback(
    (e: DropDownBoxTypes.OptionChangedEvent) => {
      if (e.name === "opened") {
        if (e.value) {
          measureAnchor();
          // 다시 재기 전까지 쓸 어림값 — 지난번에 잰 행 높이를 그대로 쓴다
          setGridHeight(estimateGridHeight(gridDataRef.current.length));
        }
        setOpened(Boolean(e.value));
        // 닫힐 때 상위 폼에 blur 를 알림 (기존 SelectBox onFocusOut 대응)
        if (!e.value) onBlur?.();
      }
    },
    [onBlur, measureAnchor],
  );

  // contentRender 는 DropDownBox 가 매번 새 컨텍스트를 넘기므로 안정적인 콜백으로 유지
  const gridDataRef = useRef(data);
  gridDataRef.current = data;

  /**
   * 규격처럼 코드명과 따로 보여 줘야 하는 값이 있으면 컬럼을 하나 더 연다.
   * (BOM등록 2026-09-28: `품명 / 규격` 을 한 칸에 이어 붙이니 규격이 잘렸다)
   * 넘기지 않은 화면은 예전처럼 코드·코드명 두 컬럼 그대로다.
   */
  const hasSpec = data.some((o) => Boolean(o.spec));
  const hasGroup = data.some((o) => Boolean(o.group));
  const hasUnit = data.some((o) => Boolean(o.unit));
  /** 품번 콤보 — 코드명 자리를 `품명` 으로 부른다 */
  const isItemList = hasSpec || hasGroup || hasUnit;
  const extraItemWidth =
    ((hasGroup ? 1 : 0) + (hasUnit ? 1 : 0)) * EXTRA_ITEM_COLUMN_WIDTH;
  // 품번은 `110-PRD-PRS-001` 처럼 길어 120 에서 잘렸다 — 품번으로 찾는 목록이니 넓힌다
  const codeColumnWidth = codeWidth ?? (isItemList ? ITEM_CODE_WIDTH : 120);

  const renderGrid = useCallback(() => {
    return (
      <DataGrid
        className="custom__select-grid"
        dataSource={gridDataRef.current}
        keyExpr="value"
        hoverStateEnabled
        showBorders={false}
        showColumnLines
        showRowLines
        focusedRowEnabled={false}
        selectedRowKeys={value != null && value !== "" ? [value] : []}
        height={gridHeight}
        onContentReady={handleGridContentReady}
        // 목록이 비어 있을 때 DevExtreme 기본 영문 문구("No data to display") 대신.
        // 자동으로 펼쳐지는 셀 편집기에서는 서버 응답이 늦으면 이 문구가 먼저 보인다.
        noDataText={loading ? "불러오는 중..." : "코드가 없습니다."}
        onRowClick={(e) => {
          const key = (e.key as string) ?? "";
          onChange?.(key);
          setOpened(false);
        }}
      >
        <SearchPanel
          visible
          width="100%"
          highlightSearchText
          placeholder="코드 또는 코드명 검색"
        />
        {/* 기본값은 시뮬레이션 스크롤이라 스크롤바가 숨어 있고 휠도 뻑뻑하다 —
            네이티브 스크롤 + 항상 보이는 스크롤바로 맞춘다 (다른 그리드와 동일) */}
        <Scrolling mode="virtual" useNative={true} showScrollbar="always" />
        <Paging enabled={false} />
        <Selection mode="single" />
        {columns?.length ? (
          // 화면이 정한 컬럼 — 검색은 보이는 컬럼 모두에서 동작
          columns.map((column) => (
            <Column
              key={column.dataField}
              dataField={column.dataField}
              caption={column.caption}
              width={column.width}
              alignment={column.alignment ?? "center"}
              allowSorting={false}
            />
          ))
        ) : (
          <>
            {/* 분류는 맨 앞 — 품번 콤보는 모든 메뉴에서 `분류 · 코드 · 품명 · 규격 · 단위`
                순서 (검수5 2026-11-20 5번: "분류 column 을 코드 column 앞으로") */}
            {hasGroup && (
              <Column
                dataField="group"
                caption="분류"
                width={EXTRA_ITEM_COLUMN_WIDTH}
                alignment="center"
                allowSorting={false}
              />
            )}
            {/* 검색은 코드·코드명 두 컬럼 모두에서 동작 */}
            <Column
              dataField="code"
              caption="코드"
              width={codeColumnWidth}
              alignment="center"
              allowSorting={false}
            />
            <Column
              dataField="name"
              caption={isItemList ? "품명" : "코드명"}
              alignment="left"
              allowSorting={false}
            />
            {hasSpec && (
              <Column
                dataField="spec"
                caption="규격"
                alignment="left"
                allowSorting={false}
              />
            )}
            {hasUnit && (
              <Column
                dataField="unit"
                caption="단위"
                width={EXTRA_ITEM_COLUMN_WIDTH}
                alignment="center"
                allowSorting={false}
              />
            )}
          </>
        )}
      </DataGrid>
    );
    // value 변화 시 선택 하이라이트 갱신을 위해 dependency 에 포함.
    // data.length / loading 도 포함 — 열려 있는 동안 서버 응답이 도착하면
    // 목록을 다시 그려야 한다 (개수가 안 바뀌는 검색어 입력은 건드리지 않음).
  }, [
    value,
    onChange,
    data.length,
    loading,
    codeColumnWidth,
    gridHeight,
    hasSpec,
    hasGroup,
    hasUnit,
    isItemList,
    handleGridContentReady,
    columns,
  ]);

  return (
    <DropDownBox
      ref={boxRef}
      className={`custom__select-dropdown custom__select-dropdown--code ${className ?? ""}`}
      name={name}
      placeholder={loading ? "불러오는 중..." : placeholder}
      value={value}
      valueExpr="value"
      displayExpr={closedDisplay === "code" ? "code" : "label"}
      dataSource={data}
      opened={opened}
      deferRendering={false}
      // 로딩 중이라고 셀 편집기를 잠그면 autoOpen 이 열리지 못한 채 끝난다.
      // 그 경우엔 열어 두고 목록 안에서 "불러오는 중..." 을 보여준다.
      disabled={disabled || (loading && !autoOpen)}
      showClearButton={clearable}
      // 열기 버튼은 select.scss 가 그림을 꺼 둔 채 자리만 남아, X 가 칸 가운데쯤에
      // 떠 있었다 (하산 2026-11-09). X 를 두는 칸에서는 버튼을 빼 X 를 오른쪽 끝에 붙인다 —
      // 목록은 칸을 누르면 그대로 열린다 (DropDownBox openOnFieldClick)
      showDropDownButton={!clearable}
      // 사용자가 X 로 지운 경우만 알린다 — 부모가 값을 바꾼 것은 event 가 없다
      onValueChanged={
        clearable
          ? (e) => {
              if (e.event && (e.value == null || e.value === "")) onChange?.("");
            }
          : undefined
      }
      onOptionChanged={handleOptionChanged}
      dropDownOptions={{
        // 내용에 맞추되 입력창보다 좁아지지 않고, 한도 위로는 넘지 않는다.
        // 화면이 폭을 정한 목록(컬럼이 많은 목록)은 그 폭 그대로.
        // 품번 목록은 분류 · 단위 컬럼만큼 한도를 늘린다
        width: dropDownWidth ? Math.max(anchorWidth, dropDownWidth) : "auto",
        minWidth: Math.max(
          anchorWidth,
          dropDownWidth ??
            (isItemList
              ? MIN_ITEM_DROPDOWN_WIDTH + extraItemWidth
              : MIN_DROPDOWN_WIDTH),
        ),
        // 입력창이 한도보다 넓으면 한도는 입력창 폭까지 물러난다 —
        // 목록이 자기 입력창보다 좁아 보이는 게 더 어색하다
        maxWidth: Math.max(
          anchorWidth,
          dropDownWidth ??
            (isItemList
              ? MAX_DROPDOWN_WIDTH_WITH_SPEC + extraItemWidth
              : MAX_DROPDOWN_WIDTH),
        ),
        // 높이를 정해 주지 않으면 DevExtreme 이 아래쪽 남은 공간만큼 목록을
        // 줄여 버려(위로 뒤집지 않음) 화면 아래쪽 행에서는 목록이 한두 줄로
        // 잘렸다 (수주등록 물품 내역 2-test). 목록 높이를 주면 아래가 모자랄 때
        // 위로 열린다
        height: gridHeight,
        wrapperAttr: { class: "custom__select-code-popup" },
      }}
      contentRender={renderGrid}
    />
  );
});
