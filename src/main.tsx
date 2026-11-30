import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { AuthProvider } from "./contexts/AuthContext";
import { ServerProvider } from "./contexts/ServerContext";
import { ToastProvider } from "./contexts/ToastContext";
import { AchievementProvider } from "./contexts/AchievementContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ErrorBoundary } from "./components/ErrorBoundary";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <AchievementProvider>
          <AuthProvider>
            <ServerProvider>
              <ThemeProvider>
                <App />
              </ThemeProvider>
            </ServerProvider>
          </AuthProvider>
        </AchievementProvider>
      </ToastProvider>
    </ErrorBoundary>
  </StrictMode>
);
