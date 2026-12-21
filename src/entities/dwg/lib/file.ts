/**
 * 파일 → 표준 Base64. `readAsDataURL` 은 `data:…;base64,` 머리를 붙이는데, 도면 API 는
 * 머리가 붙은 문자열을 잘못된 Base64 로 보고 422 를 돌려준다 — 머리를 떼고 보낸다
 */
export const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
};

/** 서버가 준 Base64 → 파일로 내려받는다 (경식님 답변: Base64 → Blob) */
export const downloadBase64File = (base64: string, fileName: string) => {
  const raw = base64.startsWith("data:") ? base64.slice(base64.indexOf(",") + 1) : base64;
  const binary = atob(raw);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  const blob = new Blob([bytes], { type: MIME_BY_EXT[ext] ?? "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || "download";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
};
