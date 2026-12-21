/**
 * VER.3 팝업 크기 규칙 — 유진선 2026-10-13 답변.
 * 시안 크기(402×204 · 1523×714)를 기준 크기로 쓰고, 화면 가운데에 두되 상하좌우 최소 24 를
 * 남긴다. 화면보다 크면 팝업 크기를 이 한도로 줄이고 안에서 스크롤한다 (글자·컴포넌트 크기는 그대로).
 */
export const POPUP_MAX_WIDTH = "calc(100vw - 48px)";
export const POPUP_MAX_HEIGHT = "calc(100vh - 48px)";
