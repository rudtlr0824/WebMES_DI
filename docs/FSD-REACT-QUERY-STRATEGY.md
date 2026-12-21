# FSD + React Query: Strategy va Qo‘llanma

Manba: [Feature-Sliced Design — Usage with React Query](https://feature-sliced.design/docs/guides/tech/with-react-query)

---

## 1. “Where to put the keys” muammosi

React Query da **query key** lar refetch, invalidation va cache boshqaruvida ishlatiladi. Ularni qayerda saqlash — FSD da quyidagicha hal qilinadi.

### Yechim A — Entity bo‘yicha (tavsiya etiladi)

Agar loyihada **entity** lar ajratilgan bo‘lsa va har bir so‘rov bitta entity ga tegishli bo‘lsa, key lar va so‘rovlar **entity** ostida joylashtiriladi:

```
src/
├── app/
├── pages/
├── entities/
│   └── {entity}/                    # masalan: product-group, user, order
│       └── api/
│           ├── {entity}.queries.ts   # Query factory (key lar + queryOptions)
│           ├── get-{entity}.ts      # GET so‘rov
│           ├── create-{entity}.ts   # POST
│           ├── update-{entity}.ts   # PATCH/PUT
│           └── delete-{entity}.ts    # DELETE
├── features/
├── widgets/
└── shared/
```

**Query factory** — barcha query key lar va `queryOptions` larning bitta joyda to‘plami. Har bir entity uchun bitta `{entity}.queries.ts` faylida:

- `all()` — barcha cache ni invalidate qilish uchun asosiy key
- `lists()` — ro‘yxat so‘rovlari uchun key
- `list(params)` — `queryOptions` (queryKey + queryFn)
- `details()` — detail so‘rovlari uchun key
- `detail(params)` — bitta yozuv uchun `queryOptions`

### Yechim B — Shared da saqlash

Entity ajratish mantiqan to‘g‘ri kelmasa (masalan, document, background-jobs kabi umumiy API lar bo‘lsa):

```
src/shared/
└── api/
    ├── queries/
    │   ├── document.ts
    │   └── background-jobs.ts
    └── index.ts   # re-export
```

---

## 2. Mutation lar qayerda

**Query lar bilan mutation larni aralashtirmaslik** kerak.

| Variant | Qayerda | Qachon ishlatish |
|--------|---------|-------------------|
| **1** | Feature/entity ning `api` segmentida custom hook | `useUpdateTitle`, `useCreateOrder` — murakkab onSuccess/invalidation kerak bo‘lsa |
| **2** | Entity/Shared da faqat `mutationFn` (API funksiya), komponentda `useMutation` | Oddiy create/update/delete, invalidation soddagina bo‘lsa |

---

## 3. Query factory tuzilishi

**Query factory** — key lar va so‘rovlar uchun yagona nuqta.

```ts
// entities/post/api/post.queries.ts
import { queryOptions, keepPreviousData } from "@tanstack/react-query";
import { getPosts } from "./get-posts";
import { getDetailPost } from "./get-detail-post";

export const postQueries = {
  all: () => ["posts"],
  lists: () => [...postQueries.all(), "list"],
  list: (page: number, limit: number) =>
    queryOptions({
      queryKey: [...postQueries.lists(), page, limit],
      queryFn: () => getPosts(page, limit),
      placeholderData: keepPreviousData,
    }),
  details: () => [...postQueries.all(), "detail"],
  detail: (id?: number) =>
    queryOptions({
      queryKey: [...postQueries.details(), id],
      queryFn: () => getDetailPost({ id }),
      staleTime: 5000,
    }),
};
```

**Foydalanish:**

```tsx
const { data } = useQuery(postQueries.detail(id));
// yoki
queryClient.invalidateQueries({ queryKey: postQueries.lists() });
```

---

## 4. MES loyihasi uchun step-by-step strategy

### Step 0: Hozirgi holat

- `app/providers/react-query.tsx` — QueryClient bor, default sozlamalar yo‘q.
- `entities/` — auth, documents, drawings mavjud; API/query struktura yo‘q.
- `useQuery` / `useMutation` hali ishlatilmagan.

### Step 1: Shared API qatlami

1. **`src/shared/api/query-client.ts`**  
   - `QueryClient` yaratish, `staleTime`, `gcTime` kabi default sozlamalar.
2. **`src/shared/api/base.ts`** (yoki mavjud axios instance)  
   - Barcha so‘rovlar uchun asosiy client (base URL, headers, interceptors).
3. **`app/providers/react-query.tsx`**  
   - Provider da shu `queryClient` dan foydalanish.

### Step 2: Birinchi entity uchun namuna (masalan Product Group)

1. **`src/entities/product-group/api/`** yaratish:
   - **`types.ts`** — response/dto tiplar.
   - **`get-product-groups.ts`** — ro‘yxat (GET).
   - **`get-product-group-detail.ts`** — bitta yozuv (GET).
   - **`product-group.queries.ts`** — query factory (key lar + `queryOptions`).
   - **`index.ts`** — public API (faqat keraklilarini export).

2. **Query factory namuna:**

```ts
// product-group.queries.ts
export const productGroupQueries = {
  all: () => ["product-group"],
  lists: () => [...productGroupQueries.all(), "list"],
  list: (majorCode?: string) =>
    queryOptions({
      queryKey: [...productGroupQueries.lists(), majorCode],
      queryFn: () => getProductGroups(majorCode),
    }),
  details: () => [...productGroupQueries.all(), "detail"],
  detail: (id: string) =>
    queryOptions({
      queryKey: [...productGroupQueries.details(), id],
      queryFn: () => getProductGroupDetail(id),
    }),
};
```

3. **Sahifada ishlatish:**  
   `pages/.../product-group-management` da mock o‘rniga `useQuery(productGroupQueries.list(selectedMajorCode))` (yoki kerak bo‘lsa `detail`).

### Step 3: Keyingi entity lar

- Har bir backend entity (user, order, product-master, business-partner, …) uchun:
  - `entities/{entity}/api/` ostida:
    - `get-*.ts`, `create-*.ts`, `update-*.ts`, `delete-*.ts` (keraklilarini).
    - `{entity}.queries.ts` — query factory.
  - Sahifa/feature da faqat `useQuery(entityQueries....)` va kerak bo‘lsa `useMutation`.

### Step 4: Mutation lar

- **Oddiy:** API funksiyasi `entities/{entity}/api/` da, komponentda `useMutation({ mutationFn: api.createX })` va `onSuccess` da `queryClient.invalidateQueries(entityQueries.lists())`.
- **Murakkab:** Feature/entity da `api/use-update-*.ts` kabi hook, ichida `useMutation` + aniq invalidation va optimistic update.

### Step 5: Key larni boshqarish

- Barcha key lar faqat **query factory** orqali: `entityQueries.lists()`, `entityQueries.detail(id)`.
- Invalidation/cancel refetch ham shu key lar orqali: `invalidateQueries({ queryKey: entityQueries.lists() })`.
- Yangi so‘rov qo‘shish = factory ga yangi method (masalan `listFiltered(filters)`).

---

## 5. Qisqa xulosa

| Savol | Javob (FSD + React Query) |
|-------|---------------------------|
| Query key lar qayerda? | `entities/{entity}/api/{entity}.queries.ts` (query factory) |
| So‘rov funksiyalari qayerda? | Xuddi shu `api/` da: `get-*.ts`, `create-*.ts` va h.k. |
| Mutation qayerda? | Hook sifatida feature/entity api da yoki API funksiya + komponentda `useMutation` |
| Cache / invalidation qanday? | Faqat factory dagi key lar orqali: `invalidateQueries({ queryKey: entityQueries.lists() })` |

Agar xohlasangiz, keyingi qadamda `product-group` yoki boshqa bitta entity uchun aniq fayl nomlari va `get-*`, `*.queries.ts` kodini loyihadagi path larga moslab yozib beraman.
