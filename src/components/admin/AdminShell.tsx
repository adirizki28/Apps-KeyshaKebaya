"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

interface AdminSidebarContextValue {
  openSidebar: () => void;
}

const AdminSidebarContext = createContext<AdminSidebarContextValue>({
  openSidebar: () => {},
});

export function useAdminSidebar() {
  return useContext(AdminSidebarContext);
}

export function AdminShell({
  adminName,
  adminAvatarUrl,
  children,
}: {
  adminName: string;
  adminAvatarUrl?: string | null;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AdminSidebarContext.Provider
      value={{ openSidebar: () => setSidebarOpen(true) }}
    >
      <div className="relative mx-auto min-h-screen w-full max-w-md overflow-x-clip bg-card text-foreground">
        <AdminSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          adminName={adminName}
          adminAvatarUrl={adminAvatarUrl}
        />
        <main className="w-full">{children}</main>
      </div>
    </AdminSidebarContext.Provider>
  );
}
