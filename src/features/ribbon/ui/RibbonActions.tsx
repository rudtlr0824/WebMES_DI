import "./ribbon.scss";
import { useEffect, useRef, useState } from "react";
import { useRibbon } from "../model/useRibbon";
import type { RibbonKey } from "../model/types";
import addIcon from "./icons/add.png";
import deleteIcon from "./icons/delete.png";
import rowAddIcon from "./icons/rowAdd.svg";
import rowDeleteIcon from "./icons/rowDelete.svg";
import editIcon from "./icons/edit.png";
import printIcon from "./icons/print.svg";
import saveIcon from "./icons/save.svg";

/**
 * 버튼 종류별 기본 아이콘/라벨 (UI GUIDE 03. Ribbon).
 * 아이콘은 디자이너가 Figma 에서 내보낸 원본 에셋(24×24 SVG).
 * add/delete/edit 은 아직 SVG 미제공 — UI GUIDE PDF 원본 48px PNG 사용.
 */
const RIBBON_META: Record<
  Exclude<RibbonKey, "custom">,
  { label: string; icon: string }
> = {
  add: { label: "추가", icon: addIcon },
  delete: { label: "삭제", icon: deleteIcon },
  rowAdd: { label: "행추가", icon: rowAddIcon },
  rowDelete: { label: "행삭제", icon: rowDeleteIcon },
  edit: { label: "수정", icon: editIcon },
  print: { label: "인쇄", icon: printIcon },
  save: { label: "저장", icon: saveIcon },
};

/**
 * 공통 리본 버튼 영역 — 현재 화면이 등록한 버튼을 리본 우측에 렌더링한다.
 * 등록된 버튼이 없으면 아무것도 그리지 않는다(미이전 화면).
 *
 * 버튼에 `menu` 가 있으면 클릭 시 바로 실행하지 않고 대상 선택 드롭다운을 연다.
 * (예: [1802] 도면관리 — 디테일 리스트가 2개일 때 행추가 대상 선택)
 */
export const RibbonActions = () => {
  const buttons = useRibbon((s) => s.buttons);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // 바깥 클릭 시 드롭다운 닫기
  useEffect(() => {
    if (!openKey) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenKey(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [openKey]);

  const visible = buttons.filter((b) => !b.hidden);
  if (visible.length === 0) return null;

  return (
    <div className="ribbon-actions" ref={rootRef}>
      {visible.map((b, index) => {
        // 화면 고유 버튼은 아이콘 없이 텍스트만 그린다
        const meta = b.key === "custom" ? null : RIBBON_META[b.key];
        const isCustom = meta === null;
        const buttonId = b.id ?? b.key;
        const menu = b.menu?.length ? b.menu : null;
        const isOpen = openKey === buttonId;
        // 화면 고유 버튼과 기본 버튼은 서로 다른 그룹 — 경계에서 간격을 벌린다
        const startsGroup =
          index > 0 && (visible[index - 1].key === "custom") !== isCustom;

        return (
          <div
            className={[
              "ribbon-actions__item",
              isCustom ? "ribbon-actions__item--custom" : "",
              startsGroup ? "ribbon-actions__item--group-start" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            key={buttonId}
          >
            <button
              type="button"
              className={[
                "ribbon-actions__btn",
                meta ? "" : "ribbon-actions__btn--text",
                !meta && b.wide ? "ribbon-actions__btn--text-wide" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() =>
                menu ? setOpenKey(isOpen ? null : buttonId) : b.onClick()
              }
              disabled={b.disabled}
              aria-haspopup={menu ? "menu" : undefined}
              aria-expanded={menu ? isOpen : undefined}
            >
              {meta && (
                <img
                  className="ribbon-actions__icon"
                  src={meta.icon}
                  alt=""
                  aria-hidden
                  draggable={false}
                />
              )}
              <span className="ribbon-actions__label">
                {b.label ?? meta?.label}
              </span>
            </button>

            {menu && isOpen && (
              <div className="ribbon-actions__menu" role="menu">
                {menu.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    className="ribbon-actions__menu-item"
                    onClick={() => {
                      item.onClick();
                      setOpenKey(null);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
