import type { SysCodeDetailItem } from "@/entities/sys-code";
import { toCodeOptions, type CodeOption } from "@/shared";

export type SysCodeSelectOption = CodeOption;

/** 시스템분류코드 상세 → 콤보 옵션. 표기 규칙은 공용 toCodeOptions 가 정한다. */
export function mapSysCodeDetailToSelectOptions(
  list: SysCodeDetailItem[] | undefined,
): SysCodeSelectOption[] {
  return toCodeOptions(list, { code: "clssCd", name: "clssDesc" });
}
