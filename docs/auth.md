# Auth logikasi strategiyasi

Bu hujjat tizim autentifikatsiyasi (login, token, refresh, logout) qanday ishlashi va frontend da qanday amalga oshirish kerakligini step-by-step tavsiflaydi.

---

## 1. API endpoint lar

| Metod | Path | Maqsad |
|-------|------|--------|
| POST | `/auth/login` | Kirish: login + parol orqali `accessToken` va `refreshToken` olish |
| POST | `/auth/refresh` | Token yangilash: `refreshToken` yuborib yangi token jufti olish |
| POST | `/auth/logout` | Bir sessiyadan chiqish: `refreshToken` ni serverga yuborib invalidate qilish |
| POST | `/auth/logout-all` | Barcha qurilmalardan chiqish: `Authorization` header orqali foydalanuvchi sessiyalari bekor qilinadi |

---

## 2. Login (kirish)

### 2.1 So‘rov

- **Metod:** `POST`
- **URL:** `/auth/login`
- **Body (required):** `application/json`

```json
{
  "chnlCd": "C250915-SY",
  "usrId": "**",
  "usrPwd": "*"
}
```

| Field    | Tavsif           |
|----------|------------------|
| `chnlCd` | Kanál kodi       |
| `usrId`  | Foydalanuvchi ID |
| `usrPwd` | Parol            |

### 2.2 Muvaffaqiyatli javob (200)

```json
{
  "rtnCd": "string",
  "rtnMsg": "string",
  "user": {
    "usrId": "string",
    "usrN1stNm": "string"
  },
  "accessToken": "string",
  "refreshToken": "string"
}
```

- **`accessToken`** — qisqa muddatli token; har bir API so‘rovida `Authorization: Bearer <accessToken>` sifatida yuboriladi.
- **`refreshToken`** — uzoqroq muddatli token; `accessToken` muddati tugaganda yangi token jufti olish uchun ishlatiladi.
- **`user`** — foydalanuvchi ma’lumotlari (ID, ism va h.k.).

### 2.3 Xato (422)

Validatsiya xatosi: body noto‘g‘ri yoki maydonlar yetishmasa `detail` massivi qaytadi (masalan `loc`, `msg`, `type`).

### 2.4 Frontend qadamlar

1. Login formadan `chnlCd`, `usrId`, `usrPwd` yig‘iladi.
2. `POST /auth/login` chaqiladi.
3. 200 bo‘lsa:
   - `accessToken` va `refreshToken` saqlanadi (masalan: memory + sessionStorage yoki faqat memory; maxfiy ma’lumotlar uchun xavfsiz usul tanlanadi).
   - `user` global state (Zustand/Context) yoki React Query cache ga yoziladi.
   - Foydalanuvchi asosiy sahifaga yo‘naltiriladi (masalan `/` yoki `/home`).
4. 422 yoki boshqa xato bo‘lsa: xabar ko‘rsatiladi, formada qoladi.

---

## 3. Token saqlash va so‘rovlarda ishlatish

### 3.1 Saqlash

- **accessToken:**  
  - Xavfsiz variant: faqat xotira (state), sahifa yangilansa qayta login.  
  - Qulay variant: `sessionStorage` (tab yopilganda o‘chadi).  
  - **localStorage** maxfiy ma’lumotlar uchun tavsiya etilmaydi (XSS da o‘g‘irlanishi mumkin).
- **refreshToken:**  
  - Agar backend HTTP-only cookie orqali bermasa, `sessionStorage` yoki xotira; muddati uzoqroq bo‘lgani uchun saqlash usuli maxsus tanlanishi kerak.

### 3.2 Har bir API so‘rovida

- Barcha himoyalangan so‘rovlar uchun **`Authorization`** header qo‘shiladi:
  - `Authorization: Bearer <accessToken>`
- Buni `shared/api/base.ts` dagi Axios interceptor orqali avtomatik qo‘shish mumkin: token store dan olinadi va har request ga yoziladi.

---

## 4. Token yangilash (refresh)

### 4.1 So‘rov

- **Metod:** `POST`
- **URL:** `/auth/refresh`
- **Body (required):** `application/json`

```json
{
  "refreshToken": "string"
}
```

### 4.2 Muvaffaqiyatli javob (200)

```json
{
  "rtnCd": "string",
  "rtnMsg": "string",
  "accessToken": "string",
  "refreshToken": "string"
}
```

- Yangi **`accessToken`** va yangi **`refreshToken`** qaytadi (rotating refresh token).
- Saqlangan token lar shu yangi qiymatlar bilan almashtiriladi.

### 4.3 Frontend strategiya

1. **401 (Unauthorized)** yoki accessToken muddati tugaganda:
   - Saqlangan `refreshToken` bilan `POST /auth/refresh` chaqiladi.
2. 200 bo‘lsa:
   - Yangi `accessToken` va `refreshToken` saqlanadi.
   - Muvaffaqiyatsiz bo‘lgan asl so‘rov (agar retry qilinsa) yangi `accessToken` bilan qayta yuboriladi.
3. Refresh 401/422 yoki boshqa xato bersa:
   - Token lar tozalanadi, foydalanuvchi login sahifasiga yo‘naltiriladi.

---

## 5. Logout (bitta sessiyadan chiqish)

### 5.1 So‘rov

- **Metod:** `POST`
- **URL:** `/auth/logout`
- **Body (required):** `application/json`

```json
{
  "refreshToken": "string"
}
```

### 5.2 Javob

- **200:** `{ "rtnCd", "rtnMsg" }` — server sessiyani (refreshToken) invalidate qildi.
- **422:** Validatsiya xatosi (masalan, refreshToken noto‘g‘ri yoki yo‘q).

### 5.3 Frontend qadamlar

1. Saqlangan `refreshToken` ni body da yuborib `POST /auth/logout` chaqiladi (ixtiyoriy: server invalidate qilsin).
2. Lokal tarafda: `accessToken` va `refreshToken` tozalanadi, user state tozalanadi.
3. Foydalanuvchi `/login` ga yo‘naltiriladi.

---

## 6. Logout All (barcha qurilmalardan chiqish)

### 6.1 So‘rov

- **Metod:** `POST`
- **URL:** `/auth/logout-all`
- **Header:** `Authorization: Bearer <accessToken>` (yoki backend da ko‘rsatilgan format).

### 6.2 Javob

- **200:** `{ "rtnCd", "rtnMsg" }` — server ushbu foydalanuvchining barcha sessiyalarini (yoki token larini) bekor qildi.
- **422:** Masalan, `Authorization` yo‘q yoki token noto‘g‘ri/expired.

### 6.3 Frontend qadamlar

1. Joriy `accessToken` bilan `Authorization` header qo‘yib `POST /auth/logout-all` chaqiladi.
2. Keyin lokal token lar va user state tozalanadi.
3. Foydalanuvchi `/login` ga yo‘naltiriladi.

---

## 7. Xato formatlari (umumiy)

**422 Validation Error** — odatda quyidagicha:

```json
{
  "detail": [
    {
      "loc": ["string", 0],
      "msg": "string",
      "type": "string"
    }
  ]
}
```

- `loc` — xato joyi (body/header/param).
- `msg` — xabar.
- `type` — validatsiya turi.

Frontend da `detail` ni o‘qib, foydalanuvchiga tushunarli xabar ko‘rsatish mumkin.

---

## 8. Qisqa ketma-ketlik (flow)

```
Login
  → POST /auth/login (chnlCd, usrId, usrPwd)
  → 200: accessToken, refreshToken, user saqlanadi → asosiy sahifa

Har bir API so‘rov
  → Authorization: Bearer <accessToken>

AccessToken tugasa yoki 401
  → POST /auth/refresh { refreshToken }
  → 200: yangi accessToken, refreshToken saqlanadi, so‘rov qayta uriniladi
  → Xato: token lar tozalanadi → /login

Logout
  → POST /auth/logout { refreshToken } (ixtiyoriy)
  → Lokal token va user tozalanadi → /login

Logout All
  → POST /auth/logout-all (Authorization: Bearer accessToken)
  → Lokal token va user tozalanadi → /login
```

---

## 9. Loyihada keyingi qadamlar

1. **Auth store (Zustand):** `accessToken`, `refreshToken`, `user` va ularni o‘rnatish/tozalash funksiyalari.
2. **API base (shared/api/base.ts):** Request interceptor da `Authorization: Bearer <accessToken>` qo‘shish; response interceptor da 401 da refresh mantiqi yoki login ga yo‘naltirish.
3. **Login sahifa:** Forma → `POST /auth/login` → token va user ni store ga yozish → redirect.
4. **Protected routes:** Token yo‘q bo‘lsa `/login` ga yo‘naltirish.
5. **Refresh hook yoki interceptor:** 401 da `/auth/refresh` chaqirib, yangi token larni saqlash va failed request ni retry qilish.
6. **Logout / Logout All:** Tegishli endpoint chaqirish, store va redirect.

Ushbu hujjat API shartnomasi va umumiy strategiyani belgilaydi; aniq implementatsiya (store nomlari, route lar) loyiha kodingizga qarab tanlanadi.
