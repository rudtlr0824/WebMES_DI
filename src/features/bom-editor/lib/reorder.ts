import type { BomRow } from "../model/types";

export const moveRow = (
  rows: BomRow[],
  fromIndex: number,
  toIndex: number
) => {
  const cloned = [...rows];

  const [removed] = cloned.splice(fromIndex, 1);

  cloned.splice(toIndex, 0, removed);

  return cloned.map((row, index) => ({
    ...row,
    rn: index + 1,
  }));
};