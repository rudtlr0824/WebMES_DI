export const productMasterItemQueryKeys = {
  all: ["product-master-items"] as const,
  list: (itmGrpClssCd: string) =>
    [...productMasterItemQueryKeys.all, itmGrpClssCd] as const,
  detail: (itmCd: string) =>
    [...productMasterItemQueryKeys.all, "detail", itmCd] as const,
  image: (itmCd: string) =>
    [...productMasterItemQueryKeys.all, "image", itmCd] as const,
  repList: () =>
    [...productMasterItemQueryKeys.all, "item-rep"] as const,
  itemGroupList: (itmGrpClssCd: string) =>
    [...productMasterItemQueryKeys.all, "item-group", itmGrpClssCd] as const,
  itemGroupDetail: (itmGrpClssCd: string, n1stItmGrpCd: string) =>
    [
      ...productMasterItemQueryKeys.all,
      "item-group-detail",
      itmGrpClssCd,
      n1stItmGrpCd,
    ] as const,
};
