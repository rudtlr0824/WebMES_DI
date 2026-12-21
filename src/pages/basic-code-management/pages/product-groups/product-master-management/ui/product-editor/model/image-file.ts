/**
 * 품목 이미지 업로드 전처리.
 *
 * 이미지는 `POST|PUT /cd/item/image` 로 multipart 파일로 보내고
 * `GET /cd/item/image/{itm_cd}` 로 base64 문자열로 돌려받는다.
 * 원본 사진을 그대로 올리면 요청이 수 MB 가 되므로 긴 변을 줄이고
 * 다시 인코딩한 뒤 보낸다 — 화면 미리보기는 같은 결과를 data URL 로 쓴다.
 */

/** 저장용 이미지의 긴 변 최대 픽셀 */
const MAX_SIDE = 800;
/** 선택 가능한 원본 파일 상한 — 넘으면 사용자에게 알린다 */
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;
/** 재인코딩 후에도 이보다 크면 저장을 막는다 (요청 거부 방지) */
export const MAX_IMAGE_DATA_URL_LENGTH = 1_500_000;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("파일을 읽을 수 없습니다."));
    reader.onloadend = () => resolve(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("이미지를 해석할 수 없습니다."));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

/**
 * 파일 → 저장용 data URL. 축소/재인코딩이 불가능한 형식(SVG 등)이면
 * 원본 data URL 을 그대로 돌려준다.
 */
export async function fileToStorableDataUrl(file: File): Promise<string> {
  const original = await readAsDataUrl(file);
  try {
    const img = await loadImage(original);
    const longSide = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longSide) return original;
    const scale = Math.min(1, MAX_SIDE / longSide);
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    // PNG 투명 배경이 검게 나오지 않도록 흰 바탕을 먼저 깐다 (JPEG 로 저장).
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const encoded = canvas.toDataURL("image/jpeg", 0.85);
    return encoded.length < original.length ? encoded : original;
  } catch {
    return original;
  }
}

/** 화면 미리보기(data URL)와 업로드용 파일을 함께 돌려준다 */
export type StorableImage = {
  /** `POST|PUT /cd/item/image` 에 실어 보낼 파일 */
  file: File;
  /** `<img src>` 에 바로 넣는 data URL */
  dataUrl: string;
};

function dataUrlToBlob(dataUrl: string): Blob | null {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;
  const header = dataUrl.slice(0, comma);
  if (!header.includes(";base64")) return null;
  const mime = header.slice(5, header.indexOf(";"));
  try {
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

function replaceExtension(name: string, mime: string): string {
  const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1] || "img";
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name || "image";
  return `${base}.${ext}`;
}

/**
 * 고른 파일 → 업로드용 파일 + 미리보기 data URL.
 * 축소가 일어나지 않았거나 재인코딩이 불가능한 형식이면 원본 파일을 그대로 쓴다.
 */
export async function fileToStorableImage(file: File): Promise<StorableImage> {
  const dataUrl = await fileToStorableDataUrl(file);
  const original = await readAsDataUrl(file);
  if (dataUrl === original) return { file, dataUrl };
  const blob = dataUrlToBlob(dataUrl);
  if (!blob) return { file, dataUrl };
  const resized = new File([blob], replaceExtension(file.name, blob.type), {
    type: blob.type,
  });
  return { file: resized, dataUrl };
}

/**
 * `GET /cd/item/image/{itm_cd}` 가 주는 base64 → `<img src>`.
 * 서버가 MIME 을 알려 주지 않으므로 base64 앞머리로 형식을 가린다.
 */
export function base64ToImageSrc(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (v.startsWith("data:")) return v;
  const mime = v.startsWith("/9j/")
    ? "image/jpeg"
    : v.startsWith("iVBOR")
      ? "image/png"
      : v.startsWith("R0lGOD")
        ? "image/gif"
        : v.startsWith("UklGR")
          ? "image/webp"
          : "image/jpeg";
  return `data:${mime};base64,${v}`;
}
