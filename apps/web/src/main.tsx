import ReactDOM from "react-dom/client";
import { RouterProvider, createHashHistory } from "@tanstack/react-router";
import { getRouter, type AppRouter } from "./router";

const hashHistory = createHashHistory();
const router = getRouter(hashHistory);

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}

const rootElement = document.getElementById("app")!;

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<RouterProvider router={router} />);
}
