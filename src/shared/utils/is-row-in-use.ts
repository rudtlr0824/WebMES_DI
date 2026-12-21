export const isRowInUse = (deltFlg?: string) => {
  const value = String(deltFlg ?? "").trim().toUpperCase();
  return value !== "Y" && value !== "미사용";
};
