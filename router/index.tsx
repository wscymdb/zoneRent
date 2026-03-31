import Home from "@/pages/Home";
import { createBrowserRouter } from "react-router";

const router = createBrowserRouter([
  {
    index: true,
    path: "/",
    Component: Home,
    handle: {
      title: "Home",
    },
  },
]);

export default router;
