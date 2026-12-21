export type TabValue = "A" | "B" | "C";
export type BtnValue = "S" | "N";

export type JudgeValue = "Y" | "N" | "";

export type CheckValue = {
  field1: boolean;
  field2: boolean;
};

export interface InspectionTableRow {
  id: number;
  measuringItemName: string; // 측정항목명
  standardName: string; // 규격설명
  input1: CheckValue;
  input2: CheckValue;
  input3: CheckValue;
  input4: CheckValue;
  input5: CheckValue;
  judgment: JudgeValue; // 판정
}

export interface QuantitativeTestingRow {
  id: number;
  seq: number; // 순번
  measuringItemName: string; // 측정항목명
  standardName: string; // 규격설명
  baseValue: number; // 기준값
  upperLimit: number; // 상한(+)
  lowerLimit: number; // 하한(-)
  inputValue1: number; // 입력값1
  inputValue2: number; // 입력값2
  inputValue3: number; // 입력값3
  inputValue4: number; // 입력값4
  inputValue5: number; // 입력값5
  judgment: JudgeValue; // 판정
}
