# CD — 제품마스터관리 (Product Master) API

**Modul:** `basic-code-management` → `/basic-code-management/product-master`  
**Manba:** backend Swagger / ichki API ro‘yxati (CD moduli).

Barcha yo‘llar **asosiy API prefiksi** ostida keladi (masalan, axios `baseURL` + `/cd/...`). Aniq host va versiya — deployment konfiguratsiyasiga qarab.

**Umumiy talablar (loyiha bo‘yicha):**

- Autentifikatsiya: boshqa `/cd/*` so‘rovlari bilan bir xil (masalan, `Authorization` header).
- `Content-Type`: `application/json` (body bo‘lsa).
- Javob formatlari: backend odatda **camelCase** (Swagger bilan tekshirish kerak).

---

## 1. Material / Item — `mtrl/itm`

**Maqsad:** **제품목록** (asosiy mahsulot ro‘yxati) va **BOM** bilan bog‘liq CRUD (material/mahsulot kartasi va uning tuzilishi).

| Metod | Yo‘l | Qisqa tavsif |
|--------|------|----------------|
| `GET` | `/cd/mtrl/itm/list` | Mahsulot/material ro‘yxati |
| `POST` | `/cd/mtrl/itm/create` | Yangi yozuv yaratish |
| `PUT` | `/cd/mtrl/itm/update` | Mavjud yozuvni yangilash |
| `DELETE` | `/cd/mtrl/itm/delete` | Yozuvni o‘chirish |

### `GET /cd/mtrl/itm/list` (Mtrl Itm List) — Swagger

**Maqsad:** Berilgan **품목코드** (`itm_cd`) bo‘yicha material/mahsulot qatorlari ro‘yxati. Ustunlar **BOM** jadvali (`BomRow`: material kodi/nomi, miqdor, jarayon kodi va hokazo) bilan moslash uchun ishlatiladi.

#### Parametrlar (query)

| Nom | Joylashuv | Tur | Majburiy | Tavsif |
|-----|-----------|-----|----------|--------|
| `itm_cd` | `query` | `string` | **ha** | 품목코드 (tanlangan mahsulot kodi) |

#### Javob `200` — `application/json`

```json
{
  "items": [
    {
      "rn": 0,
      "chnl_cd": "",
      "itm_cd": "",
      "mtrl_itm_seq": 0,
      "mtrl_itm_cd": "",
      "mtrl_itm_nm": "",
      "itm_sz_nm": "",
      "use_qty": 0,
      "rout_cd": "",
      "cre_usr_id": "",
      "upd_usr_id": ""
    }
  ],
  "count": 0
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `items` | `array` | Qatorlar ro‘yxati |
| `items[].rn` | `number` | Qator raqami / tartib indeksi |
| `items[].chnl_cd` | `string` | Channel code |
| `items[].itm_cd` | `string` | 품목코д (asosiy mahsulot) |
| `items[].mtrl_itm_seq` | `number` | Material qator tartibi |
| `items[].mtrl_itm_cd` | `string` | Material kod |
| `items[].mtrl_itm_nm` | `string` | Material nomi |
| `items[].itm_sz_nm` | `string` | O‘lcham / 규격 nomi |
| `items[].use_qty` | `number` | Ishlatiladigan miqdor |
| `items[].rout_cd` | `string` | Jarayon (routing) kodi |
| `items[].cre_usr_id` | `string` | Yaratgan foydalanuvchi |
| `items[].upd_usr_id` | `string` | Yangilagan foydalanuvchi |
| `count` | `number` | Jami yozuvlar soni |

> **Eslatma:** **제품목록** (yuqori grid, barcha mahsulotlar) uchun boshqa endpoint bo‘lishi mumkin (masalan, umumiy mahsulot ro‘yxati). Ushbu `list` aniq **`itm_cd` majburiy** — ya’ni tanlangan mahsulot kontekstida BOM/material qatorlari.

### `POST /cd/mtrl/itm/create` (Mtrl Itm Create) — Swagger

**Maqsad:** Tanlangan mahsulot (`itm_cd`) uchun BOM ga yangi **material qatori** qo‘shish.

#### Request body — `application/json`

```json
{
  "itm_cd": "",
  "mtrl_itm_cd": "",
  "use_qty": 0,
  "rout_cd": ""
}
```

| Maydon | Tur | Majburiy | Izoh |
|--------|-----|----------|------|
| `itm_cd` | `string` | ha | 품목코드 (otasining kodi) |
| `mtrl_itm_cd` | `string` | ha | Material (komponent) kodi |
| `use_qty` | `number` | yo‘q (default `0`) | Ishlatiladigan miqdor |
| `rout_cd` | `string` | ha | Jarayon (routing) kodi |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "mtrl_itm_cd": "",
  "mtrl_itm_seq": 0
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `rtn_cd` | `string` | Natija kodi (masalan, muvaffaqiyat/yaxlit xato) |
| `rtn_msg` | `string` | Xabar matni |
| `itm_cd` | `string` | 품목코드 |
| `mtrl_itm_cd` | `string` | Yaratilgan/qaytarilgan material kodi |
| `mtrl_itm_seq` | `number` | Material qator tartibi (default `0`) |

#### Boshqa kodlar

| Kod | Tavsif |
|-----|--------|
| `422` | Validation Error (maydonlar tekshiruvi) |

### `PUT /cd/mtrl/itm/update` (Mtrl Itm Update) — Swagger

**Maqsad:** Mavjud BOM **material qatorini** yangilash (miqdor va hokazo). `POST create` dan farqi: **`mtrl_itm_seq`** kalit sifatida ishtirok etadi; **`rout_cd` body da yo‘q** (Swagger skrinshoti bo‘yicha).

#### Request body — `application/json`

```json
{
  "itm_cd": "",
  "mtrl_itm_cd": "",
  "mtrl_itm_seq": 0,
  "use_qty": 0
}
```

| Maydon | Tur | Majburiy | Izoh |
|--------|-----|----------|------|
| `itm_cd` | `string` | ha | 품목코드 |
| `mtrl_itm_cd` | `string` | ha | Material kodi (qator identifikatori bilan birga) |
| `mtrl_itm_seq` | `number` | ha (default `0`) | Material qator tartibi — qaysi qator yangilanayotgani |
| `use_qty` | `number` | yo‘q (default `0`) | Yangi ishlatiladigan miqdor |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "mtrl_itm_cd": "",
  "mtrl_itm_seq": 0
}
```

(`rtn_*` va qolgan maydonlar — `POST create` bilan bir xil ma’noda.)

#### Boshqa kodlar

| Kod | Tavsif |
|-----|--------|
| `422` | Validation Error |

### `DELETE /cd/mtrl/itm/delete` (Mtrl Itm Delete) — Swagger

**Maqsad:** BOM dan bitta **material qatorini** o‘chirish.

#### Parametrlar

Query / path parametrlar **yo‘q** — tanlash **body** orqali.

#### Request body — `application/json` (majburiy)

```json
{
  "itm_cd": "",
  "mtrl_itm_cd": "",
  "mtrl_itm_seq": 0
}

```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `itm_cd` | `string` | 품목코드 |
| `mtrl_itm_cd` | `string` | Material kodi |
| `mtrl_itm_seq` | `number` | O‘chiriladigan qator tartibi |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "mtrl_itm_cd": "",
  "mtrl_itm_seq": 0
}
```

| HTTP kod | Tavsif |
|----------|--------|
| `422` | Validation Error (Swagger da mavjud bo‘lsa) |

### UI bilan bog‘lash — `mtrl/itm` (reja)

| Panel | Asosiy operatsiyalar |
|--------|----------------------|
| 제품목록 | Boshqa ro‘yxat endpointi yoki filter (Swagger da alohida tekshirish); `POST/PUT/DELETE` — CRUD |
| BOM | `GET list` + **`POST …/create`**; **`PUT …/update`**; **`DELETE …/delete`** (qator kaliti: `itm_cd` + `mtrl_itm_cd` + `mtrl_itm_seq`); har biridan keyin `GET list` |

---

## 2. Item routing — `itm/rout`

**Maqsad:** **공정유형** (jarayon turlari ro‘yxati) va **제품&유형 맵핑** (mahsulot ↔ jarayon/routing bog‘lanishi), shu jumladan **tartibni o‘zgartirish** (reorder).

| Metod | Yo‘l | Qisqa tavsif |
|--------|------|----------------|
| `GET` | `/cd/itm/rout/list` | Routing / mapping ro‘yxati |
| `POST` | `/cd/itm/rout/create` | Yangi yozuv |
| `PUT` | `/cd/itm/rout/update` | Mavjud yozuvni yangilash |
| `PUT` | `/cd/itm/rout/seq-update` | **Ketma-ketlik (tartib) yangilanishi** — UI dagi yuqori/pastki strelkalar |
| `DELETE` | `/cd/itm/rout/delete` | Yozuvni o‘chirish |

### `GET /cd/itm/rout/list` (Itm Rout List) — Swagger

**Maqsad:** Berilgan **품목코드** (`itm_cd`) bo‘yicha mahsulotga biriktirilgan **routing / jarayon** qatorlari. Ustunlar **공정유형** (`ProcessTypeRow`: `rout_cd`, `rout_nm`) va **제품&유형 맵핑** (`MappingRow`: `rout_seq`, `prod_clss_*`, `loc_cd` va hokazo) bilan moslash uchun ishlatiladi.

#### Parametrlar (query)

| Nom | Joylashuv | Tur | Majburiy | Tavsif |
|-----|-----------|-----|----------|--------|
| `itm_cd` | `query` | `string` | **ha** | 품목코드 (tanlangan mahsulot kodi) |

#### Javob `200` — `application/json`

```json
{
  "items": [
    {
      "rn": 0,
      "chnl_cd": "",
      "itm_cd": "",
      "itm_nm": "",
      "rout_cd": "",
      "rout_nm": "",
      "rout_seq": 0,
      "prod_clss_cd": "",
      "prod_clss_nm": "",
      "loc_cd": "",
      "upd_usr_id": ""
    }
  ],
  "count": 0
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `items` | `array` | Qatorlar ro‘yxati |
| `items[].rn` | `number` | Qator raqami |
| `items[].chnl_cd` | `string` | Channel code |
| `items[].itm_cd` | `string` | 품목코드 |
| `items[].itm_nm` | `string` | 품명 |
| `items[].rout_cd` | `string` | 공정 (routing) kodi |
| `items[].rout_nm` | `string` | 공정 nomi |
| `items[].rout_seq` | `number` | Tartib raqami — **reorder** / `seq-update` bilan bog‘liq |
| `items[].prod_clss_cd` | `string` | Mahsulot toifasi kodi |
| `items[].prod_clss_nm` | `string` | Mahsulot toifasi nomi |
| `items[].loc_cd` | `string` | Joy / sex kod (workshop) |
| `items[].upd_usr_id` | `string` | Oxirgi yangilagan foydalanuvchi |
| `count` | `number` | Jami yozuvlar soni |

### `POST /cd/itm/rout/create` (Itm Rout Create) — Swagger

**Maqsad:** Mahsulotga yangi **jarayon (routing) ↔ mahsulot toifasi** bog‘lanishi qo‘shish. **`rout_seq`** va **`rout_itm_cd`** so‘rovda yo‘q — server **`200`** javobida qaytaradi.

#### Parametrlar

Path / query **yo‘q**.

#### Request body — `application/json` (majburiy)

```json
{
  "itm_cd": "",
  "rout_cd": "",
  "prod_clss_cd": ""
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `itm_cd` | `string` | 품목코드 |
| `rout_cd` | `string` | 공정 (routing) kodi |
| `prod_clss_cd` | `string` | Mahsulot toifasi kodi |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "rout_cd": "",
  "rout_seq": 0,
  "rout_itm_cd": ""
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `rtn_cd` | `string` | Natija kodi |
| `rtn_msg` | `string` | Xabar |
| `itm_cd` | `string` | 품목코드 |
| `rout_cd` | `string` | Routing kodi |
| `rout_seq` | `number` | Tayinlangan tartib raqami |
| `rout_itm_cd` | `string` | Routing–mahsulot bog‘lanishi identifikatori (backend) |

| HTTP kod | Tavsif |
|----------|--------|
| `422` | Validation Error (Swagger da bo‘lsa) |

### `DELETE /cd/itm/rout/delete` (Itm Rout Delete) — Swagger

**Maqsad:** Mahsulotga biriktirilgan bitta **routing** qatorini o‘chirish. Qator kaliti: **`itm_cd` + `rout_cd` + `rout_seq`** (GET `list` dan kelgan qator bilan mos).

#### Parametrlar

Path / query **yo‘q**.

#### Request body — `application/json` (majburiy)

```json
{
  "itm_cd": "",
  "rout_cd": "",
  "rout_seq": 0
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `itm_cd` | `string` | 품목코드 |
| `rout_cd` | `string` | 공정 (routing) kodi |
| `rout_seq` | `number` | O‘chiriladigan qator tartibi |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "rout_cd": "",
  "rout_seq": 0
}
```

| HTTP kod | Tavsif |
|----------|--------|
| `422` | Validation Error |

### `PUT /cd/itm/rout/update` (Itm Rout Update) — Swagger

**Maqsad:** Routing yozuvini yangilash (minimal body). **`PUT …/seq-update`** dan farq — quyidagi jadval va **`PUT /cd/itm/rout/seq-update`** bo‘limi.

#### Parametrlar

Path / query **yo‘q**.

#### Request body — `application/json` (majburiy)

```json
{
  "itm_cd": "",
  "rout_seq": 0
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `itm_cd` | `string` | 품목코드 |
| `rout_seq` | `number` | Yangilanadigan routing tartibi |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "rout_seq": 0
}
```

| HTTP kod | Tavsif |
|----------|--------|
| `422` | Validation Error |

### UI bilan bog‘lash (reja)

| Panel | Asosiy operatsiyalar |
|--------|----------------------|
| 공정유형 | `GET list`; **`POST …/create`**; **`PUT …/update`** (`itm_cd`, `rout_seq`); tartib: **`PUT …/seq-update`** (`itm_cd`, `rout_cd`, `rout_seq`); **`DELETE …/delete`** |
| 제품&유형 맵핑 | `GET list` + **`POST create`**; tartib (chevron): **`PUT seq-update`** (`itm_cd`, `rout_cd`, `rout_seq`); boshqa tahrir: **`PUT update`**; o‘chirish: **`DELETE delete`** |

### `PUT /cd/itm/rout/seq-update` (Itm Rout Seq Update) — Swagger

**Maqsad:** Bitta routing qatori uchun **tartib (`rout_seq`)** ni yangilash — odatda UI dagi **reorder** (yuqori/pastki strelkalar) saqlanganda.

#### Parametrlar

Path / query **yo‘q**.

#### Request body — `application/json` (majburiy)

```json
{
  "itm_cd": "",
  "rout_cd": "",
  "rout_seq": 0
}
```

| Maydon | Tur | Izoh |
|--------|-----|------|
| `itm_cd` | `string` | 품목코드 |
| `rout_cd` | `string` | 공정 (routing) kodi |
| `rout_seq` | `number` | Yangi tartib raqami |

#### Javob `200` — `application/json`

```json
{
  "rtn_cd": "",
  "rtn_msg": "",
  "itm_cd": "",
  "rout_cd": "",
  "rout_seq": 0
}
```

| HTTP kod | Tavsif |
|----------|--------|
| `422` | Validation Error |

#### `PUT …/update` bilan farq

| Endpoint | Request body (Swagger) | Vazifa |
|----------|-------------------------|--------|
| **`PUT /cd/itm/rout/update`** | `itm_cd`, `rout_seq` | Minimal yangilash (faqat mahsulot + tartib) |
| **`PUT /cd/itm/rout/seq-update`** | `itm_cd`, `rout_cd`, `rout_seq` | Aniq **routing qatori** bo‘yicha tartibni qayta o‘rnatish |

---

## 3. Xatoliklar va cache (React Query)

- Standart HTTP kodlari: `4xx` validatsiya/ruxsat, `5xx` server.
- Muvaffaqiyatdan keyin tegishli **query key** larni invalidate qilish (`list`, kerak bo‘lsa `detail`) — loyiha `FSD-REACT-QUERY-STRATEGY.md` ga muvofiq.

---

## 4. Keyingi qadam

1. Backend Swagger ochiq bo‘lsa — har bir endpoint uchun **request/response schema** ni shu faylga yoki `types.ts` ga ko‘chirish.
2. `queries.ts` / `api.service.ts` — endpointlar bo‘yicha `useQuery` / `useMutation` ulash.
3. Eski `GET /cd/item` (product-groups/product-master-management) bilan nom yoki ma’lumot manbai farqi bo‘lsa — migratsiya jadvali yozish.

---

*Oxirgi yangilanish: `PUT /cd/itm/rout/seq-update` Swagger ga mos qo‘shildi; `update` bilan farq jadvali qo‘shildi.*
