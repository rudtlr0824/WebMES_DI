import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import DataGrid from "devextreme/ui/data_grid";
import TreeList from "devextreme/ui/tree_list";
import {
  PanelPrintIcon,
  PanelSearchIcon,
} from "@/shared/assets/images/icons";
import { printElement } from "@/shared/lib/print-element";

/**
 * 헤더와 같은 리스트에 있는 그리드(DataGrid / TreeList) 를 찾는다.
 * 헤더의 부모부터 올라가며 그리드를 품은 첫 조상을 쓴다.
 */
function findListWidget(header: HTMLElement | null) {
  let scope = header?.parentElement ?? null;
  while (scope) {
    const el = scope.querySelector<HTMLElement>(
      ".dx-datagrid, .dx-treelist",
    );
    if (el && !header?.contains(el)) {
      const root = el.closest<HTMLElement>(".dx-widget") ?? el;
      return (DataGrid.getInstance(root) ?? TreeList.getInstance(root)) as
        | DataGrid
        | TreeList
        | undefined;
    }
    scope = scope.parentElement;
  }
  return undefined;
}

export type PanelHeaderProps = {
  title: ReactNode;
  count?: ReactNode;
  /** 제목과 건수 사이 `|`. 건수가 있으면 기본으로 나온다 (시안 6227:69054) */
  showDivider?: boolean;
  /**
   * 건수 뒤에 `|` 로 이어 붙이는 글 — 아래 목록이 어느 행의 것인지 보인다
   * (시안 [1305] 7281:110373: `수금이력 | 전체 3건 | SO-202410-001 | (주)코스모`).
   * 글씨는 건수와 같다
   */
  meta?: ReactNode[];
  className?: string;
  infoClassName?: string;
  children?: ReactNode;
  /**
   * 인쇄 아이콘 숨기기. 기본은 표시
   * (유진선 2026-08-07: "'인쇄' 버튼은 모든 화면에 있습니다").
   */
  printable?: boolean;
  /**
   * 인쇄 동작을 직접 지정할 때만 쓴다. 기본 동작은 이 헤더가 속한 리스트
   * (가장 가까운 `.panel`) 만 인쇄하는 것 — 리본의 인쇄는 화면 전체,
   * 리스트 헤더의 인쇄는 해당 리스트 (유진선 2026-08-07).
   */
  onPrint?: () => void;
  /**
   * 리스트 헤더 검색 — 주면 인쇄 아이콘 왼쪽에 돋보기 아이콘이 나온다(주로 디테일
   * 리스트). 누르면 그 자리에 140×24 검색칸이 열린다 — 시안 `Component 2`
   * (4777:96968) 의 기본은 아이콘(VER.3 화면 17곳)이고, 칸은 [1004] 6174:56123
   * 한 곳에만 그린 "연 상태" 다 (디자이너 2026-10-16: "아이콘만 두고 누르면 칸").
   * 입력하면 같은 리스트의 그리드를 바로 거른다(searchByText). 칸을 비우면
   * 원래 목록으로 돌아온다. 예전처럼 그리드 위에 검색 줄을 따로 펼치지
   * 않으므로 이 콜백은 호출하지 않는다 — 기존 화면 호환용으로만 남긴다.
   */
  onSearch?: () => void;
  /** @deprecated 검색칸이 헤더에 항상 보이므로 쓰지 않는다 */
  searchActive?: boolean;
};

export const PanelHeader = ({
  title,
  count,
  showDivider = count !== undefined,
  meta,
  className,
  infoClassName,
  children,
  printable = true,
  onPrint,
  onSearch,
}: PanelHeaderProps) => {
  const headerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");
  // 검색칸을 열었는지 — 글자가 있으면 닫지 않는다 (거른 상태가 보이게)
  const [searchOpen, setSearchOpen] = useState(false);
  const showSearchInput = searchOpen || searchText !== "";

  const handleSearchChange = (value: string) => {
    setSearchText(value);
    findListWidget(headerRef.current)?.searchByText(value);
  };

  // 아이콘을 눌러 연 칸에는 바로 입력할 수 있게 커서를 둔다
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  // 헤더가 속한 리스트만 인쇄한다. 패널로 감싸지 않은 화면은 헤더의 부모를
  // 대상으로 삼고, 그마저 없으면 화면 전체 인쇄로 돌아간다
  const handlePrint = () => {
    if (onPrint) {
      onPrint();
      return;
    }
    const header = headerRef.current;
    printElement(
      header?.closest<HTMLElement>(".panel") ?? header?.parentElement,
    );
  };

  return (
    <div
      ref={headerRef}
      className={["panel__header", className].filter(Boolean).join(" ")}
    >
      <div
        className={["panel__header-info", infoClassName]
          .filter(Boolean)
          .join(" ")}
      >
        <h4 className="panel__title">{title}</h4>
        {showDivider && (
          <span className="panel__divider" aria-hidden="true">
            |
          </span>
        )}
        {count !== undefined && (
          <p className="panel__count">
            <span>전체</span>
            <span>{count}</span>
            <span>건</span>
          </p>
        )}
        {meta?.map((item, index) => (
          <Fragment key={index}>
            <span className="panel__divider" aria-hidden="true">
              |
            </span>
            <span className="panel__count">{item}</span>
          </Fragment>
        ))}
      </div>
      {(onSearch || printable || children) && (
        <div className="panel__header-actions">
          {children}
          {onSearch &&
            (showSearchInput ? (
              <label className="panel__header-search">
                <input
                  ref={searchInputRef}
                  type="text"
                  className="panel__header-search-input"
                  value={searchText}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  // 비운 채로 다른 곳을 누르면 다시 아이콘으로 접는다
                  onBlur={() => {
                    if (!searchText) setSearchOpen(false);
                  }}
                  // Esc 는 검색을 지우고 접는다 — 목록도 원래대로 돌아온다
                  onKeyDown={(e) => {
                    if (e.key !== "Escape") return;
                    handleSearchChange("");
                    setSearchOpen(false);
                  }}
                  aria-label="검색"
                />
                <PanelSearchIcon
                  className="panel__header-search-icon"
                  aria-hidden
                />
              </label>
            ) : (
              <button
                type="button"
                className="panel__header-icon-btn"
                onClick={() => setSearchOpen(true)}
                title="검색"
                aria-label="검색"
              >
                <PanelSearchIcon />
              </button>
            ))}
          {printable && (
            <button
              type="button"
              className="panel__header-icon-btn"
              onClick={handlePrint}
              title="인쇄"
              aria-label="인쇄"
            >
              <PanelPrintIcon />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
