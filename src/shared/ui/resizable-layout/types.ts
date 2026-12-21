import type { ReactNode } from "react";

export type ResizableLayoutProps = {
  first: ReactNode;
  second: ReactNode;
  axis?: "x" | "y";
  initialRatio?: number;
  /**
   * 첫 칸의 처음 크기(px) — 주면 `initialRatio` 대신 쓴다. 내용이 정해진 높이를
   * 갖는 폼(구매발주등록 발주 정보)을 잘리지 않게 다 보여 줄 때
   */
  initialFirstSize?: number;
  /**
   * 첫 칸을 이 크기(px)로 묶어 두고 스플리터를 멈춘다. 접은 폼처럼 잠깐 작아져야
   * 할 때 쓴다 — 풀면 사용자가 끌어 둔 위치로 돌아간다. 칸은 다시 그리지 않아
   * 안의 상태(편집 중인 표)가 그대로다
   */
  lockFirstSize?: number;
  minFirstSize?: number;
  minSecondSize?: number;
  splitterSize?: number;
  className?: string;
};
