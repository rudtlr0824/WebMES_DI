interface MaterialLookupItem {
  itmCd: string;
  itmNm: string;
  itmSzNm: string;
}

export const mapMaterialFields = (
  materialCode: string,
  materials: MaterialLookupItem[]
) => {
  const selected = materials.find(
    (material) => material.itmCd === materialCode
  );

  if (!selected) {
    return {
      mtrl_itm_nm: "",
      itm_sz_nm: "",
    };
  }

  return {
    mtrl_itm_nm: selected.itmNm,
    itm_sz_nm: selected.itmSzNm,
  };
};