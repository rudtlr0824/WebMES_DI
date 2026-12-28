# 실적등록 (Performance Registration) — vazifalar va texnik spetsifikatsiya

**Modul:** `production-management`  
**Marshrut:** `/production-management/performance-registration`  
**Menyu:** 사이드바 → 실적등록 (`sidebar.data.tsx`)  
**Asosiy fayl:** `src/pages/production-management/pages/performance-registration/Page.tsx`

**Maqsad:** Menejer/PPT bo‘yicha ekran bo‘limlarini API bilan bog‘lash, bo‘limlar o‘rtasidagi tanlov zanjirini ishlatish, saqlash/o‘chirish va to‘g‘ri input turlarini joriy qilish.

**Manba hujjatlar:** PPT slaydlar (MAN-실적등록, MAN-투입자재), Figma (kelgusida), Swagger (API to‘ldirish — uchrashuv rejalashtirilgan).

### Implementatsiya holati (2026-05-26)

| Bo‘lim | Holat | Izoh |
|--------|--------|------|
| ① 공정정보 | ✅ | GET + tanlash; `순서` → `rn` |
| ② 실적등록 | ⚠️ | UI tayyor; save/delete API **hujjatda yo‘q** |
| ③ 실적이력 | ✅ | GET + tanlash → forma |
| ④ 투입자재 | ✅ | Tahrirlash + `POST /man/inaud/save` (faqat 공정 tanlanganda) |
| ⑤ 투입이력 | ✅ | Tahrirlash/o‘chirish + save |
| 바코드 | ⚠️ | Matn → `prodOrdNo` (alohida API A4 yo‘q) |
| 자주검사 | ✅ | Navigate + `itmCd` filter 재공품목록 |
| 공정이동표 / 현황 확인 | ✅ | C3: 인쇄 modal; C1: session saqlash (API yo‘q) |

---

## 1. Ekran tuzilishi

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  [바코드] [확인] [취소]  작지번호: {prodOrdNo}     [공정이동표] [자주검사]      │
├──────────────────────────────┬──────────────────────────────────────────────┤
│ ① 공정정보 (좌측 상단)        │ ② 실적등록 (우측 상단)                         │
│    WorkOrderTable            │    PerformanceEntryForm                        │
├──────────────────────────────┼──────────────────────────────────────────────┤
│ ③ 실적이력 (좌측 하단)        │ ④ 투입자재정보 (우측 하단)                      │
│    PerformanceHistoryTable   │    InputMaterialsTable                         │
│    [현황 확인]               │    [투입자재이력] [저장]                        │
└──────────────────────────────┴──────────────────────────────────────────────┘

⑤ 투입자재이력 — modal (InputMaterialHistoryModal), ④ dan ochiladi
```

### Bo‘limlar o‘rtasidagi bog‘liqlik (biznes oqimi)

```mermaid
flowchart TD
  barcode[바코드 확인] --> prodOrdNo[prodOrdNo aniqlanadi]
  prodOrdNo --> g1[① 공정정보 GET rout/list]
  g1 -->|qator tanlash routCd| g3[③ 실적이력 GET jb/list]
  g3 -->|bitta qator tanlash| g2[② 실적등록 forma to‘ldiriladi]
  g2 -->|저장/삭제| apiJb[POST 실적 save/delete — Swagger tekshirish]
  g1 -->|prodOrdNo → lotDivNo| g4[④ 투입자재 GET mtrl-list]
  g4 -->|저장 insertList| apiInaudSave[POST /man/inaud/save]
  g4 -->|투입자재이력| g5[⑤ GET mtrl-his]
  g5 -->|삭제 + 확인| apiInaudSave
  prodOrdNo --> jaju[자주검사 → /quality-control/frequent-inspection]
```

---

## 2. API spetsifikatsiyasi (PPT)

> **Saqlash (투입자재):** Swagger tasdiqladi — faqat **`POST /man/inaud/save`** ([11-bo‘lim](#11-swagger--post-maninaudsave)). `/man/jb/inaud/save` ishlatilmaydi.

### 2.1. ① 공정정보단 — `GET /man/jb/rout/list`

| Parametr      | Manba                         | Qiymat (test)      |
|---------------|-------------------------------|--------------------|
| `prodOrdNo`   | 바코드 / 작지번호              | `C260701-DI0013`   |
| `procLotNo`   | null (yuborilmasligi mumkin)  | —                  |

**Grid ustunlari (한글명 → field):**

| UI (한글)   | Field(lar)     | Izoh                          |
|-------------|----------------|-------------------------------|
| 작지번호 (sarlavha) | `prodOrdNo` | Grid ustidagi sarlavha        |
| 순서        | `rn` yoki `routSeq` | PPT: `rn`; kodda `routSeq` ham bor |
| 공정번호    | `routCd` + `routNm` | Bir katakda ko‘rsatish       |
| 생산구분    | `prodClssNm`   |                               |
| 완료 여부   | `clzFlg`       | `Y` / `N`                     |

**Holat (kod):** ✅ `entities/man-jb` — `getManJbRouteList`, `useManJbRouteList`  
**Fayl:** `ui/work-order/Table.tsx` — bitta qator tanlash (`Selection mode="single"`), `onSelectedRouteChange` → `Page.tsx`

**Qolgan ishlar:**
- [x] `procLotNo` har doim yuborilmasin (bo‘sh bo‘lsa querydan chiqariladi)
- [x] 바코드 **확인** → `prodOrdNo` yangilanadi (alohida barcode API yo‘q — kiritilgan qiymat ishlatiladi)
- [x] 공정 tanlash → ③/④ yangi parametrlar; tarix/forma reset

---

### 2.2. ③ 실적이력단 — `GET /man/jb/list`

| Parametr      | Manba                              |
|---------------|------------------------------------|
| `prodOrdNo`   | ① dan (tanlangan route yoki 작지)  |
| `routCd`      | ① tanlangan qator                  |
| `procLotNo`   | null                               |

**Grid ustunlari:**

| UI (한글) — PPT talabi | Field(lar)              | Hozirgi kod        |
|------------------------|-------------------------|--------------------|
| 순서                   | `rn`                    | ✅ `rn`            |
| 작업자 (eski: 담당자)  | `makeUsrId` / `makeUsrNm` | ✅ caption **작업자** |
| 실적수량               | `itmQty`                | ✅                 |
| 시작시간               | `makeDt`                | ✅                 |
| 완료시간 (eski: 종료시간) | `makeEndDt`          | ✅ caption **완료 시간** |

**Holat (kod):** ✅ API ulangan; ✅ qator tanlash → forma (`PerformanceHistoryTable` + `Page`)

**Muammo (menejer) — hal qilindi:**
- 공정 (①) tanlanganda tarix ro‘yxati keladi — ✅
- Tarixdan **bitta qator** tanlanganda ② **실적등록** to‘ldiriladi — ✅

**Qilish kerak:**
- [x] `DataGrid` ga `<Selection mode="single" />` qo‘shish
- [x] `onSelectionChanged` → tanlangan `ManJbPerformanceHistory` ni `Page` yoki `PerformanceEntryForm` ga uzatish
- [x] Forma maydonlarini API qatoriga map qilish (quyidagi jadval)

**Tarix qatori → forma mapping (taklif):**

| Forma maydoni (②) | API (`ManJbPerformanceHistory`) |
|-------------------|----------------------------------|
| 제품명            | `itmNm` (yoki `routItmCd` + nom) |
| 작업장            | `locCd` → Select (L-999 yoki `locNm`) |
| 작업자            | `makeUsrId`                       |
| 설비              | `eqNo`                            |
| 금형              | `moldNo`                          |
| 실적수량          | `itmQty` (raqam)                  |
| 시작시간          | `makeDt`                          |
| 완료시간          | `makeEndDt`                       |
| 비고              | `n2ndRoutRmk`                     |

---

### 2.3. ② 실적등록단 — forma va CRUD

**PPT / menejer talabi:**
- Combo box **dan tashqari** barcha maydonlar oddiy text bo‘lmasligi kerak (interaktivlik yo‘qoladi)
- **추가 / 저장 / 삭제** tugmalari ishlashi kerak

**Hozirgi kod:** `src/features/performance-registry/ui/Form.tsx`

| Maydon     | Hozirgi UI        | Kerak bo‘lishi (PPT)        |
|------------|-------------------|-----------------------------|
| 제품명     | `Input` (readonly emas) | Ko‘pincha **readonly** yoki label |
| 작업장     | `Select` ✅       | Combo                       |
| 작업자     | `Select` ✅       | Combo                       |
| 설비       | `Select` ✅       | Combo                       |
| 금형       | `Select` ✅       | Combo                       |
| 실적수량   | `Input` (text)    | **Raqam** (`NumberBox` / `type="number"`) |
| 시작시간   | `Input` (text)    | **`DatePicker` / `DateBox`** (`displayFormat`, vaqt bilan) |
| 완료시간   | `Input` (text)    | **`DatePicker` / `DateBox`** |
| 비고       | `textarea` ✅     | Text                        |

**Tugmalar:**

| Tugma | Hozir | Kerak |
|-------|-------|-------|
| 추가  | `type="submit"` → faqat `console.log` | Yangi yozuv rejimi / bo‘sh forma |
| 저장  | `type="submit"` (ikkita submit chalkash) | `POST`/`PUT` 실적 API + `ConfirmPopup` |
| 삭제  | `onClick` yo‘q | `DELETE` yoki save body `deleteList` + tasdiq |

**API:** 실적 save/delete — **Swagger/PDF da yo‘q** (noto‘g‘ri `/man/jb/save` olib tashlandi).

**Frontend:**
- [x] `selectedHistory`, `selectedRoute`, `mode: 'create' | 'edit'`
- [x] `enableReinitialize` + `formKey`
- [x] 저장/삭제 → `ConfirmPopup` + mutation + toast
- [x] `Page.tsx` state lift

---

### 2.4. ④ 투입자재정보단 — `GET /man/jb/mtrl-list`

| Parametr    | Manba                                      |
|-------------|--------------------------------------------|
| `lotDivNo`  | ① grid API dan `prodOrdNo` (PPT: bir xil) |

**Grid ustunlari:**

| UI (한글)   | Field        | Tahrirlash |
|-------------|--------------|------------|
| 품번        | `mtrlItmCd`  | Yo‘q       |
| 품명        | `itmNm`      | Yo‘q       |
| 규격        | `itmSzNm`    | Yo‘q       |
| 총수량      | `ttlQty`     | Yo‘q       |
| 기투입수량  | `inaudQty`   | Yo‘q       |
| 잔량        | `rmnQty`     | Yo‘q       |
| 투입수량*   | `qty`        | **Ha** — default `0` |
| 투입일자*   | `inaudDt`    | **Ha** — default bugun |
| 비고*       | `inaudRmk`   | **Ha** — text |

**Holat (kod):** `ui/input-materials/Table.tsx`
- ✅ GET ro‘yxat (`useManJbMaterialList`, faqat 공정 tanlanganda)
- ✅ Cell editing: 투입수량, 투입일자, 비고
- ✅ **저장** → confirm → `POST /man/inaud/save` (`insertList`)

**Saqlash — `POST /man/inaud/save` (Grid 4 — faqat `insertList`)**

PPT yuqori qism (har so‘rovda):

| Field         | Majburiy | Tahrirlash | Default   |
|---------------|----------|------------|-----------|
| `areaCd`      | Y        | —          | `001`     |
| `inaudDt`     | Y        | Y          | bugun     |
| `rqstEmpeId`  | —        | —          | joriy user (Swagger nomi; PPTda `rqstEmpId`) |
| `coNo`        | —        | —          | kontekst  |
| `ordTpCd`     | Y        | N          | `IGF`     |
| `inaudOrgNo`  | Y        | N          | `lotDivNo` / `prodOrdNo` |

`insertList[]` elementlari (taklif — Swagger bilan tekshirish):

| Maydon    | Manba (grid qatori)        |
|-----------|----------------------------|
| `itmCd`   | `mtrlItmCd`                |
| `qty`     | 투입수량 (tahrirlangan)    |
| `inaudDt` | 투입일자                   |
| `inaudRmk`| 비고                       |
| `locCd`, `ordNo`, `ordSeq`, `routCd`, … | PPT insert misolida — backend talab qiladi |

**Qilish kerak:**
- [x] `postManInaudSave` + `useManInaudSaveMutation`
- [x] Grid cell editing
- [x] `qty > 0` → `insertList` (+ `inaudDt` qator sanasi)
- [x] 저장 + invalidate
- [x] ④ faqat ① tanlanganda (`공정을 선택해주세요.`)

---

### 2.5. ⑤ 투입자재이력 (modal) — `GET /man/jb/mtrl-his`

| Parametr | Manba        |
|----------|--------------|
| `ordNo`  | `prodOrdNo`  |

**Grid ustunlari:**

| UI (한글)     | Field              | Tahrirlash |
|---------------|--------------------|------------|
| 작업지시번호  | `ordNo`            | Yo‘q       |
| 수불번호/순번 | `insrlNo` / `insrlSeq` | Yo‘q   |
| 품번          | `itmCd`            | Yo‘q       |
| 품명          | `itmNm`            | Yo‘q       |
| 규격          | `itmSzNm`          | Yo‘q       |
| 투입수량*     | `inaudQty`         | **Ha**     |
| 투입일자*     | `creDt`            | **Ha**     |
| 비고*         | `inaudRmk`         | **Ha**     |

**Saqlash — `POST /man/inaud/save` (Grid 5)**

- `updateList[]`: `insrlNo`, `insrlSeq`, `qty` (yoki `inaudQty`), `inaudRmk`, sana maydonlari
- `deleteList[]`: `{ insrlNo, insrlSeq }`
- PPT: “수량 + 비고 수정”, o‘chirish alohida

**Holat (kod):** `ui/input-material-history-modal/InputMaterialHistoryModal.tsx`
- ✅ GET + cell edit (투입수량, 투입일자, 비고)
- ✅ Ko‘p qator **삭제** → `deleteList`
- ✅ **확인** → “저장하시겠습니까?” → `updateList` / `deleteList` → POST

---

### 2.6. 자주검사 tugmasi

**Talab:** ①/작지 kontekstida **자주검사** menyusiga o‘tish va shu **작업지시서** bo‘yicha tekshiruv ro‘yxatida qidirish.

**Marshrut:** `/quality-control/frequent-inspection`

**Holat:**
- ✅ `Page.tsx` — `useNavigate` + `state` (`prodOrdNo`, `itmCd`, `inspSelfDt`)
- ✅ `frequent-inspection` — `location.state` dan `itmCd` / sana; 재공품목록 `itmCd` bo‘yicha filter
- ⚠️ `useQltJajuDtlList` — `itmCd` state dan (fallback test qiymati qolgan)

**Bog‘liq:** `entities/qlt-jaju`, `docs` — alohida 자주검사 vazifalar ro‘yxati kerak bo‘lishi mumkin.

---

### 2.7. Qolgan toolbar elementlari

| Element        | Talab (umumiy)              | Holat        |
|----------------|-----------------------------|--------------|
| 바코드 + 확인  | `prodOrdNo` aniqlash        | ✅ matn → prodOrdNo |
| 취소           | qidiruvni tozalash          | ✅           |
| 공정이동표     | `GET rout/list` + 인쇄      | ✅ `ProcessMovementSheetModal` |
| 현황 확인      | modal (불량/비가동/금형)    | ✅ tahrir + sessionStorage saqlash |

---

## 3. Hozirgi implementatsiya xulosasi

| Bo‘lim | API o‘qish | Tanlash / oqim | Tahrirlash | Saqlash/O‘chirish |
|--------|------------|----------------|------------|-------------------|
| ① 공정정보 | ✅ | ✅ single select | — | — |
| ② 실적등록 | ❌ API yo‘q | ✅ tarix → forma | ✅ datetime/number | ⚠️ confirm (API kutilyapti) |
| ③ 실적이력 | ✅ | ✅ selection | — | — |
| ④ 투입자재 | ✅ | ✅ route bilan | ✅ cell edit | ✅ `POST /man/inaud/save` insertList |
| ⑤ 투입이력 modal | ✅ | ✅ multi select | ✅ cell edit | ✅ update/delete + save |
| 자주검사 | — | ✅ navigate + itmCd filter | — | — |

**Muhim texnik qarz:**
- `Page.tsx`: 바코드 → `prodOrdNo` (API A4 kelguncha matn sifatida qabul qilinadi)
- `entities/man-jb` — `postManInaudSave`, `useManInaudSaveMutation` qo‘shildi
- ② 실적 save/delete — Swagger A3 kutilyapti

---

## 4. Vazifalar ro‘yxati (prioritet bo‘yicha)

### Faza A — Oqim va tanlash (blokerlarni yechish)

1. **③ → ② bog‘lanish:** tarix gridida single selection; tanlangan qator formaga map.
2. **② input turlari:** `DatePicker` (vaqt bilan), son maydoni; PPT bo‘yicha readonly maydonlar.
3. **④ tahrirlash:** 투입수량 / 투입일자 / 비고 ustunlarida editor.
4. **① → ④:** faqat 공정 tanlanganda `lotDivNo` bilan `mtrl-list` (hozir default `prodOrdNo` bilan ham ishlaydi — UX tekshiruv).

### Faza B — API yozish va tasdiq oynalari

5. **`postManInaudSave`** + turlar (`insertList` / `updateList` / `deleteList`).
6. **④ 저장** — confirm → POST → query invalidate.
7. **⑤ modal** — edit + delete + 확인 → “저장하시겠습니까?” → POST.
8. **② 저장/삭제/추가** — Swagger dan endpoint olgach xuddi shu pattern.

### Faza C — Integratsiya va polish

9. **바코드** — `prodOrdNo` ni dinamik olish; ①–④ reset.
10. **자주검사** — navigate + frequent-inspection filter.
11. **현황 확인** — haqiqiy API (agar PPTda berilsa).
12. **Xatoliklar / loading / bo‘sh holat** — barcha gridlar uchun.

### Faza D — Uchrashuvdan keyin

13. Swagger/Figma bo‘yicha 실적 save/delete API.
14. 자주검사 qo‘shimcha parametrlar.
15. E2E / QA checklist (quyida).

---

## 5. Fayl xaritasi (o‘zgartirishlar uchun)

```
src/pages/production-management/pages/performance-registration/
  Page.tsx                          # state: prodOrdNo, selectedRoute, selectedHistory
  ui/work-order/Table.tsx           # ①
  ui/table/Table.tsx                # ③ + selection callback
  ui/input-materials/Table.tsx      # ④ + editing + save
  ui/input-material-history-modal/    # ⑤
  ui/status-check-modal/            # 현황 확인 (keyin)

src/features/performance-registry/
  ui/Form.tsx                       # ② + props + to‘g‘ri kontrollar
  model/types.ts, schema.ts         # maydonlar / validatsiya

src/entities/man-jb/
  api/api.service.ts                # + postManInaudSave
  api/queries.ts                    # + mutations
  model/types.ts                    # + save DTO turlari

src/pages/quality-control/pages/frequent-inspection/
  Page.tsx                          # query/state dan filter
```

---

## 6. UI/UX qoidalari (PPT dan)

- Tarix va 공정 jadvallarida **faqat bitta qator** tanlanadi.
- Majburiy ustunlar: `*` (투입수량, 투입일자, 비고) — allaqachon `requiredHeader` ishlatilgan.
- O‘chirish / saqlash oldidan **`ConfirmPopup`** (namuna: `announcement/ui/notice-editor/PopupInitializer.tsx`, matn: `변경된 내용을 저장하시겠습니까?` yoki `저장하시겠습니까?`).
- Sana default: **bugungi sana** (`getToday()` ④ da mavjud).
- 투입수량 default: **0**.

---

## 7. Test rejasi (QA)

- [ ] 바코드 orqali yangi `prodOrdNo` → ① ro‘yxati yangilanadi.
- [ ] ① qator tanlash → ③ tarix va ④ materiallar to‘g‘ri `routCd` / `lotDivNo` bilan keladi.
- [ ] ③ bitta qator tanlash → ② forma to‘ldiriladi; maydonlar tahrirlanadi.
- [ ] ② 저장 → networkda to‘g‘ri body; ro‘yxat yangilanadi.
- [ ] ② 삭제 → tasdiq → yozuv yo‘qoladi.
- [ ] ④ ustunlarni tahrirlash → 저장 → `insertList` to‘g‘ri.
- [ ] ⑤ da qator tahrirlash/o‘chirish → 확인 → saqlash tasdiqi → API 200.
- [ ] 자주검사 → to‘g‘ri 작지 bo‘yicha filterlangan sahifa.

---

## 8. Ochiq savollar (Swagger / uchrashuv)

| # | Savol | Holat |
|---|--------|--------|
| 1 | 실적등록 **save/delete** aniq endpoint va body? | ⏳ **Kutilyapti** — [12.1-A3](#121-majburiy-bloker) |
| 2 | `POST /man/inaud/save` vs `/man/jb/inaud/save`? | ✅ **`/man/inaud/save`** (Swagger) |
| 3 | ① `순서` ustuni: `rn` yoki `routSeq`? | ⚠️ Kodda `routSeq` ko‘rsatiladi |
| 4 | ④ `insertList` element schema (Swagger Expand)? | ⏳ **Kutilyapti** — [12.1-A1](#121-majburiy-bloker); PPT misoli [11.4](#114-list-elementlari-ppt--kutilayotgan-swagger) |
| 5 | ⑤ `updateList` da sana: `creDt` yoki `inaudDt`? | ⏳ **Kutilyapti** — [12.1-A2](#121-majburiy-bloker) |
| 6 | 자주검사: `prodOrdNo` dan filter? | ⏳ **Kutilyapti** — [12.1-B3](#122-juda-tavsiya) |
| 7 | 바코드 API — qaysi endpoint? | ⏳ **Kutilyapti** — [12.1-A4](#121-majburiy-bloker) |
| 8 | 현황 확인 API? | ⏳ Ixtiyoriy — [12.2-C1](#122-ixtiyoriy) |

---

## 9. Rasmlar (PPT) indeksi

Loyiha assets (chatda berilgan):

| # | Mazmun |
|---|--------|
| 1 | ① `GET /man/jb/rout/list` + UI 공정정보 |
| 2 | ③ `GET /man/jb/list` + label (작업자, 완료시간) |
| 3 | ④ `GET /man/jb/mtrl-list` + UI 투입자재 |
| 4 | ④ `POST` save (`insertList`) |
| 5 | ⑤ modal UI 투입자재이력 |
| 6 | ⑤ `GET /man/jb/mtrl-his` |
| 7–8 | ⑤ `updateList` / `deleteList` + save body |
| 9 | ⑤ grid maydonlari jadvali (`inaudQty`, `creDt`, `inaudRmk`) |
| 10 | Swagger: `POST /man/inaud/save` — endpoint + request body |
| 11 | Swagger: `POST /man/inaud/save` — response 200 / 422 |

Yangi slaydlar qo‘shilsa — ushbu bo‘lim va **2-band** yangilanadi.

---

## 11. Swagger — `POST /man/inaud/save`

**Manba:** Swagger UI skrinlari (MAN-투입자재, 2026-05-26).

### 11.1 Endpoint

| | |
|---|---|
| **Method** | `POST` |
| **Path** | `/man/inaud/save` |
| **Operation** | Save Inaud |
| **Tag** | MAN-투입자재 |
| **Parameters** | Yo‘q (query/path) |
| **Request body** | `application/json`, **required** |

### 11.2 Request body (root)

Swagger **Example Value** (barcha root maydonlar `string` tipida ko‘rsatilgan):

```json
{
  "areaCd": "string",
  "inaudDt": "string",
  "rqstEmpeId": "string",
  "coNo": "string",
  "ordTpCd": "string",
  "inaudOrgNo": "string",
  "lotNo": "string",
  "insertList": [],
  "updateList": [],
  "deleteList": []
}
```

| Maydon | Izoh | Frontend default (PPT) |
|--------|------|-------------------------|
| `areaCd` | Hudud kodi | `001` |
| `inaudDt` | Kirim sanasi (root) | Bugungi sana `YYYY-MM-DD` |
| `rqstEmpeId` | So‘rovchi xodim ID | Login user (`usrId`) — **nom PPTdan farq qiladi** (`rqstEmpId`) |
| `coNo` | Kompaniya / shartnoma | Auth yoki route javobidan — [12.1-B1](#122-juda-tavsiya) |
| `ordTpCd` | Buyurtma turi | `IGF` (fixed) |
| `inaudOrgNo` | Tashkilot / 작지 bog‘lanishi | `prodOrdNo` / `lotDivNo` |
| `lotNo` | Lot raqami | PPTda yo‘q; Swaggerda bor — manba aniqlanmagan |
| `insertList` | Yangi yozuvlar | **④** 투입자재정보 — faqat shu ro‘yxat (PPT) |
| `updateList` | Tahrirlangan yozuvlar | **⑤** 투입자재이력 modal |
| `deleteList` | O‘chirilgan yozuvlar | **⑤** modal |

> Swagger skrinida `insertList` / `updateList` / `deleteList` **element schema ko‘rsatilmagan** (bo‘sh `[]`). To‘liq implementatsiya uchun Expand/schema skrin yoki muvaffaqiyatli POST namuna kerak — [12.1](#121-majburiy-bloker).

### 11.3 Response

| HTTP | Media type | Body |
|------|------------|------|
| **200** | `application/json` | `{ "rtnCd": "string", "rtnMsg": "string" }` |
| **422** | — | Validation Error |

Loyiha: [`src/shared/types/base-response.ts`](../src/shared/types/base-response.ts) — bu endpointda `data` maydoni Swaggerda ko‘rinmaydi.

### 11.4 List elementlari (PPT + kutilayotgan Swagger)

**`insertList[]` (④) — PPT misol maydonlari** (Swagger schema kelguncha):

| Maydon | Manba |
|--------|--------|
| `itmCd` | `mtrlItmCd` |
| `qty` | 투입수량 |
| `inaudDt` | 투입일자 (qator darajasida ham bo‘lishi mumkin) |
| `inaudRmk` | 비고 |
| `locCd`, `ordNo`, `ordSeq`, `routCd`, `inaudPrc`, … | PPT insert JSON misoli |

**`updateList[]` (⑤) — PPT:**

| Maydon | Izoh |
|--------|------|
| `insrlNo`, `insrlSeq` | PK |
| `qty` / `inaudQty` | 투입수량 tahriri |
| `inaudRmk` | 비고 |
| `creDt` yoki `inaudDt` | ⏳ Swagger tasdiqi kerak |

**`deleteList[]` (⑤) — PPT:**

| Maydon |
|--------|
| `insrlNo`, `insrlSeq` |

---

## 12. To‘liq funksiya uchun qolgan talablar

Implementatsiya davomida quyidagilar **foydalanuvchi / backend** tomondan kutiladi.

### 12.1 Majburiy (bloker)

| ID | Nima kerak | Nima uchun | Format |
|----|------------|------------|--------|
| **A1** | Swagger: `insertList[]` element **Schema** (Expand) | ④ 저장 body | 1 skrin yoki sample JSON |
| **A2** | Swagger: `updateList[]`, `deleteList[]` element **Schema** | ⑤ modal save/delete | 1–2 skrin |
| **A3** | **실적등록** save/delete API | ② 추가/저장/삭제 | Swagger to‘liq |
| **A4** | **바코드 → prodOrdNo** API | Toolbar 확인 | Swagger yoki PPT |

### 12.2 Juda tavsiya

| ID | Nima | Nima uchun |
|----|------|------------|
| **B1** | `areaCd`, `coNo`, `lotNo`, `rqstEmpeId` manbasi | Noto‘g‘ri default → 500 |
| **B2** | Muvaffaqiyatli `POST /man/inaud/save` namuna (Network) | Body tekshiruvi |
| **B3** | 자주검사: `prodOrdNo` → filter maydonlari | Hardcode olib tashlash |
| **B4** | Test `prodOrdNo` + `routCd` juftligi | QA |

### 12.3 Ixtiyoriy

| ID | Nima |
|----|------|
| **C1** | 현황 확인 backend API (hozir sessionStorage) | ✅ UI |
| **C2** | Figma: forma readonly/combo ro‘yxati | ✅ 제품명 readonly |
| **C3** | 공정이동표 | ✅ 인쇄 modal |

### 12.4 Swagger bilan hozir nima qilish mumkin

| Bo‘lim | Holat |
|--------|--------|
| ④ 저장 (`insertList`) | Root body + PPT maydonlari — **sinov bilan** yozish mumkin |
| ⑤ save (`updateList` / `deleteList`) | Xuddi shu — schema kelguncha xavfli |
| ② 실적 CRUD | **API yo‘q** — UI + confirm (toast) |
| 공정이동표 / 현황 | **UI tayyor** — backend API ixtiyoriy |
| GET ①③④⑤ | **Tayyor** — qo‘shimcha Swagger shart emas |

---

## 13. Bog‘liq hujjatlar

- `docs/product-master-cd-api.md` — API hujjat format namunasi
- `docs/FSD-REACT-QUERY-STRATEGY.md` — query/mutation joylashuvi
- `src/widgets/sidebar/model/sidebar.data.tsx` — menyu yo‘li

**Oxirgi yangilanish:** 2026-05-26 — frontend implementatsiya MD bo‘yicha yakunlandi; `POST /man/jb/save|delete` va barcode API Swagger bilan tasdiqlanishi kerak.
