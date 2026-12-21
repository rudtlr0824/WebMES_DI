import { FilterGroup } from "@/features/filter";
import { MoldCodeTable } from "./ui/Table";

export const MoldCodeManagement = () => {
  return (
    <div className="layout">
      <FilterGroup startDate={false} endDate={false} search={true} />
      <main className="page-wrapper container">
        <MoldCodeTable />
      </main>
    </div>
  );
};
