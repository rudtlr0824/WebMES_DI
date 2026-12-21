import type { EquipmentRow, MoldRow } from "./types";

export const mockEquipmentRows: EquipmentRow[] = [
  {
    id: "eq-1",
    eqType: "스틸그레이팅",
    eqNo: "0000000001",
    eqNm: "중하중 스틸그레이팅",
  },
  {
    id: "eq-2",
    eqType: "알루미늄",
    eqNo: "0000000002",
    eqNm: "경량 패널 라인",
  },
  {
    id: "eq-3",
    eqType: "프레스",
    eqNo: "0000000003",
    eqNm: "200톤 프레스",
  },
];

export const mockMoldRows: MoldRow[] = [
  {
    id: "mold-1",
    moldNo: "M-2024-001",
    moldSeq: 1,
    moldNm: "사출 금형 A",
    maker: "(주)정밀금형",
  },
  {
    id: "mold-2",
    moldNo: "M-2024-002",
    moldSeq: 1,
    moldNm: "프레스 금형 B",
    maker: "대한메탈",
  },
];

/** Boshlang‘ich 연계 — key: equipmentId, value: moldId[] */
export const initialEquipmentMoldLinks: Record<string, string[]> = {
  "eq-1": ["mold-1"],
  "eq-2": ["mold-2"],
};
