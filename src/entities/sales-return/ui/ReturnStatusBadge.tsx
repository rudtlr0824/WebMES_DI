import { RETURN_STATUS, isReturnStatus } from "../model/status";
import "./styles.scss";

/** 반품 상태 칩 — 66×20 · r4 · 여백 2/12 · SemiBold 12 (시안 [1303] 7347:44220) */
export const ReturnStatusBadge = ({
  status,
  name,
}: {
  status: string | null | undefined;
  /** 서버 상태 이름 (없으면 코드의 기본 이름) */
  name?: string | null;
}) => {
  if (!status) return null;
  const known = isReturnStatus(status) ? RETURN_STATUS[status] : null;
  return (
    <span className={`return-status-badge return-status-badge--${known?.tone ?? "other"}`}>
      {name || known?.label || status}
    </span>
  );
};
