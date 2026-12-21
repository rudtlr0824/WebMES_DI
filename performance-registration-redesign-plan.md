# Performance Registration Page Redesign Plan

## Goal

`/production-management/performance-registration` sahifasini berilgan 1-rasmdagi UI/UX holatiga to'liq yaqinlashtirish.  
Bu hujjat hozircha **faqat reja** bo'lib, keyingi bosqichda shu bo'yicha implementatsiya qilinadi.

## Target Page Composition (1-rasm asosida)

Sahifa 4 ta asosiy blokdan iborat bo'ladi:

1. **Yuqori qidiruv/filter panel**
2. **Yuqori kontent qismi (2 ustun)**
   - Chap: ish jarayonlari ro'yxati (work process list)
   - O'ng: `실적 등록` (Performance Entry) form + action tugmalar
3. **Pastki kontent qismi (2 ustun)**
   - Chap: `실적 이력` (Performance History) jadvali
   - O'ng: `투입자재정보` (Input Material Info) jadvali
4. **Global action tugmalar (contextga qarab):**
   - `추가`, `삭제`, `저장`, `현황 확인`, `투입자재이력`

## Table Inventory and Columns

### Table 1 — Work Process List (chap yuqori)

- Maqsad: tanlangan work order bo'yicha process bosqichlarini ko'rsatish
- Taxminiy sarlavha: ish ko'rsatmasi/kod + umumiy son (`전체 N건`)
- Columnlar:
  - `순서` (Order/No)
  - `공정번호` (Process No)
  - `생산구분` (Production Type)
  - `완료 여부` (Completion Flag)

### Table 2 — Performance History (chap pastki, `실적 이력`)

- Maqsad: kiritilgan performance yozuvlari tarixini ko'rsatish
- Columnlar:
  - `순서` (No)
  - `담당자` (Operator)
  - `실적수량` (Performance Qty)
  - `시작시간` (Start Datetime)
  - `종료시간` (End Datetime)

### Table 3 — Input Material Info (o'ng pastki, `투입자재정보`)

- Maqsad: materiallar sarfi va qolgan miqdorini yuritish
- Columnlar:
  - `품번` (Part No)
  - `품명` (Part Name)
  - `규격` (Spec)
  - `총수량` (Total Qty)
  - `기투입수량` (Previously Input Qty)
  - `잔량` (Remaining Qty)
  - `투입수량` (Input Qty)
  - `투입일자` (Input Datetime)
  - `비고` (Note)

## Form Inventory (o'ng yuqori, `실적 등록`)

### Left column fields

- `제품명` (Product Name) — read-only yoki selector
- `작업자` (Worker/Operator) — dropdown
- `금형` (Mold) — dropdown
- `시작시간` (Start Datetime) — datetime input
- `비고` (Remark) — textarea

### Right column fields

- `작업장` (Workplace/Area) — dropdown
- `설비` (Equipment) — dropdown
- `실적수량` (Performance Qty) — numeric input
- `완료시간` (End Datetime) — datetime input
- (`제1가공반` ko'rinishi bo'yicha) team/process group selection field

### Form action area

- `추가` (Add)
- `삭제` (Delete)
- `저장` (Save)

## Current vs Target Gap (hozirgi kod bo'yicha)

### 1) Upper-left table mismatch

- Hozir `WorkOrderTable` `수주 물품 목록` va 10 ta product/order columndan iborat.
- Target esa process list tipidagi qisqa jadval (`순서/공정번호/생산구분/완료 여부`).
- Demak `WorkOrderTable` componenti qayta modellanishi kerak.

### 2) Upper-right panel missing form

- Hozir o'ng yuqorida form yo'q, faqat pastki ikki data grid bor.
- Targetda katta `실적 등록` forma bloki bo'lishi kerak (ko'p input bilan).
- Yangi `PerformanceEntryForm` komponent kerak.

### 3) Bottom-left table mismatch

- Hozirgi `Table.tsx` columns:
  - `순번/공정/일자/실적 수량/투입 인원/시작 시간/종료 시간/작업시간/비고`
- Targetdagi `실적 이력` columns ancha boshqacha:
  - `순서/담당자/실적수량/시작시간/종료시간`
- Demak history table alohida qayta yoziladi.

### 4) Bottom-right table incomplete

- Hozir `InputMaterialsTable` faqat 4 column (`품번/품명/규격/투입수량`) bilan.
- Targetda 9 column bor va action tugmalar ham turlicha (`투입자재이력`, `저장`).
- Data modeli va grid columns kengaytiriladi.

### 5) Styling/class inconsistency

- `InputMaterialsTable` markupda `performance-table` class ishlatilgan, lekin `ui/input-materials/styles.scss` da `.input-material-table` bor.
- Stil real ishlamayapti (class nomlari mos emas), bu layout muammosi beradi.

## Proposed Component Structure (Refactor Plan)

- `pages/performance-registration/Page.tsx`
  - `TopFilterBar`
  - `TopSection`
    - `ProcessListTable` (chap)
    - `PerformanceEntryForm` (o'ng)
  - `BottomSection`
    - `PerformanceHistoryTable` (chap)
    - `InputMaterialInfoTable` (o'ng)

- `model/types.ts`
  - `ProcessRow`
  - `PerformanceEntryFormState`
  - `PerformanceHistoryRow`
  - `InputMaterialRow`

- `model/mock.ts` (temporary)
  - 4 ta alohida mock dataset

## Layout and Style Plan

- Asosiy container: vertikal 2 qavat (`top`, `bottom`)
- Har qavat: 2 ustunli grid (`left/right`)
- Tavsiya etilgan width:
  - Top: chap 32-36%, o'ng 64-68%
  - Bottom: chap 30-35%, o'ng 65-70%
- Har blok:
  - card style (`border`, `radius`, `header`)
  - consistent header typography
  - tugmalar uchun bir xil height/spacing
- DataGrid:
  - header background/light gray
  - compact row height
  - sticky visual consistency across all tables

## Interaction and Behavior Plan

- Chap yuqori process row tanlansa, o'ngdagi forma default qiymatlari yangilanadi.
- `추가`:
  - form clear + new row mode
- `삭제`:
  - selected history row yoki input material row delete flow
- `저장`:
  - form validation -> save -> history refresh
- `현황 확인` va `투입자재이력`:
  - modal/drawer yoki route action (hozircha placeholder behavior)

## Validation Rules (Draft)

- `작업자`, `작업장`, `설비` majburiy
- `실적수량` > 0
- `완료시간` >= `시작시간`
- Material `투입수량` `잔량` dan oshmasligi kerak

## Implementation Phases (keyingi bosqich uchun)

1. **Phase 1 — Skeleton Layout**
   - Page strukturasi 1-rasmga mos bloklarga bo'linadi
   - Temporary static headings + buttonlar
2. **Phase 2 — Table Schema Alignment**
   - 3 ta jadvalning columnlari targetga mos qilinadi
   - Mock data modellari yangilanadi
3. **Phase 3 — Performance Form**
   - O'ng yuqori form fields + local state + basic validation
4. **Phase 4 — Actions/State Wiring**
   - add/delete/save eventlari
   - row selection bilan bog'lanish
5. **Phase 5 — Polish**
   - spacing, font, button states, scroll, responsive corrections

## PDF Deliverable Plan

Hozirgi bosqichda reja Markdown formatda tayyorlandi.  
Implementatsiyadan keyin shu hujjat asosida bitta PDF tayyorlanadi:

- 1-bo'lim: As-is vs To-be screenshot taqqoslash
- 2-bo'lim: Component tree
- 3-bo'lim: Table schemas (3 ta jadval)
- 4-bo'lim: Form fields + validation
- 5-bo'lim: Action flows
- 6-bo'lim: Test checklist

## Top Section Pixel Alignment (Image-1 vs Image-2)

Ushbu bo'lim `1-rasm` (current) va `2-rasm` (target) taqqoslanib, aynan yuqori section bo'yicha amaliy cheklovlarni belgilaydi.

### Top container constraints

- Yuqori section sahifaning taxminan `43%` balandligini egallaydi
- Chap va o'ng kartalar orasidagi gap `12px`
- Top section ichida cardlar bir balandlikda ko'rinadi

### Left card (Process List) constraints

- Karta eni: taxminan `29%` (min-width bilan himoyalangan)
- Header:
  - title: `UF2604-PN1081410001`
  - subtitle: `전체 7건`
- Jadval columnlari qat'iy:
  - `순서`
  - `공정번호` (cell ichida 2 qator: `101` va `블랭킹&드로잉`)
  - `생산구분` (`사내제작`)
  - `완료 여부` (`N` oddiy compact text)
- Header row rang/tone targetdagi och kulrangga mos

### Right card (실적 등록 form) constraints

- Karta eni: taxminan `71%`
- Header:
  - chapda `실적 등록`
  - o'ngda `추가`, `삭제`, `저장` tugmalari
- Form ikki ustunda compact joylashadi:
  - chap: `제품명`, `작업자`, `금형`, `시작시간`
  - o'ng: `작업장`, `설비`, `실적수량`, `완료시간`
- `비고` maydoni pastda full-width
- `제품명` read-only ko'rinishda och kulrang background bilan
- Input radius/height targetga mos ravishda kichikroq va zichroq

### Bottom section note

- Pastki ikki jadval (`실적 이력`, `투입자재정보`) strukturasi saqlandi
- Bu iteratsiyada asosiy fokus yuqori section vizual moslashuvi bo'ldi
- Keyingi iteratsiyada user yuboradigan qolgan jadval rasmlari asosida pastki section ham pixel-level yakunlanadi

## Open Questions (implementatsiya oldidan aniqlash)

- `현황 확인` tugmasi aniq qanday action bajaradi?
- `투입자재이력` modal ochadimi yoki alohida pagega o'tadimi?
- `완료 여부` qiymatlari (`Y/N` yoki status badge) backenddan qanday formatda keladi?
- `제1가공반` fieldi enum ro'yxatmi yoki erkin textmi?

