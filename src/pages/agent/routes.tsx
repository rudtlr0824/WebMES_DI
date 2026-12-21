import { lazy } from "react";
import type { RouteObject } from "react-router";

const AgentPage = lazy(() =>
  import("./Page").then((module) => ({ default: module.AgentPage })),
);

/** 에이전트(AI 챗봇) — VER.4 시안 `LLM` (7204:73823 · 7204:73963 · 7204:74142) */
export const agentRoutes: RouteObject = {
  path: "agent",
  element: <AgentPage />,
};
