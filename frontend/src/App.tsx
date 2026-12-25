import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";
import { AppLayout } from "./layouts/AppLayout";
import { AllDocumentsPage } from "./pages/AllDocumentsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { NoteEditorPage } from "./pages/NoteEditorPage";
import { RecentFilesPage } from "./pages/RecentFilesPage";
import { RegisterPage } from "./pages/RegisterPage";
import { SettingsPage } from "./pages/SettingsPage";
import { StarredPage } from "./pages/StarredPage";
import { TrashPage } from "./pages/TrashPage";
import { WorkspacePage } from "./pages/WorkspacePage";

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Protected Workspace Routes */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route
                  path="/academics"
                  element={<WorkspacePage workspace="academics" />}
                />
                <Route
                  path="/academics/folder/:folderId"
                  element={<WorkspacePage workspace="academics" />}
                />
                <Route
                  path="/placement"
                  element={<WorkspacePage workspace="placement" />}
                />
                <Route
                  path="/placement/folder/:folderId"
                  element={<WorkspacePage workspace="placement" />}
                />
                <Route path="/starred" element={<StarredPage />} />
                <Route path="/recent" element={<RecentFilesPage />} />
                <Route path="/documents" element={<AllDocumentsPage />} />
                <Route path="/trash" element={<TrashPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/notes/:noteId" element={<NoteEditorPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
