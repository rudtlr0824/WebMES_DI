import { isAxiosError } from "axios";
import { apiClient } from "./base";

/** 받은 파일을 브라우저 저장으로 넘긴다 */
function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * 로그인이 필요한 파일을 내려받는다.
 *
 * `<a href>` 로는 JWT 를 붙일 수 없어 apiClient 로 blob 을 받은 뒤 저장한다
 * (공지사항·개발요청 첨부파일 `GET …/{ntc_no}/download`, B7 2026-10-09).
 * 파일 이름은 상세조회의 `fileNm` 을 쓴다.
 */
export async function downloadApiFile(path: string, fileName: string) {
  try {
    const response = await apiClient.get<Blob>(path, { responseType: "blob" });
    saveBlob(response.data, fileName);
  } catch (error) {
    // blob 으로 받으면 오류 본문({detail})도 blob 이다 — 서버 안내 문구를
    // extractApiErrorMessage 가 읽을 수 있게 JSON 으로 되돌린다
    const data = isAxiosError(error) ? error.response?.data : undefined;
    if (isAxiosError(error) && error.response && data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await data.text());
      } catch {
        // JSON 이 아니면 그대로 둔다 — 화면 문구가 대신 나간다
      }
    }
    throw error;
  }
}
