# PDF3 — 제품마스터관리: UI ↔ API bog‘lanish talablari

**Manba:** mahalliy PDF / dizayn hujjati (Product Master sahifasi).  
**Tegishli REST hujjat:** `product-master-cd-api.md` (`/cd/mtrl/itm/*`, `/cd/itm/rout/*`).

Bu fayl **ekran ustunlari (Korean)** va **backend maydon nomlari (odatda UPPER_SNAKE / DB)** o‘rtasidagi moslikni, shuningdek UI qoidalarini (majburiy maydon, tahrir, default, combo manbasi) belgilaydi. Frontend da odatda **camelCase** ga map qilinadi (`ITM_CD` → `itmCd` va hokazo) — aniq konventsiya loyiha `types` va mapperlarida.

---

## 1. 제품목록 (Product List)

| UI (Korean) | Ma’nosi | API / DB maydon |
|-------------|---------|-----------------|
| 품번 | Mahsulot kodi | `ITM_CD` |
| 품명 | Mahsulot nomi | `ITM_NM` |
| 규격 | Spetsifikatsiya | `ITM_SZ_NM` |
| 대분류 | Katta toifa | `N1ST_ITM_GRP_NM` |
| 중분류 | O‘rta toifa | `N2ND_ITM_GRP_NM` |

**Talablar:**

- Jadval **barcha mahsulotlar** ro‘yxatini ko‘rsatadi; qator tanlanganda boshqa panellar (`itm_cd`) filtrlash uchun kalit sifatida ishlatiladi.
- Backend javobidagi nomlar PDF bo‘yicha **yuqoridagi ustunlar** bilan mos kelishi kerak; REST endpoint aniq nomi `product-master-cd-api.md` da (masalan, umumiy mahsulot ro‘yxati alohida bo‘lishi mumkin).

---

## 2. 공정유형 (Process Type)

| UI (Korean) | Ma’nosi | API / DB maydon |
|-------------|---------|-----------------|
| 공정코드 | Jarayon kodi | `ROUT_CD` |
| 공정명 | Jarayon nomi | `ROUT_NM` |
| 작업장 | Sex / joy | `LOC_CD` |

**Talablar:**

- PDF da asosiy jadvalda ko‘rinadigan ustunlar **공정코드**, **공정명**; **작업장** (`LOC_CD`) ham ma’lumot modeliga kiritilishi kerak (API javobida bo‘lsa — ustun yoki yashirin maydon).
- Ma’lumot tanlangan **품목** (`itm_cd`) kontekstida: `GET /cd/itm/rout/list?itm_cd=...` javobidagi `rout_cd`, `rout_nm`, `loc_cd` bilan moslash.

---

## 3. 제품&유형 맵핑 (Product & Type Mapping)

| UI (Korean) | Ma’nosi | API / DB maydon |
|-------------|---------|-----------------|
| 순번 | Tartib / № | `RN` |
| 공정코드 | Jarayon kodi | `ROUT_CD` |
| 공정명 | Jarayon nomi | `ROUT_NM` |
| 생산구분 | Ishlab chiqarish toifasi | `PROD_CLSS_NM` |
| 작업장 | Sex / joy | `LOC_CD` |

**Talablar:**

- `RN` — ko‘rsatish tartibi; reorder (`PUT …/seq-update`) bilan sinxron.
- `PROD_CLSS_NM` — PDF bo‘yicha **nom** maydoni; REST da shu bilan bir qatorda `prod_clss_cd` bo‘lishi mumkin — mapperda ikkalasi ham kelishini tekshirish kerak.

---

## 4. BOM (Bill of Materials)

### 4.1 Ustunlar va API maydonlari

| UI (Korean) | API / DB maydon | Izoh |
|-------------|-----------------|------|
| 순번 | `RN` | Avtomatik tartib raqami |
| 자재품번 | `MTRL_ITM_CD` | Material (komponent) kodi |
| 자재품명 | `MTRL_ITM_NM` | Material nomi |
| 자재규격 | `ITM_SZ_NM` | Material o‘lcham / 규격 |
| 소요량 | `USE_QTY` | Kerakli miqdor |
| 공정 | `ROUT_CD`, `ROUT_NM` | Jarayon (kod + ko‘rinadigan nom) |

### 4.2 UI boshqaruv va validatsiya (PDF jadvali)

| Maydon | UI element | Majburiy | Tahrir mumkin | Default | Manba / qoida |
|--------|-------------|----------|---------------|---------|----------------|
| `RN` | Avtomatik tartib | yo‘q | yo‘q | Server/klient avtomatik | — |
| `MTRL_ITM_CD` | Combo (콤보박스) | **ha** | ha | yo‘q | `dbo.SP_CD_ITM_LIST` (yoki shu SP ga teng API) |
| `MTRL_ITM_NM` | Matn (avto) | yo‘q | yo‘q | yo‘q | `MTRL_ITM_CD` tanlanganda to‘ldiriladi |
| `ITM_SZ_NM` | Matn (avto) | yo‘q | yo‘q | yo‘q | `MTRL_ITM_CD` tanlanganda to‘ldiriladi |
| `USE_QTY` | Raqam | **ha** | ha | `0` | |
| `ROUT_CD` / `ROUT_NM` | Combo (콤보박스) | yo‘q | ha | yo‘q | `dbo.SP_CD_ITM_ROUT_LIST` (yoki teng API) |

### 4.3 Integratsiya eslatmalari

- **자재품번** tanlanganda **자재품명** va **자재규격** qator bo‘yicha avtomatik yangilanadi (foydalanuvchi qo‘lda tahrir qilmaydi).
- **저장 (Save)** REST bilan: `POST/PUT /cd/mtrl/itm/*` bodylari `product-master-cd-api.md` dagi `itm_cd`, `mtrl_itm_cd`, `use_qty`, `rout_cd`, `mtrl_itm_seq` bilan mos kelishi kerak.
- Ro‘yxat: `GET /cd/mtrl/itm/list?itm_cd=...` → jadval `MTRL_ITM_*`, `ITM_SZ_NM`, `USE_QTY`, `ROUT_CD` va hokazo.

---

## 5. Umumiy eslatmalar

1. **Nomlash:** PDF **UPPER_SNAKE**; REST Swagger ko‘pincha **camelCase** — bitta `mapXxxFromApi` funksiyasida birlashtirish tavsiya etiladi.
2. **Tanlangan 품목:** Barcha pastki panellar (BOM, 공정유형, 맵핑) uchun **`itm_cd`** (제품목록 dan) majburiy kontekst.
3. **Combo manbalari:** `SP_CD_ITM_LIST`, `SP_CD_ITM_ROUT_LIST` — backend ularni alohida endpoint yoki mavjud CD API orqali berishi mumkin; aniq URL backend hujjatida belgilanadi.

---

## 6. Loyihadagi ulanish (4 ta jadval)

| Panel | React Query / manba | Endpoint (hujjat) |
|--------|---------------------|-------------------|
| **제품목록** | `useProductMasterItemListQuery("")` | `GET /cd/item` — `M` va `G` guruhi (product-groups moduli) |
| **BOM** | `useCdMtrlItmListQuery(itm_cd)` | `GET /cd/mtrl/itm/list?itm_cd=` |
| **공정유형** | `useCdItmRoutListQuery(itm_cd)` → `mapCdItmRoutToProcessTypeRows` | `GET /cd/itm/rout/list?itm_cd=` (noyob `rout_cd`) |
| **제품&유형 맵핑** | xuddi shu `useCdItmRoutListQuery` → `mapCdItmRoutToMappingRows` | Xuddi shu ro‘yxat, to‘liq qatorlar |

- **`itm_cd`:** filtrlangan ro‘yxatdan tanlangan mahsulot; bo‘sh bo‘lmasligi uchun birinchi qator avtomatik tanlanadi.
- Javob: `{ items, count }` yoki `data.items` — `src/pages/.../product-master/api/api.service.ts` `unwrapItems`.

---

*Hujjat PDF3 talablariga mos; REST endpoint detallari uchun `product-master-cd-api.md` dan foydalaning.*
