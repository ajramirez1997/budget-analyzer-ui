import { RouterProvider } from "react-router-dom"
import { router } from "@/app/router"

/** Root component: mounts the router that owns all layouts and pages. */
export default function App() {
  return <RouterProvider router={router} />
}
