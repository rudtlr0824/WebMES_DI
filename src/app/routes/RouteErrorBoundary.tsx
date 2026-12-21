import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router";

function getErrorMessage(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return error.statusText || "요청 처리 중 오류가 발생했습니다.";
  }
  if (error instanceof Error) return error.message;
  return "알 수 없는 오류가 발생했습니다.";
}

export function RouteErrorBoundary() {
  const navigate = useNavigate();
  const error = useRouteError();
  const message = getErrorMessage(error);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px",
        background: "#f8fafc",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "560px",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          background: "#fff",
          padding: "20px",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "20px", lineHeight: 1.4 }}>
          페이지를 표시할 수 없습니다.
        </h2>
        <p style={{ margin: "10px 0 0", color: "#475569" }}>{message}</p>
        <div
          style={{
            marginTop: "16px",
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "8px 12px",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            다시 시도
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "8px 12px",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            뒤로 가기
          </button>
        </div>
      </div>
    </div>
  );
}
