import { type BaseProps } from "@/shared/types/base-props";
import { UnsavedChangesGuard } from "@/shared/components/unsaved-changes-guard";
import { Header } from "@/widgets/header/Header";
import { Sidebar } from "@/widgets/sidebar/ui/Sidebar";
import { Navbar } from "@/widgets/navbar/ui/Navbar";
import "./app-layout.scss";

export const AppLayout = ({ children }: BaseProps) => {
  return (
    <div className="app__layout">
      <UnsavedChangesGuard />
      <Header />
      <div className="app__layout-sidebar">
        <Sidebar />
        <div className="app__layout-navbar">
          <Navbar />
          <div className="app__layout-content">{children}</div>
        </div>
      </div>
    </div>
  );
};
