"use client";

import { useSidebar } from "@/context/SidebarContext";
import Header from "@/components/Header";
import SideBar from "@/components/SideBar";
import { Provider } from "react-redux";
import { store } from "@/store";

const DashboardContent = ({ children }: { children: React.ReactNode }) => {
  const { isOpen, isMobile } = useSidebar();

  return (<Provider store={store}>
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950">
      <SideBar />
      <div
        className={`transition-[margin-left] duration-500 ease-in-out relative ${
          !isMobile ? (isOpen ? "md:ml-64" : "md:ml-[68px]") : "ml-0"
        }`}
        style={{
          transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <Header />
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div></Provider>
  );
};

export default DashboardContent;
