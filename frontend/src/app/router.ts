import {
  createBrowserRouter,
  redirect
} from "react-router";
import ClientPage from "../pages/ClientPage";

const router = createBrowserRouter([
  {
    path: "/vote",
    Component: ClientPage,
  },
  {
    path: "/",
    loader: () => redirect("/vote"),
  }
]);

export default router;