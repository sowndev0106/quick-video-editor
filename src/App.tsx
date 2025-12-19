import { Toaster } from "react-hot-toast";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout";
import { MusicGallery, VideoGallery, IntroGallery } from "@/components/gallery";
import { CategoryManager } from "@/components/category";
import { ExportPanel } from "@/components/export";
import { AudioPlayer } from "@/components/player";
import { useUIStore } from "@/stores";
import { useKeyboardShortcuts } from "@/hooks";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

function AppContent() {
  const { activeTab } = useUIStore();

  // Enable keyboard shortcuts
  useKeyboardShortcuts();

  return (
    <AppLayout>
      {activeTab === "video" && <VideoGallery />}
      {activeTab === "intro" && <IntroGallery />}
      {activeTab === "music" && <MusicGallery />}
      {activeTab === "export" && <ExportPanel />}

      {/* Modals */}
      <CategoryManager />
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
      <AudioPlayer />
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "#363636",
            color: "#fff",
          },
        }}
      />
    </QueryClientProvider>
  );
}

export default App;
