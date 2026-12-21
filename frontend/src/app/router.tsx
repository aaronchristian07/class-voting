import {
  createBrowserRouter,
  redirect
} from "react-router";
import ClientPage from "../pages/ClientPage";
import HostPage from "../pages/HostPage";
import LoginPage from "../pages/LoginPage";
import ProtectedRoute from "../pages/ProtectedRoute";

const router = createBrowserRouter([
  {
    path: "/auth/login",
    element: <LoginPage />
  },
  {
    path: "/vote",
    element: <ClientPage />,
  },
  {
    path: "/host",
    element: <ProtectedRoute />,
    children: [
      {
        path: "",
        element: <HostPage />
      }
    ]
  },
  {
    path: "/",
    loader: () => redirect("/vote"),
  }
]);

export default router;