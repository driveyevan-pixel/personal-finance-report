// Force dynamic rendering — avoids static generation OOM during build
export const dynamic = "force-dynamic";

import Dashboard from "./components/Dashboard";

export default function Home() {
  return <Dashboard />;
}
