# Lessons Learned

## DevExtreme
- `cellRender` without `dataField`: always add `calculateCellValue={() => null}`
- Batch mode editing: `onRowUpdating` does NOT fire automatically,
  call `gridRef.current?.instance().saveEditData()` before saving
- `selection={{ mode: "single" }}` required for row highlight

## API Patterns
- Response shapes vary per endpoint: check wrapper before `assertOk`
  - Direct array: `GET /cd/eq`
  - `{ result, data }`: `GET /cd/mold`
  - `{ rtnCd, data }`: most MAN/QLT endpoints
- `inspSeq` comes as string from API — keep as string for DELETE body
- `insertList`/`updateList`/`deleteList` must be separate arrays, never flat list

## React/TypeScript
- DevExtreme + React closure problem: wrap `cellRender` in `useMemo`,
  move factory functions outside component
- Always use `?? ""` instead of `null` for optional string fields in API body

## Workflow
- Always check `enabled: !!selectedRow` before firing dependent queries
- Two simultaneous queries (`inspTpCd` S+N) → use single query with active toggle
