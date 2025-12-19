import { Video, Film, Music, Download } from "lucide-react";
import { useUIStore } from "@/stores";
import { cn } from "@/utils";

const tabs = [
  { id: "video" as const, label: "Video", icon: Video },
  { id: "intro" as const, label: "Intro", icon: Film },
  { id: "music" as const, label: "Music", icon: Music },
  { id: "export" as const, label: "Export", icon: Download },
];

export function TabNavigation() {
  const { activeTab, setActiveTab } = useUIStore();

  return (
    <nav className="flex space-x-1">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive
                ? "bg-indigo-100 text-indigo-700"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            )}
          >
            <Icon className="w-4 h-4" />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
