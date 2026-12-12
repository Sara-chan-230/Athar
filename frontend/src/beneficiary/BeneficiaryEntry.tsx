import { Navigate, Route, Routes } from "react-router-dom";
import { getAuthUser } from "../services/authService";
import { BeneficiaryProvider } from "./BeneficiaryStore";
import BeneficiaryShell from "./components/BeneficiaryShell";
import BeneficiaryDashboardPage from "./pages/BeneficiaryDashboardPage";
import BeneficiaryAidRequestsPage from "./pages/BeneficiaryAidRequestsPage";
import BeneficiaryDistributionsPage from "./pages/BeneficiaryDistributionsPage";
import BeneficiaryProfilePage from "./pages/BeneficiaryProfilePage";
import BeneficiaryNotificationsPage from "./pages/BeneficiaryNotificationsPage";
import BeneficiarySettingsPage from "./pages/BeneficiarySettingsPage";
import { BeneficiaryToastRegion } from "./components/BeneficiaryPageParts";
import "../admin/styles/admin.css";
import "./styles/beneficiary.css";

export default function BeneficiaryEntry() {
  const user = getAuthUser();
  if (!user) return <Navigate to="/login" state={{ from: "/beneficiary" }} replace />;
  if (user.role !== "beneficiary") return <Navigate to="/" replace />;

  return <BeneficiaryProvider user={user}>
    <div className="athar-admin beneficiary-admin">
      <BeneficiaryShell>
        <Routes>
          <Route index element={<BeneficiaryDashboardPage />} />
          <Route path="requests" element={<BeneficiaryAidRequestsPage />} />
          <Route path="distributions" element={<BeneficiaryDistributionsPage />} />
          <Route path="profile" element={<BeneficiaryProfilePage />} />
          <Route path="notifications" element={<BeneficiaryNotificationsPage />} />
          <Route path="settings" element={<BeneficiarySettingsPage />} />
          <Route path="*" element={<Navigate to="/beneficiary" replace />} />
        </Routes>
      </BeneficiaryShell>
      <BeneficiaryToastRegion />
    </div>
  </BeneficiaryProvider>;
}
