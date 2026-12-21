import type { DataGridRef } from "devextreme-react/cjs/data-grid";
import { exportDataGrid } from "devextreme/excel_exporter";
import { Workbook } from "exceljs";
import { useCallback, useRef } from "react";
import saveAs from "file-saver";
import type { ContextMenuPreparingEvent } from "devextreme/ui/data_grid";

export const useExportAsDocs = <T>(selectedRow?: T) => {
  const gridRef = useRef<DataGridRef>(null);
  const selectedRowRef = useRef(selectedRow);
  selectedRowRef.current = selectedRow;

  const exportGridToExcel = useCallback(async (selectedRowsOnly: boolean) => {
    const grid = gridRef.current?.instance();
    if (!grid) return;

    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet("Login Status");

    await exportDataGrid({
      component: grid,
      worksheet,
      autoFilterEnabled: true,
      selectedRowsOnly,
    });

    const buffer = await workbook.xlsx.writeBuffer();

    saveAs(
      new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      selectedRowsOnly ? "login-status-selected.xlsx" : "login-status-all.xlsx",
    );
  }, []);

  const handleContextMenuPreparing = useCallback((e: ContextMenuPreparingEvent) => {
    if (e.target !== "content") return;

    e.items = e.items || [];

    e.items.push(
      {
        text: "Export all data to Excel",
        onItemClick: () => {
          void exportGridToExcel(false);
        },
      },
      {
        text: "Export selected rows to Excel",
        disabled: !selectedRowRef.current,
        onItemClick: () => {
          void exportGridToExcel(true);
        },
      },
    );
  }, [exportGridToExcel]);

  return { gridRef, handleContextMenuPreparing };
};
