import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import TicketsPage from "./pages/TicketsPage";
import NewTicketPage from "./pages/NewTicketPage";
import TicketDetailsPage from "./pages/TicketDetailsPage";
import HistoryPage from "./pages/HistoryPage";
import UsersPage from "./pages/UsersPage";
import UserDetailPage from "./pages/UserDetailPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";

const queryClient = new QueryClient();

const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/", element: <Index /> },
      { path: "/tickets", element: <TicketsPage /> },
      { path: "/tickets/new", element: <NewTicketPage /> },
      { path: "/tickets/:id", element: <TicketDetailsPage /> },
      { path: "/history", element: <ProtectedRoute adminOnly><HistoryPage /></ProtectedRoute> },
      { path: "/users", element: <ProtectedRoute adminOnly><UsersPage /></ProtectedRoute> },
  { path: "/users/:id", element: <ProtectedRoute adminOnly><UserDetailPage /></ProtectedRoute> },
      { path: "/settings", element: <ProtectedRoute adminOnly><SettingsPage /></ProtectedRoute> },
    ]
  },
  { path: "*", element: <NotFound /> }
]);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
