import { useCallback, useEffect, useRef, useState } from "react";
import { LoadIndicator } from "devextreme-react/load-indicator";
import DeleteIcon from "./icons/delete.svg?react";
import DownloadIcon from "./icons/download.svg?react";
import { PrintIcon } from "@/shared/assets/images/icons";
import {
  useJajuImg,
  useUploadJajuImgMutation,
  useDeleteJajuImgMutation,
} from "@/entities/qlt-jaju-insp-cd/api/queries";
import type { WipRow } from "../../model/types";
import { useSelfInspectionRibbon } from "../../model/store";

export type PdfViewerPanelProps = {
  wipRow: WipRow | null;
};

export const PdfViewerPanel = ({ wipRow }: PdfViewerPanelProps) => {
  const itmCd = wipRow?.itmCd ?? null;
  const inputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const { data: imgData, isFetching } = useJajuImg(
    { itmCd: itmCd ?? "" },
    !!itmCd,
  );
  const inspItmImg = imgData?.inspItmImg || null;
  const pdfUrl = inspItmImg
    ? inspItmImg.startsWith("data:") || inspItmImg.startsWith("http")
      ? inspItmImg
      : `data:application/pdf;base64,${inspItmImg}`
    : null;

  // A data: URL iframe is treated as a cross-origin frame, so printing it
  // (contentWindow.print()) is blocked. Render a same-origin blob: URL instead
  // so the preview can be printed; fall back to the raw URL if conversion fails.
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!pdfUrl) {
      setBlobUrl(null);
      return;
    }
    let active = true;
    let createdUrl: string | null = null;
    fetch(pdfUrl)
      .then((res) => res.blob())
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setBlobUrl(pdfUrl);
      });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [pdfUrl]);

  const uploadMutation = useUploadJajuImgMutation();
  const deleteMutation = useDeleteJajuImgMutation();
  const isMutating = uploadMutation.isPending || deleteMutation.isPending;
  // Busy while uploading/deleting, fetching the record, or converting the PDF
  // to a blob URL (the gap that previously showed a dark/blank viewer).
  const isBusy = isMutating || isFetching || (!!pdfUrl && !blobUrl);

  const pickFile = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const onInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || file.type !== "application/pdf" || !wipRow) return;
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve((reader.result as string).split(",")[1]);
        reader.readAsDataURL(file);
      });
      uploadMutation.mutate({
        itmCd: wipRow.itmCd,
        itmNm: wipRow.itmNm,
        itmCarNm: "",
        inspItmImg: base64,
      });
    },
    [wipRow, uploadMutation],
  );

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file || file.type !== "application/pdf" || !wipRow) return;
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve((reader.result as string).split(",")[1]);
        reader.readAsDataURL(file);
      });
      uploadMutation.mutate({
        itmCd: wipRow.itmCd,
        itmNm: wipRow.itmNm,
        itmCarNm: "",
        inspItmImg: base64,
      });
    },
    [wipRow, uploadMutation],
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDelete = useCallback(() => {
    if (!itmCd) return;
    deleteMutation.mutate({ itmCd });
  }, [itmCd, deleteMutation]);

  const download = useCallback(async () => {
    if (!pdfUrl) return;
    const fileName = `${itmCd ?? "document"}.pdf`;
    if (pdfUrl.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = pdfUrl;
      a.download = fileName;
      a.click();
      return;
    }
    try {
      const res = await fetch(pdfUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      const a = document.createElement("a");
      a.href = pdfUrl;
      a.download = fileName;
      a.click();
    }
  }, [pdfUrl, itmCd]);

  const print = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.focus();
    win.print();
  }, []);

  useEffect(() => {
    useSelfInspectionRibbon.getState().setPdf({
      print,
      canPrint: Boolean(pdfUrl),
    });
    return () => useSelfInspectionRibbon.getState().setPdf(null);
  }, [pdfUrl, print]);

  return (
    <div className="self-inspection__pdf-panel">
      {/* VER.3 [1707] Figma 6098:50999 — 헤더 스트립 + 삭제/다운로드/인쇄 아이콘 버튼.
          등록은 뷰어 영역(드롭존 클릭/드래그)에서 수행 */}
      <div className="self-inspection__pdf-toolbar">
        <h4 className="self-inspection__pdf-title">PDF Viewer</h4>
        <div className="self-inspection__pdf-actions">
          {/* 삭제는 파일이 있을 때만 (시안: 빈 상태 6098:50548 은 다운로드·인쇄,
              파일이 있는 6098:50999 는 삭제·다운로드·인쇄) */}
          {pdfUrl && (
            <button
              type="button"
              className="self-inspection__pdf-icon-btn"
              onClick={handleDelete}
              disabled={isMutating}
              title="삭제"
              aria-label="삭제"
            >
              <DeleteIcon />
            </button>
          )}
          <button
            type="button"
            className="self-inspection__pdf-icon-btn"
            onClick={() => void download()}
            disabled={!pdfUrl}
            title="다운로드"
            aria-label="다운로드"
          >
            <DownloadIcon />
          </button>
          <button
            type="button"
            className="self-inspection__pdf-icon-btn"
            onClick={print}
            disabled={!pdfUrl}
            title="인쇄"
            aria-label="인쇄"
          >
            <PrintIcon />
          </button>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="self-inspection__pdf-input"
        onChange={(e) => void onInputChange(e)}
        aria-hidden
      />
      <div className="self-inspection__pdf-body">
        {pdfUrl ? (
          <iframe
            ref={iframeRef}
            title="PDF preview"
            className="self-inspection__pdf-frame"
            src={blobUrl ?? undefined}
          />
        ) : (
          <button
            type="button"
            className="self-inspection__pdf-dropzone"
            onClick={pickFile}
            onDrop={(e) => void onDrop(e)}
            onDragOver={onDragOver}
            disabled={!itmCd}
          >
            PDF 파일을 드롭하거나 클릭하여 업로드하세요.
          </button>
        )}
        {isBusy && (
          <div className="self-inspection__pdf-loading" aria-live="polite">
            <LoadIndicator height={44} width={44} />
            <span className="self-inspection__pdf-loading-text">
              {uploadMutation.isPending
                ? "PDF 업로드 중..."
                : deleteMutation.isPending
                  ? "삭제 중..."
                  : "불러오는 중..."}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
