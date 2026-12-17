import {
  createBrowserRouter,
  redirect
} from "react-router";
import ClientPage from "../pages/ClientPage";
import HostPage from "../pages/HostPage";

const router = createBrowserRouter([
  {
    path: "/vote",
    Component: ClientPage,
  },
  {
    path: "/host",
    Component: HostPage,
  },
  {
    path: "/",
    loader: () => redirect("/vote"),
  }
]);

export default router;