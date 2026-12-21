import type { AgentTable } from "../model/types";

/** 칸 값 — 숫자는 쉼표, 빈 값은 빈칸 */
const formatCell = (value: unknown) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return value.toLocaleString("ko-KR", { maximumFractionDigits: 4 });
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

/**
 * 답변에 딸린 조회 결과 (명세 7: columns · rows). 마크다운 표와 같은 모양으로 그리고,
 * 넓으면 표 안에서 가로로 스크롤한다.
 */
export const ResultTable = ({ table }: { table: AgentTable }) => (
  <div className="agent-markdown agent-result">
    <table>
      <thead>
        <tr>
          {table.columns.map((column, index) => (
            <th key={index}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {table.columns.map((_, index) => (
              <td key={index}>{formatCell(row[index])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
