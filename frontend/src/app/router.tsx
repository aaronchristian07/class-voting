import {
  createBrowserRouter,
  redirect
} from "react-router";
import ClientPage from "../pages/ClientPage";
import HostPage from "../pages/HostPage";
import HostLoginPage from "../pages/HostLoginPage";

const router = createBrowserRouter([
  {
    path: "/auth/login",
    element: <HostLoginPage />
  },
  {
    path: "/vote",
    element: <ClientPage />,
  },
  {
    path: "/host",
    element: <HostPage />,
  },
  {
    path: "/",
    loader: () => redirect("/vote"),
  }
]);

export default router;