//(dashboard)/Layout.tsx

import { SidebarProvider } from "@/context/SidebarContext";
import DashboardContent from "@/components/DashboardContent";

const DashboardLayout = async ({ children }: { children: React.ReactNode }) => {
 
  return (
    <SidebarProvider>
      <DashboardContent>{children}</DashboardContent>
    </SidebarProvider>
  );
};

export default DashboardLayout;
