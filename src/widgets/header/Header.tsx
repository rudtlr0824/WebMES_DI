import "./header.scss";
import { useState, useRef, useEffect } from "react";
import { useAuthStore, useLogout } from "@/entities/auth";
import { ArrowDown16Icon } from "@/shared/assets/images/icons";
import { homeSidebarData, useSidebarTabs } from "@/widgets/sidebar/model";

export const downloads: string[] = [
  "Download Trial For Visual Studio",
  "Download Trial For All Platforms",
  "Package Managers",
];

export const Header = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const { onSidebarItemSelect } = useSidebarTabs();
  const fullName = `${user?.usrLstNm ?? ""}${user?.usrN1stNm ?? ""}`.trim();
  const displayName =
    fullName || user?.usrNm?.trim() || user?.usrN1stNm?.trim() || user?.usrId?.trim() || "사용자";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  return (
    <div className="header">
      {/* 프로젝트명 — 2026-08-04 에스와이코리아 → 정우유압, 2026-10-07 → MES.
          누르면 홈으로 — 탭 바의 홈 버튼과 같다 (유진선 2026-10-26) */}
      <h2 className="header__heading">
        <button
          type="button"
          className="header__home"
          onClick={() => onSidebarItemSelect(homeSidebarData[0])}
        >
          MES
        </button>
      </h2>
      <div className="header__dropdown" ref={ref}>
        <button
          type="button"
          className="header__dropdown-trigger"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <span className="dropdown__text">{displayName}</span>
          <ArrowDown16Icon width={16} height={16} />
        </button>
        {open && (
          <div className="header__dropdown-menu">
            <button
              type="button"
              className="header__dropdown-item"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              로그아웃
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
