/**
 * 코드성 콤보박스(코드 + 코드명) 옵션을 만드는 공용 헬퍼.
 *
 * 지금까지는 화면마다 `list.map((r) => ({ label: r.xxxNm, value: r.xxxCd }))`
 * 형태로 흩어져 있어서, 표기 규칙이 바뀌면 수십 곳을 고쳐야 했다.
 * 표기 규칙은 {@link formatCodeLabel} 한 곳에서만 정한다.
 *
 * [공통] 화면 수정사항 — "모든 콤보박스에 코드, 코드명으로 표현" 항목의 최종 표기 방식은
 * 확인 중이며(A안: 헤더가 있는 2컬럼 목록 / B안: "코드 : 코드명" 한 줄),
 * 확정되면 formatCodeLabel 만 수정하면 전 화면에 반영된다.
 */

export type CodeOption = {
  /** 실제 저장/전송 값 — 코드 */
  value: string;
  /** 화면 표기 — formatCodeLabel 로 생성 */
  label: string;
  /** 원본 코드 (표기 방식이 바뀔 때 사용) */
  code: string;
  /** 원본 코드명 */
  name: string;
  /**
   * 코드명과 붙이지 않고 따로 보여 줄 값 (예: 품목의 `규격`).
   * 값이 있으면 {@link CodeSelectBox} 목록에 컬럼이 하나 더 생긴다.
   *
   * BOM등록 2026-09-28: 품명과 규격을 `품명 / 규격` 으로 한 칸에 이어 붙였더니
   * 코드명 컬럼에서 규격이 잘려 보였다 — 규격은 자기 컬럼을 가져야 한다.
   */
  spec?: string;
  /** 품목의 분류(품목분류명) — 값이 있으면 목록에 `분류` 컬럼이 생긴다 (검수3 #70) */
  group?: string;
  /** 품목의 단위 — 값이 있으면 목록에 `단위` 컬럼이 생긴다 (검수3 #70) */
  unit?: string;
};

/**
 * 코드성 옵션의 화면 표기 규칙.
 * 현재는 기존 동작 유지를 위해 코드명만 표시하고, 코드명이 비면 코드로 대체한다.
 */
export function formatCodeLabel(code: string, name: string): string {
  return name || code;
}

/**
 * 코드/코드명을 이미 뽑아 둔 경우의 단건 옵션 생성.
 * `spec` 을 넘기면 목록에서 코드명과 따로 된 컬럼으로 보인다.
 */
export function toCodeOption(
  code: string,
  name = "",
  spec = "",
): CodeOption {
  return { value: code, label: formatCodeLabel(code, name), code, name, spec };
}

/** 품번 콤보에 쓰는 품목 한 줄 — `/cd/itm-call` · `/cd/item` 어느 쪽이든 받는다 */
type ItemOptionSource = {
  itmCd?: string | null;
  itmNm?: string | null;
  itmSzNm?: string | null;
  /** `/cd/itm-call` 의 품목분류명 */
  clssDesc?: string | null;
  /** `/cd/item` 의 품목분류명 */
  itmGrpClssNm?: string | null;
  /** `/cd/item` 의 단위명 (`/cd/itm-call` 에는 없다) */
  uomNm?: string | null;
};

/**
 * 품번 콤보 옵션 — 품번으로 찾을 때 분류 · 규격 · 단위가 함께 보이게 한다
 * (검수3 #70, 하산 2026-11-04: "품번 조회할 때 분류, 규격, 단위가 추가되어야함").
 * 받은 목록에 없는 값의 컬럼은 생기지 않는다 — `/cd/itm-call` 에는 단위가 없다.
 */
export function toItemOptions(
  list: readonly ItemOptionSource[] | undefined | null,
): CodeOption[] {
  return (list ?? []).reduce<CodeOption[]>((acc, item) => {
    const code = String(item.itmCd ?? "").trim();
    if (!code) return acc;
    const name = String(item.itmNm ?? "").trim();
    acc.push({
      value: code,
      label: formatCodeLabel(code, name),
      code,
      name,
      spec: String(item.itmSzNm ?? "").trim(),
      group: String(item.clssDesc ?? item.itmGrpClssNm ?? "").trim(),
      unit: String(item.uomNm ?? "").trim(),
    });
    return acc;
  }, []);
}

type CodeOptionFields<T> = {
  /** 코드가 담긴 필드명 (예: "clssCd") */
  code: keyof T;
  /** 코드명이 담긴 필드명 (예: "clssDesc") — 없으면 코드를 그대로 표기 */
  name?: keyof T;
};

/**
 * 코드 목록을 콤보박스 옵션으로 변환한다.
 * 코드가 비어 있는 행은 선택 값이 될 수 없으므로 제외한다.
 */
export function toCodeOptions<T>(
  list: readonly T[] | undefined | null,
  fields: CodeOptionFields<T>,
): CodeOption[] {
  return (list ?? []).reduce<CodeOption[]>((acc, row) => {
    const code = String(row[fields.code] ?? "").trim();
    if (!code) return acc;
    const name = fields.name
      ? String(row[fields.name] ?? "").trim()
      : "";
    acc.push({ value: code, label: formatCodeLabel(code, name), code, name });
    return acc;
  }, []);
}

/**
 * DevExtreme SelectBox / Lookup 처럼 원본 행을 그대로 dataSource 로 쓰는 곳에서
 * `displayExpr` 로 넘기는 표기 함수. 표기 규칙은 동일하게 formatCodeLabel 을 따른다.
 */
export function codeDisplayExpr<T>(code: keyof T, name?: keyof T) {
  return (item: T | null | undefined): string => {
    if (!item) return "";
    const codeVal = String(item[code] ?? "").trim();
    const nameVal = name ? String(item[name] ?? "").trim() : "";
    return formatCodeLabel(codeVal, nameVal);
  };
}

/** 목록 맨 앞에 붙이는 "전체" 등의 고정 옵션 */
export function withLeadingOption(
  options: CodeOption[],
  leading: { label: string; value: string },
): CodeOption[] {
  return [{ ...leading, code: leading.value, name: leading.label }, ...options];
}
