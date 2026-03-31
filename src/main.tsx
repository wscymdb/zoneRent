import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { ConfigProvider } from "antd";
import router from "../router";
import "normalize.css";

const shadcnTheme = {
  token: {
    colorPrimary: "#0f172a", // Slate-900
    colorInfo: "#0f172a",
    borderRadius: 6,
    colorTextBase: "#020817",
    colorBgLayout: "#f8fafc",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    controlHeight: 40,
  },
  components: {
    Button: {
      fontWeight: 500,
      boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
      colorBorder: "#e2e8f0", // border-input
    },
    Input: {
      colorBorder: "#e2e8f0",
      activeBorderColor: "#94a3b8",
    },
    Select: {
      colorBorder: "#e2e8f0",
    },
    Drawer: {
      colorBgElevated: "rgba(255, 255, 255, 0.95)",
    },
    Modal: {
      borderRadiusLG: 10,
    },
    Tooltip: {
      colorBgDefault: "#0f172a",
      colorTextLightSolid: "#ffffff",
    },
    Segmented: {
      colorBgLayout: "#f1f5f9",
      itemSelectedBg: "#ffffff",
      itemSelectedColor: "#020817",
    },
  },
};

createRoot(document.getElementById("root")!).render(
  <ConfigProvider theme={shadcnTheme}>
    <RouterProvider router={router} />
  </ConfigProvider>,
);
