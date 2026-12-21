import { useCreateProductStore } from "@/features/product-master/create/model/store";
import { useUnsavedChangesRegistration } from "@/shared/hooks/useUnsavedChangesRegistration";
import "./styles.scss";
import { DatePicker, Input, PanelHeader, SelectPrompt } from "@/shared";
import { useRegisterRibbon } from "@/features/ribbon";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { focusFormField } from "@/shared/lib";
import { useSysCodeByClass } from "@/entities/sys-code";
import type { PopupType } from "./types";
import { PopupInitializer } from "./PopupInitializer";
import { useUpdateProductStore } from "@/features/product-master/update/model";
import type { ProductDetailFormValues } from "./model/form-values";
import {
  createEmptyProductDetailValues,
  productToDetailValues,
} from "./model/form-values";
import {
  cdItemDetailToFormValues,
  emptyItemDetailMeta,
  formValuesToCdItemWritePayload,
  metaFromCdItemDetail,
  type ItemDetailMeta,
} from "./model/item-detail-map";
import {
  base64ToImageSrc,
  fileToStorableImage,
  MAX_IMAGE_DATA_URL_LENGTH,
  MAX_IMAGE_FILE_BYTES,
} from "./model/image-file";
import { SelectField, type SelectOption } from "./ui/SelectField";
import { ImagePreviewPopup } from "./ui/ImagePreviewPopup";
import { ITM_GRP_CLSS_CLSS_TP_CD } from "../../api/constants";
import {
  mapItemGroupDetailToSelectOptions,
  mapItemGroupListToSelectOptions,
} from "../../api/map-item-group-options";
import {
  mapSysCodeDetailToSelectOptions,
  type SysCodeSelectOption,
} from "../../api/map-sys-code-options";
import {
  useItemDetailQuery,
  useItemGroupDetailQuery,
  useItemGroupListQuery,
  useItemImageQuery,
  useItemRepListQuery,
  usePostItemMutation,
  usePutItemMutation,
  useSaveItemImageMutation,
} from "../../api/queries";
import { extractApiErrorMessage } from "@/shared/lib";

/** `GET /sys/code/{clss_tp_cd}` — 저장소번호 콤보 (Swagger; 분류 `L-100` dan alohida) */
const STORAGE_NO_CLSS_TP_CD = "L-100";

/** `GET /sys/code/{clss_tp_cd}` — 조달구분 콤보 (Swagger: `L-800`) */
const PROCUREMENT_CLSS_TP_CD = "L-800";

/** `GET /sys/code/{clss_tp_cd}` — 단위 콤보 (`UOM_CD` / `UOM_NM` — spec: `L-003`) */
const UOM_CLSS_TP_CD = "L-003";

/** `GET /sys/code/{clss_tp_cd}` — ABC등급 콤보 (`ABC_CD` — spec: `L-200`) */
const ABC_GRADE_CLSS_TP_CD = "L-200";

/** `GET /sys/code/{clss_tp_cd}` — 품질검사유형 콤보 (`QLTY_INSP_CD` / `QLTY_INSP_NM` — spec: `L-004`) */
const QLTY_INSP_CLSS_TP_CD = "L-004";

/**
 * `GET /sys/code/{clss_tp_cd}` — 수입검사대상 콤보 (`INSP_ITM_GRP_CD` / `INSP_ITM_GRP_NM` — spec: `Q-005`).
 * 2026-06-25 에 화면에서 뺐다가 VER.3 시안(7030:74242)에 다시 들어와 되살린다 (유진선 2026-10-13
 * "수입검사대상은 기존과 동일하게 유지"). 값은 그동안에도 저장 payload(`inspItmGrpCd`)로 지켜 왔다.
 */
const INSP_ITM_GRP_CLSS_TP_CD = "Q-005";

function formatDateForField(value: unknown): string {
  if (value == null || value === "") return "";
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10).replaceAll("/", "-");
}

function getTodayForField(): string {
  return formatDateForField(new Date());
}

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  return (
    cleaned.slice(0, firstDot + 1) +
    cleaned.slice(firstDot + 1).replaceAll(".", "")
  );
}

function sanitizeIntegerInput(raw: string): string {
  return raw.replace(/[^0-9]/g, "");
}

export type ProductEditorProps = {
  /** 신규 시 기본 `itmGrpClssCd` — `M` / `G` 일 때만 적용 */
  itmGrpClssCdApplied?: string;
};

export const ProductEditor = ({
  itmGrpClssCdApplied = "",
}: ProductEditorProps) => {
  const { isCreateProductOpen, setIsCreateProductOpen } =
    useCreateProductStore();
  const { selectedProduct, setSelectedProduct } = useUpdateProductStore();
  const [popupType, setPopupType] = useState<PopupType>("initial");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  /** 마지막 로드/저장 시점의 이미지 — 이미지만 바꿔도 dirty 로 잡기 위해 */
  const [imageSnapshot, setImageSnapshot] = useState("");
  /**
   * 업로드할 파일 — `POST|PUT /cd/item/image` 는 multipart 라서
   * 미리보기(data URL)만으로는 보낼 수 없다.
   */
  const [imageFile, setImageFile] = useState<File | null>(null);
  /** `미리보기` 팝업 (시안 7030:74432) */
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  /** 저장하지 않은 이미지 변경이 있는지 — 재조회가 미리보기를 덮어쓰지 않도록 */
  const imageDirtyRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const detailMetaRef = useRef<ItemDetailMeta>(emptyItemDetailMeta());

  const [values, setValues] = useState<ProductDetailFormValues>(() =>
    createEmptyProductDetailValues(),
  );
  // D-3/D-4: 마지막 로드/저장 시점의 스냅샷 — dirty 및 수정 필드 판정 기준
  const [initialSnapshot, setInitialSnapshot] =
    useState<ProductDetailFormValues>(() => createEmptyProductDetailValues());
  // D-4: 저장 시도에서 필수값이 빈 필드를 빨갛게 표시
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);

  /** Qator tanlangan tahrir — PUT;「추가」ochiq va tanlov yo‘q — POST (create) */
  const isRowEdit = Boolean(selectedProduct?.itemNumber?.trim());
  const isCreateRequest = isCreateProductOpen && selectedProduct == null;
  const itemNumberForDetail =
    !isCreateProductOpen && selectedProduct?.itemNumber
      ? selectedProduct.itemNumber
      : null;

  /** 서버에서 온 이미지를 화면·스냅샷에 함께 적용 (미리보기는 비운다) */
  const applyLoadedImage = useCallback((img: string | null | undefined) => {
    const value = img?.trim() ? base64ToImageSrc(img) : "";
    setImageUrl(value || null);
    setImagePreview(null);
    setImageSnapshot(value);
    setImageFile(null);
    imageDirtyRef.current = false;
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const detailQuery = useItemDetailQuery(itemNumberForDetail);
  const postMutation = usePostItemMutation();
  const putMutation = usePutItemMutation();
  const imageQuery = useItemImageQuery(itemNumberForDetail);
  const saveImageMutation = useSaveItemImageMutation();
  const itemRepListQuery = useItemRepListQuery();
  const sysCodeItmGrpClssQuery = useSysCodeByClass(ITM_GRP_CLSS_CLSS_TP_CD);
  const sysCodeStorageQuery = useSysCodeByClass(STORAGE_NO_CLSS_TP_CD);
  const sysCodeProcurementQuery = useSysCodeByClass(PROCUREMENT_CLSS_TP_CD);
  const sysCodeUomQuery = useSysCodeByClass(UOM_CLSS_TP_CD);
  const sysCodeAbcGradeQuery = useSysCodeByClass(ABC_GRADE_CLSS_TP_CD);
  const sysCodeQltyInspQuery = useSysCodeByClass(QLTY_INSP_CLSS_TP_CD);
  const sysCodeInspItmGrpQuery = useSysCodeByClass(INSP_ITM_GRP_CLSS_TP_CD);

  const storageNoOptions = useMemo<SelectOption[]>(() => {
    return mapSysCodeDetailToSelectOptions(sysCodeStorageQuery.data);
  }, [sysCodeStorageQuery.data]);

  const classificationOptions = useMemo<SysCodeSelectOption[]>(() => {
    return mapSysCodeDetailToSelectOptions(sysCodeItmGrpClssQuery.data);
  }, [sysCodeItmGrpClssQuery.data]);

  /**
   * 물품대·중그룹 조회 파라미터는 분류 **코드** 여야 한다.
   * 상세 응답이 코드 없이 코드명만 줄 때가 있어(`itmGrpClssNm`) 값이
   * "부자재" 처럼 들어오면 조회가 빈 배열로 돌아왔다 — 옵션에서 코드로 되돌린다.
   */
  const itmGrpClssCd = useMemo(() => {
    const raw = values.classificationSelect.trim();
    if (!raw) return null;
    if (classificationOptions.some((o) => o.value === raw)) return raw;
    const byName = classificationOptions.find(
      (o) => o.name === raw || o.label === raw,
    );
    return byName?.value ?? raw;
  }, [values.classificationSelect, classificationOptions]);
  const n1stItmGrpCd = values.goodsLargeGroup.trim() || null;
  const itemGroupListQuery = useItemGroupListQuery(itmGrpClssCd);
  const itemGroupDetailQuery = useItemGroupDetailQuery(
    itmGrpClssCd,
    n1stItmGrpCd,
  );

  const procurementCategoryOptions = useMemo<SelectOption[]>(() => {
    // 코드 | 코드명 두 칸 (A안) — 2026-09-10 지적, 09-16 "전 화면 A안"
    return mapSysCodeDetailToSelectOptions(sysCodeProcurementQuery.data);
  }, [sysCodeProcurementQuery.data]);

  const uomOptions = useMemo<SelectOption[]>(() => {
    // 코드 | 코드명 두 칸 (A안) — 2026-09-10 지적, 09-16 "전 화면 A안"
    return mapSysCodeDetailToSelectOptions(sysCodeUomQuery.data);
  }, [sysCodeUomQuery.data]);

  const abcGradeOptions = useMemo<SelectOption[]>(() => {
    // 코드 | 코드명 두 칸 (A안) — 2026-09-10 지적, 09-16 "전 화면 A안"
    return mapSysCodeDetailToSelectOptions(sysCodeAbcGradeQuery.data);
  }, [sysCodeAbcGradeQuery.data]);

  const qualityInspectionTypeOptions = useMemo<SelectOption[]>(() => {
    // 코드 | 코드명 두 칸 (A안) — 2026-09-10 지적, 09-16 "전 화면 A안"
    return mapSysCodeDetailToSelectOptions(sysCodeQltyInspQuery.data);
  }, [sysCodeQltyInspQuery.data]);

  const importInspectionTargetOptions = useMemo<SelectOption[]>(() => {
    return mapSysCodeDetailToSelectOptions(sysCodeInspItmGrpQuery.data);
  }, [sysCodeInspItmGrpQuery.data]);

  const itemGroupOptions = useMemo<SelectOption[]>(() => {
    const list = itemRepListQuery.data ?? [];
    const map = new Map<string, string>();
    list.forEach((row) => {
      const value = String(row.carTpCd ?? "").trim();
      if (!value) return;
      const label = String(row.carTpNm ?? "").trim() || value;
      map.set(value, label);
    });
    return Array.from(map.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [itemRepListQuery.data]);

  /** 상세정보 아래 줄 — `품번 / 품명` (시안 4867:41925 `AT0010 / ATAS-181-DCP`, 유진선 2026-10-13) */
  const itemNumberLabel = [values.goodsCode.trim(), values.goodsName.trim()]
    .filter(Boolean)
    .join(" / ");

  const goodsLargeGroupOptions = useMemo<SelectOption[]>(() => {
    return mapItemGroupListToSelectOptions(itemGroupListQuery.data);
  }, [itemGroupListQuery.data]);

  const goodsMediumGroupOptions = useMemo<SelectOption[]>(() => {
    return mapItemGroupDetailToSelectOptions(itemGroupDetailQuery.data);
  }, [itemGroupDetailQuery.data]);

  useEffect(() => {
    if (isCreateProductOpen && !selectedProduct) {
      const draft = createEmptyProductDetailValues();
      if (itmGrpClssCdApplied.trim()) {
        draft.classificationSelect = itmGrpClssCdApplied;
      }
      draft.registrationDate = getTodayForField();
      setValues(draft);
      setInitialSnapshot(draft);
      setShowRequiredErrors(false);
      detailMetaRef.current = emptyItemDetailMeta();
      applyLoadedImage(null);
      return;
    }

    if (!selectedProduct?.itemNumber || isCreateProductOpen) {
      return;
    }

    detailMetaRef.current = emptyItemDetailMeta();
    const fromRow = productToDetailValues(selectedProduct);
    setValues(fromRow);
    setInitialSnapshot(fromRow);
    setShowRequiredErrors(false);
    applyLoadedImage(selectedProduct.imageUrl);
  }, [
    isCreateProductOpen,
    selectedProduct,
    itmGrpClssCdApplied,
    applyLoadedImage,
  ]);

  useEffect(() => {
    if (isCreateProductOpen || !selectedProduct?.itemNumber) {
      return;
    }
    const d = detailQuery.data;
    if (d != null && d.itmCd === selectedProduct.itemNumber) {
      const fromDetail = cdItemDetailToFormValues(d);
      setValues(fromDetail);
      setInitialSnapshot(fromDetail);
      setShowRequiredErrors(false);
      detailMetaRef.current = metaFromCdItemDetail(d);
    }
  }, [
    isCreateProductOpen,
    selectedProduct?.itemNumber,
    detailQuery.data,
    applyLoadedImage,
  ]);

  /**
   * 이미지는 `GET /cd/item/image/{itm_cd}` 로 따로 온다 — 상세 응답에 없다.
   * 아직 조회 중이면 건드리지 않는다 (편집 중인 미리보기를 지우지 않기 위해).
   */
  useEffect(() => {
    if (isCreateProductOpen || !itemNumberForDetail) return;
    if (imageQuery.isPending) return;
    // 창을 다시 포커스하면 재조회가 일어난다 — 편집 중인 이미지는 지키고,
    // 저장 뒤(스냅샷과 같아진 상태)에만 서버 값을 반영한다.
    if (imageDirtyRef.current) return;
    applyLoadedImage(imageQuery.data ?? "");
  }, [
    isCreateProductOpen,
    itemNumberForDetail,
    imageQuery.isPending,
    imageQuery.data,
    applyLoadedImage,
  ]);

  /**
   * 이미지는 품목 본문과 다른 엔드포인트다 — 품목이 저장된 뒤에 보낸다.
   * 바뀐 게 없으면 아무것도 보내지 않고, 새 이미지가 없는데 스냅샷에 있었다면 삭제다.
   *
   * 성공 여부를 돌려준다. 실패를 여기서 삼키고 호출부가 스냅샷을 갱신하면,
   * 서버에 없는 이미지가 화면에는 저장된 것으로 남고 다음 저장은 POST 가
   * 아니라 PUT 으로 나간다 (`hadImage` 가 스냅샷에서 오기 때문).
   */
  const saveImage = async (itmCd: string, img: string): Promise<boolean> => {
    if (img === imageSnapshot && !imageFile) return true;
    try {
      await saveImageMutation.mutateAsync({
        itmCd,
        file: imageFile,
        hadImage: Boolean(imageSnapshot),
      });
      return true;
    } catch {
      // 품목 자체는 저장됐다 — 무엇이 안 됐는지만 정확히 알린다.
      toast.error("품목은 저장되었지만 이미지를 저장하지 못했습니다.");
      return false;
    }
  };

  const editorRef = useRef<HTMLDivElement>(null);

  const handleSave = async () => {
    const missing = !values.goodsCode.trim()
      ? "no-item-number"
      : !values.goodsName.trim()
        ? "no-item-name"
        : !values.classificationSelect.trim()
          ? "no-classification"
          : null;
    if (missing) {
      setShowRequiredErrors(true);
      setPopupType(missing);
      // 팝업을 닫으면 빨갛게 표시된 첫 칸에 커서가 간다 (10-07 Q4)
      focusFormField(() => editorRef.current, { invalid: true });
      return;
    }
    setShowRequiredErrors(false);
    const meta = isCreateRequest
      ? emptyItemDetailMeta()
      : detailMetaRef.current;
    const payload = formValuesToCdItemWritePayload(
      values,
      meta,
      initialSnapshot,
    );
    const img = imagePreview ?? imageUrl ?? "";
    try {
      if (isCreateRequest) {
        await postMutation.mutateAsync(payload);
        await saveImage(payload.itmCd, img);
        setIsCreateProductOpen(false);
        // 추가 직후에는 방금 등록한 품목이 목록에서 선택(포커스)되어야 한다.
        // 나머지 필드는 이 코드로 다시 조회되는 상세가 채운다.
        setSelectedProduct({
          itemNumber: values.goodsCode.trim(),
          itemName: values.goodsName.trim(),
          specification: "",
          majorClassification: "",
        });
        setPopupType("confirm");
      } else {
        await putMutation.mutateAsync(payload);
        const imageSaved = await saveImage(payload.itmCd, img);
        // D-3: 저장 성공 → 현재 값을 새 스냅샷으로 (dirty 해제)
        setInitialSnapshot(values);
        if (!imageSaved) {
          // 이미지는 저장 전 상태로 둔다 — 고른 파일이 남아 있어 다시 저장하면
          // 재시도되고, 스냅샷이 서버 상태를 가리키므로 POST/PUT 도 맞게 고른다.
          return;
        }
        setImageSnapshot(img);
        setImagePreview(null);
        setImageUrl(img || null);
        setImageFile(null);
        imageDirtyRef.current = false;
        setPopupType("edit-confirm");
      }
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "저장에 실패했습니다."));
    }
  };

  const resetFields = () => {
    const empty = createEmptyProductDetailValues();
    setValues(empty);
    setInitialSnapshot(empty);
    setShowRequiredErrors(false);
    applyLoadedImage(null);
    detailMetaRef.current = emptyItemDetailMeta();
  };

  /**
   * 삭제 API 는 없다 — `PUT /cd/item` 으로 `deltFlg = 'Y'` 를 보낸다
   * (김연식 2026-09-16 확답). 지금까지는 없는 `DELETE /cd/item/{itmCd}` 를
   * 부르고 있어 삭제가 서버에 닿지 않았다.
   */
  const handleDeleteConfirm = async () => {
    const itm = selectedProduct?.itemNumber?.trim();
    if (!itm) {
      setPopupType("initial");
      return;
    }
    if (values.goodsCode.trim() !== itm) {
      // 상세가 아직 안 붙었으면 나머지 필드를 빈 값으로 덮어쓰게 된다.
      toast.error("품목 정보를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.");
      setPopupType("initial");
      return;
    }
    try {
      await putMutation.mutateAsync({
        ...formValuesToCdItemWritePayload(
          values,
          detailMetaRef.current,
          initialSnapshot,
        ),
        deltFlg: "Y",
      });
      setSelectedProduct(null);
      setIsCreateProductOpen(false);
      resetFields();
      setPopupType("delete-confirm");
    } catch (error) {
      toast.error(extractApiErrorMessage(error, "삭제에 실패했습니다."));
      setPopupType("initial");
    }
  };

  const handleCancelConfirmed = () => {
    if (isCreateProductOpen) {
      setIsCreateProductOpen(false);
      setSelectedProduct(null);
      resetFields();
      return;
    }
    const d = detailQuery.data;
    if (d != null && d.itmCd === selectedProduct?.itemNumber) {
      const fromDetail = cdItemDetailToFormValues(d);
      setValues(fromDetail);
      setInitialSnapshot(fromDetail);
      setShowRequiredErrors(false);
      // 이미지는 상세가 아니라 `/cd/item/image` 에서 온다 — 마지막 조회 결과로 되돌린다.
      applyLoadedImage(imageQuery.data ?? "");
      detailMetaRef.current = metaFromCdItemDetail(d);
    } else if (selectedProduct) {
      setValues(productToDetailValues(selectedProduct));
    }
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      toast.warning("이미지 파일이 너무 큽니다. 10MB 이하로 등록해 주세요.");
      e.target.value = "";
      return;
    }
    try {
      const stored = await fileToStorableImage(file);
      if (stored.dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
        toast.warning(
          "이미지 용량이 너무 큽니다. 더 작은 이미지를 등록해 주세요.",
        );
        e.target.value = "";
        return;
      }
      setImageUrl(null);
      setImagePreview(stored.dataUrl);
      setImageFile(stored.file);
      imageDirtyRef.current = true;
    } catch {
      toast.error("이미지를 불러올 수 없습니다.");
      e.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setImageUrl(null);
    setImageFile(null);
    imageDirtyRef.current = true;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const displayImage = imagePreview || imageUrl;
  /** 이미지 칸의 글자 — 서버는 이미지 본문만 주고 파일 이름은 주지 않아(`CdItmImgResponse.img`) 새로 고른 파일만 이름이 있다 */
  const imageFileName = imageFile?.name ?? "";
  const shouldShowEditor = isCreateProductOpen || isRowEdit;
  const savePending =
    postMutation.isPending ||
    putMutation.isPending ||
    saveImageMutation.isPending;

  // D-3: 스냅샷과 다르면 dirty — 저장 활성화 + 이탈 경고.
  // 이미지만 바꾼(또는 지운) 경우도 저장할 수 있어야 하므로 함께 본다.
  const isDirty = useMemo(
    () =>
      JSON.stringify(values) !== JSON.stringify(initialSnapshot) ||
      (imagePreview ?? imageUrl ?? "") !== imageSnapshot,
    [values, initialSnapshot, imagePreview, imageUrl, imageSnapshot],
  );
  useUnsavedChangesRegistration(isDirty && shouldShowEditor);

  // D-4: 스냅샷과 다른 필드는 노랑, 저장 시도에 빈 필수 필드는 빨강
  const REQUIRED_FIELDS: ReadonlySet<keyof ProductDetailFormValues> = useMemo(
    () => new Set(["goodsCode", "goodsName", "classificationSelect"] as const),
    [],
  );
  const fieldCls = (name: keyof ProductDetailFormValues, extra = "") => {
    const edited =
      String(values[name] ?? "") !== String(initialSnapshot[name] ?? "");
    const requiredError =
      showRequiredErrors &&
      REQUIRED_FIELDS.has(name) &&
      !String(values[name] ?? "").trim();
    return (
      "custom-input__shadow" +
      extra +
      (edited ? " field-state--edited" : "") +
      (requiredError ? " field-state--required-error" : "")
    );
  };

  const setField =
    <K extends keyof ProductDetailFormValues>(key: K) =>
    (v: ProductDetailFormValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: v }));

  // VER.3: 목록의 [추가]와 상세의 [저장]을 공통 리본으로 이전.
  // 삭제는 기존 삭제 확인 팝업(delete-warn)을 그대로 사용한다.
  useRegisterRibbon([
    {
      key: "add",
      onClick: () => {
        setIsCreateProductOpen(true);
        setSelectedProduct(null);
        // 빈 폼이 열리면 첫 칸(품목코드)에 커서를 둔다 (10-07 Q4)
        focusFormField(() => editorRef.current);
      },
    },
    {
      key: "delete",
      onClick: () => setPopupType("delete-warn"),
      disabled: !isRowEdit,
    },
    // 리본 `인쇄` 는 두지 않는다 (하산 2026-11-18 수정사항 6쪽 "print button olib tashlaysiz")
    {
      key: "save",
      onClick: () => void handleSave(),
      // D-3: 변경된 내용이 있을 때만 저장 활성화
      disabled:
        !shouldShowEditor ||
        savePending ||
        !isDirty ||
        (isRowEdit && detailQuery.isPending),
    },
  ]);

  return (
    <div className="product-editor panel" ref={editorRef}>
      {/* 선택 전에는 빈 화면 대신 안내 문구 (유진선 2026-08-07) */}
      {!shouldShowEditor && <SelectPrompt />}
      {shouldShowEditor && (
        <div className="product-editor__wrapper">
          {/* 시안(4867:41921): 32 헤더 `상세정보` + 인쇄, 그 아래 28 한 줄에 품번 —
              예전에는 제목과 품번을 32 헤더 안에 두 줄로 넣어 글자가 잘렸다 */}
          <PanelHeader title="상세정보" />
          <p
            className="product-editor__title-desc"
            aria-hidden={itemNumberLabel ? undefined : true}
          >
            {itemNumberLabel || "—"}
          </p>

          <div className="product-editor__content">
            {/* 시안 4867:41926 · 4867:41932 — 표 맨 위 두 줄: `이미지` (한 줄 전체) / `품질검사대상` · `사용여부`.
                예전의 사진 카드(미리보기 그림 + 읽기 전용 분류·대그룹)는 시안에 없어 뺐다 (유진선 2026-10-13) */}
            <div className="product-editor__detail-grid product-editor__detail-grid--head">
              <div className="product-editor__cell--full">
                <span className="custom-input__label">이미지</span>
                <div className="product-editor__image-cell">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleFileChange}
                  />
                  <input
                    className="product-editor__image-name"
                    value={imageFileName}
                    readOnly
                    tabIndex={-1}
                    aria-label="이미지 파일"
                  />
                  <div className="product-editor__image-actions">
                    <button
                      type="button"
                      className="product-editor__image-btn"
                      onClick={handleImageClick}
                    >
                      이미지 등록
                    </button>
                    <button
                      type="button"
                      className="product-editor__image-btn"
                      onClick={handleRemoveImage}
                      disabled={!displayImage}
                    >
                      삭제
                    </button>
                    <button
                      type="button"
                      className="product-editor__image-btn"
                      onClick={() => setIsPreviewOpen(true)}
                      disabled={!displayImage}
                    >
                      미리보기
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <span className="custom-input__label">품질검사대상</span>
                <div className="product-editor__radio-cell">
                  <label className="product-editor__radio">
                    <input
                      type="radio"
                      name="qualityInspectionTarget"
                      value="Y"
                      checked={values.qualityInspectionTarget === "Y"}
                      onChange={(e) =>
                        setField("qualityInspectionTarget")(e.target.value)
                      }
                    />
                    <span>Y</span>
                  </label>
                  <label className="product-editor__radio">
                    <input
                      type="radio"
                      name="qualityInspectionTarget"
                      value="N"
                      checked={values.qualityInspectionTarget === "N"}
                      onChange={(e) =>
                        setField("qualityInspectionTarget")(e.target.value)
                      }
                    />
                    <span>N</span>
                  </label>
                </div>
              </div>

              <div className="product-editor__cell--wide">
                <span className="custom-input__label">사용여부</span>
                <div className="product-editor__radio-cell">
                  <label className="product-editor__radio">
                    <input
                      type="radio"
                      name="usageStatus"
                      value="사용"
                      checked={values.usageStatus === "사용"}
                      onChange={(e) => setField("usageStatus")(e.target.value)}
                    />
                    <span>사용</span>
                  </label>
                  <label className="product-editor__radio">
                    <input
                      type="radio"
                      name="usageStatus"
                      value="미사용"
                      checked={values.usageStatus === "미사용"}
                      onChange={(e) => setField("usageStatus")(e.target.value)}
                    />
                    <span>미사용</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="product-editor__section">
              <div className="product-editor__section-content product-editor__section-content--detail">
                <div className="product-editor__detail-grid">
                  <Input
                    className={fieldCls(
                      "goodsCode",
                      isRowEdit ? " product-editor__input--readonly" : "",
                    )}
                    label="품번"
                    required
                    value={values.goodsCode}
                    onChange={(e) => setField("goodsCode")(e.target.value)}
                    readOnly={isRowEdit}
                  />
                  <SelectField
                    className={fieldCls("itemGroupSelect")}
                    label="품목군"
                    value={values.itemGroupSelect}
                    onValueChange={(v) => setField("itemGroupSelect")(v)}
                    data={itemGroupOptions}
                  />
                  <SelectField
                    className={fieldCls("storageNo")}
                    label="저장소번호"
                    value={values.storageNo}
                    onValueChange={(v) => setField("storageNo")(v)}
                    data={storageNoOptions}
                  />

                  <Input
                    className={fieldCls("goodsName")}
                    label="품명"
                    required
                    value={values.goodsName}
                    onChange={(e) => setField("goodsName")(e.target.value)}
                  />
                  <SelectField
                    className={fieldCls("goodsLargeGroup")}
                    label="물품대그룹"
                    value={values.goodsLargeGroup}
                    onValueChange={(v) =>
                      setValues((prev) => ({
                        ...prev,
                        goodsLargeGroup: v,
                        goodsMediumGroup: "",
                      }))
                    }
                    data={goodsLargeGroupOptions}
                    disabled={!itmGrpClssCd}
                  />
                  <SelectField
                    className={fieldCls("goodsMediumGroup")}
                    label="물품중그룹"
                    value={values.goodsMediumGroup}
                    onValueChange={(v) => setField("goodsMediumGroup")(v)}
                    data={goodsMediumGroupOptions}
                    disabled={!itmGrpClssCd || !n1stItmGrpCd}
                  />

                  <Input
                    className={fieldCls("specification")}
                    label="규격"
                    value={values.specification}
                    onChange={(e) => setField("specification")(e.target.value)}
                  />
                  <SelectField
                    className={fieldCls("classificationSelect")}
                    label="분류"
                    required
                    value={values.classificationSelect}
                    onValueChange={(v) =>
                      setValues((prev) => ({
                        ...prev,
                        classificationSelect: v,
                        goodsLargeGroup: "",
                        goodsMediumGroup: "",
                      }))
                    }
                    data={classificationOptions}
                  />
                  <SelectField
                    className={fieldCls("procurementCategory")}
                    label="조달구분"
                    value={values.procurementCategory}
                    onValueChange={(v) => setField("procurementCategory")(v)}
                    data={procurementCategoryOptions}
                  />

                  {/* 보조품명은 화면에 두지 않는다 — 상세에서 받은 값을 저장 payload(`carItmNm`)로
                      그대로 돌려보낸다 (유진선 2026-10-13 "API 연동만 유지") */}
                  <SelectField
                    className={fieldCls("unit")}
                    label="단위"
                    value={values.unit}
                    onValueChange={(v) => setField("unit")(v)}
                    data={uomOptions}
                  />
                  <Input
                    className={fieldCls("materialOrderMethod")}
                    label="자재발주방법"
                    value={values.materialOrderMethod}
                    onChange={(e) =>
                      setField("materialOrderMethod")(
                        e.target.value.slice(0, 10),
                      )
                    }
                    maxLength={10}
                  />
                  {/* 단중 · 안전재고량 · 리드타임 · 로트크기는 숫자만 받는다 — 글자를 섞어 넣으면
                      ("2홍") 그대로 보이다가 저장할 때 0 으로 바뀌었다 (하산 2026-11-18
                      수정사항 6쪽; 단중은 같은 문제라 함께 고쳤다). 서버 형식이 number 라
                      소수점은 둔다 */}
                  <Input
                    className={fieldCls("unitWeight")}
                    label="단중"
                    value={values.unitWeight}
                    onChange={(e) =>
                      setField("unitWeight")(
                        sanitizeDecimalInput(e.target.value),
                      )
                    }
                  />

                  <Input
                    className={fieldCls("safetyStock")}
                    label="안전재고량"
                    value={values.safetyStock}
                    onChange={(e) =>
                      setField("safetyStock")(
                        sanitizeDecimalInput(e.target.value),
                      )
                    }
                  />
                  <Input
                    className={fieldCls("leadTime")}
                    label="리드타임"
                    value={values.leadTime}
                    onChange={(e) =>
                      setField("leadTime")(sanitizeDecimalInput(e.target.value))
                    }
                  />
                  <Input
                    className={fieldCls("lotSize")}
                    label="로트크기"
                    value={values.lotSize}
                    onChange={(e) =>
                      setField("lotSize")(sanitizeDecimalInput(e.target.value))
                    }
                  />

                  <Input
                    className={fieldCls("standardWorkTime")}
                    label="표준작업시간"
                    value={values.standardWorkTime}
                    onChange={(e) =>
                      setField("standardWorkTime")(
                        sanitizeDecimalInput(e.target.value),
                      )
                    }
                  />
                  <Input
                    className={fieldCls("taktTime")}
                    label="택트타임"
                    value={values.taktTime}
                    onChange={(e) =>
                      setField("taktTime")(sanitizeDecimalInput(e.target.value))
                    }
                  />
                  <Input
                    className={fieldCls("cycleTime")}
                    label="사이클타임"
                    value={values.cycleTime}
                    onChange={(e) =>
                      setField("cycleTime")(
                        sanitizeDecimalInput(e.target.value),
                      )
                    }
                  />

                  {/* 등록일자는 백엔드에서 GETDATE()로 INSERT → 추가/수정 모두 편집 불가 */}
                  <DatePicker
                    className={fieldCls("registrationDate")}
                    label="등록일자"
                    value={values.registrationDate}
                    disabled
                  />
                  <Input
                    className={fieldCls("minOrderQty")}
                    label="최소발주수량"
                    value={values.minOrderQty}
                    onChange={(e) =>
                      setField("minOrderQty")(
                        sanitizeIntegerInput(e.target.value),
                      )
                    }
                  />
                  <SelectField
                    className={fieldCls("abcGrade")}
                    label="ABC등급"
                    value={values.abcGrade}
                    onValueChange={(v) => setField("abcGrade")(v)}
                    data={abcGradeOptions}
                  />

                  <Input
                    className={fieldCls("inventoryCycleCode")}
                    label="실사주기코드"
                    value={values.inventoryCycleCode}
                    onChange={(e) =>
                      setField("inventoryCycleCode")(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, "")
                          .slice(0, 1),
                      )
                    }
                    maxLength={1}
                  />
                  <SelectField
                    className={fieldCls("qualityInspectionType")}
                    label="품질검사유형"
                    value={values.qualityInspectionType}
                    onValueChange={(v) => setField("qualityInspectionType")(v)}
                    data={qualityInspectionTypeOptions}
                  />
                  <SelectField
                    className={fieldCls("importInspectionTarget")}
                    label="수입검사대상"
                    value={values.importInspectionTarget}
                    onValueChange={(v) => setField("importInspectionTarget")(v)}
                    data={importInspectionTargetOptions}
                  />
                </div>

                <div className="product-editor__remarks">
                  <label
                    className="product-editor__remarks-label"
                    htmlFor="product-editor-remarks"
                  >
                    비고
                  </label>
                  <textarea
                    id="product-editor-remarks"
                    className={
                      "product-editor__remarks-input " + fieldCls("remarks")
                    }
                    value={values.remarks}
                    onChange={(e) => setField("remarks")(e.target.value)}
                    rows={6}
                    placeholder=""
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <ImagePreviewPopup
        open={isPreviewOpen && Boolean(displayImage)}
        src={displayImage ?? ""}
        onClose={() => setIsPreviewOpen(false)}
      />
      <PopupInitializer
        type={popupType}
        changeType={(type) => setPopupType(type)}
        onDeleteConfirm={handleDeleteConfirm}
        onCancelConfirmed={handleCancelConfirmed}
      />
    </div>
  );
};
