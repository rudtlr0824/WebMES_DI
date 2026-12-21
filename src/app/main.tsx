import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.scss";
// DevExtreme 전역 기본값 (컬럼 이동 등) — App 이전에 로드되어야 한다
import "./devextreme-defaults";
import { registerPrintZoom, registerStaleChunkReload } from "@/shared/lib";
import App from "./App.tsx";

// 인쇄 시 그리드를 A4 폭에 맞춘다 — 리스트별 인쇄와 리본 인쇄 모두에 걸린다
registerPrintZoom();

// 배포로 지워진 옛 청크를 부르다 실패하면 새로고침해 새 빌드를 받는다
registerStaleChunkReload();


// TODO DevExtreme license overlay (`<dx-license>…`) can render as a visible element at the top of <body> and break layout. Proper fix is to configure a valid license key; until then we hide the element to prevent UI disruption.
// ================= Start of the code to hide the DevExtreme license overlay =================
function hideDxLicenseOverlay() {
  const hideEl = (el: Element | null) => {
    if (!el) return;
    const htmlEl = el as HTMLElement;
    htmlEl.style.setProperty("display", "none", "important");
    htmlEl.style.setProperty("visibility", "hidden", "important");
    htmlEl.style.setProperty("pointer-events", "none", "important");
  };

  // DevExtreme can render as a custom element…
  hideEl(document.querySelector("dx-license"));

  // …or as a plain div with inline styles (e.g. fixed + z-index).
  const suspects = Array.from(document.body?.children ?? []).filter((n) => {
    if (!(n instanceof HTMLElement)) return false;
    const s = n.getAttribute("style") || "";
    return s.includes("position: fixed") && s.includes("z-index: 1500");
  });
  suspects.forEach(hideEl);
}

// Ensure it runs after initial DOM paint and also if injected later.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", hideDxLicenseOverlay, {
    once: true,
  });
} else {
  hideDxLicenseOverlay();
}

new MutationObserver(() => hideDxLicenseOverlay()).observe(document.documentElement, {
  childList: true,
  subtree: true,
});
// ================= End of the code to hide the DevExtreme license overlay =================
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);


// http://localhost:8880/basic-code-management/mold-code-management
