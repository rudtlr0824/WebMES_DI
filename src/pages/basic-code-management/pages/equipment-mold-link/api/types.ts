/**
 * GET `/cd/eq-mold` — `docs/equipment-mold-link-api.md`
 * Swagger minimal misolda `nm`; `moldCd` / `moldSeq` keyinchalik yoki boshqa kalitlar bilan kelishi mumkin.
 *
 * ⚠️ Javobning **birinchi qatori qolip emas** — u uskunaning o'zini bildiradi
 * (`moldCd` bo'sh, `sortNo: 0`). Kim Yeonsik 2026-09-29: *"data 의 첫 번째 항목
 * (sortNo: 0, moldCd: null)은 금형이 아니라 설비 자체입니다"*.
 * Shuning uchun ro'yxatni ishlatishdan oldin {@link isMoldLinkRow} bilan saralash kerak.
 */
export type CdEqMoldLinkItem = {
  nm: string;
  /** POST/DELETE — `moldCd` (odatda 금형번호 / `MOLD_NO`) */
  moldCd: string;
  moldSeq: number;
  /** Tartib raqami — uskuna qatorida `0` */
  sortNo?: number;
  creDt?: string;
  moldNm?: string;
};

/**
 * Qator rostdan qolipni bildiradimi.
 *
 * `sortNo === 0` bo'yicha emas, `moldCd` bo'yicha tekshiramiz: `moldCd` yo'qligi
 * "bu qolip emas" degan **ma'noni** bildiradi, `sortNo` esa shunchaki tartib —
 * saralash o'zgarsa birinchi qator boshqa narsa bo'lib qolishi mumkin.
 */
export function isMoldLinkRow(item: CdEqMoldLinkItem): boolean {
  return String(item.moldCd ?? "").trim() !== "";
}

export type EqMoldWriteBody = {
  eqNo: string;
  moldCd: string;
  moldSeq: number;
};
