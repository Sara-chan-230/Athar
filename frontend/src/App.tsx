import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      {/* Additional routes (e.g. /donate, /about, /campaigns) plug in here */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
