import { RouterProvider } from "react-router";
import { router } from "./routes/routes";
import { ReactQueryProvider } from "./providers/react-query";
import { Toaster } from "sonner";

function App() {
  return (
    <ReactQueryProvider>
      <RouterProvider router={router} />
      <Toaster richColors position="top-right" />
    </ReactQueryProvider>
  );
}

export default App;
