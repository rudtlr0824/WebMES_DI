import type { Product } from "@/features/product-master/update/model";
import type { CdItemListItem } from "./types";

export type ProductListRow = Product & {
  deltFlg?: string;
};

export function mapCdItemToProduct(item: CdItemListItem): ProductListRow {
  const itemNumber = item.itmCd ?? item.itmNo ?? "";
  const itemName = item.itmNm ?? "";
  const specification =
    item.lrgClssNm ?? item.lrgGrpNm ?? item.bssItmGrpNm ?? "";
  const majorClassification = item.midClssNm ?? item.midGrpNm ?? "";
  return {
    itemNumber,
    itemName,
    specification,
    majorClassification,
    itmSzNm: item.itmSzNm,
    n1stItmGrpNm: item.n1stItmGrpNm ?? item.lrgClssNm ?? item.lrgGrpNm,
    n2ndItmGrpNm: item.n2ndItmGrpNm ?? item.midClssNm ?? item.midGrpNm,
    deltFlg: item.deltFlg ?? "N",
  };
}
