export const productMasterCdQueryKeys = {
  all: ["product-master", "cd"] as const,
  mtrlItmList: (itmCd: string) =>
    [...productMasterCdQueryKeys.all, "mtrl-itm", "list", itmCd] as const,
  routList: (itmCd: string) =>
    [...productMasterCdQueryKeys.all, "rout", "list", itmCd] as const,
  itmRoutList: (itmCd: string) =>
    [...productMasterCdQueryKeys.all, "itm-rout", "list", itmCd] as const,
};
