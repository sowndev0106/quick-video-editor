import { ReactNode } from "react";
import { TabNavigation } from "./TabNavigation";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header with tabs */}
      <header className="bg-white border-b border-gray-200 px-6 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Quick Video Editor</h1>
          <TabNavigation />
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main area */}
        <main className="flex-1 overflow-auto p-6">{children}</main>

        {/* Sidebar - selected songs */}
        <Sidebar />
      </div>

      {/* Status bar */}
      <StatusBar />
    </div>
  );
}
