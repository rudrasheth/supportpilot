import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/index.js';
import { RequireAuth } from './features/auth/RequireAuth.jsx';
import { AppLayout } from './features/layout/AppLayout.jsx';
import { BotLayout } from './features/layout/BotLayout.jsx';
import { AccountPage } from './pages/AccountPage.jsx';
import { BotsPage } from './pages/BotsPage.jsx';
import { ConversationsPage } from './pages/ConversationsPage.jsx';
import { HandoffsPage } from './pages/HandoffsPage.jsx';
import { InstallPage } from './pages/InstallPage.jsx';
import { KnowledgePage } from './pages/KnowledgePage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { PlaygroundPage } from './pages/PlaygroundPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { TranscriptPage } from './pages/TranscriptPage.jsx';
import { UnansweredPage } from './pages/UnansweredPage.jsx';

// Opt in to React Router v7 behaviour now, so upgrading later changes nothing.
export const ROUTER_FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true };

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Client errors (401, 404, 400) won't fix themselves; only retry server or network trouble.
      retry: (failureCount, error) =>
        failureCount < 2 && !(error?.status >= 400 && error.status < 500),
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter future={ROUTER_FUTURE}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route path="/bots" element={<BotsPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/bots/:botId" element={<BotLayout />}>
                <Route index element={<OverviewPage />} />
                <Route path="knowledge" element={<KnowledgePage />} />
                <Route path="playground" element={<PlaygroundPage />} />
                <Route path="conversations" element={<ConversationsPage />} />
                <Route path="conversations/:conversationId" element={<TranscriptPage />} />
                <Route path="unanswered" element={<UnansweredPage />} />
                <Route path="handoffs" element={<HandoffsPage />} />
                <Route path="install" element={<InstallPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
