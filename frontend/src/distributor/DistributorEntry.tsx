import { Navigate, Route, Routes } from "react-router-dom";
import { getAuthUser } from "../services/authService";
import { DistributorProvider } from "./DistributorStore";
import DistributorShell from "./components/DistributorShell";
import DistributorDashboardPage from "./pages/DistributorDashboardPage";
import MyDistributionsPage from "./pages/MyDistributionsPage";
import DeliveryLocationsPage from "./pages/DeliveryLocationsPage";
import DeliveryHistoryPage from "./pages/DeliveryHistoryPage";
import DistributorProfilePage from "./pages/DistributorProfilePage";
import DistributorNotificationsPage from "./pages/DistributorNotificationsPage";
import DistributorSettingsPage from "./pages/DistributorSettingsPage";
import DistributorToasts from "./components/DistributorToasts";
import "../admin/styles/admin.css";
import "./styles/distributor.css";

export default function DistributorEntry() {
  const authUser = getAuthUser();
  if (!authUser) {
    return <Navigate to="/internal/login" replace state={{ accessIssue: "Sign in with an authorized Athar staff account to continue." }} />;
  }
  if (authUser.role !== "distributor") {
    return <Navigate to="/internal/login" replace state={{ accessIssue: "This account can't access the distributor workspace." }} />;
  }

  return (
    <DistributorProvider>
      <div className="athar-admin distributor-admin">
        <DistributorShell>
          <Routes>
            <Route index element={<DistributorDashboardPage />} />
            <Route path="distributions" element={<MyDistributionsPage />} />
            <Route path="locations" element={<DeliveryLocationsPage />} />
            <Route path="history" element={<DeliveryHistoryPage />} />
            <Route path="profile" element={<DistributorProfilePage />} />
            <Route path="notifications" element={<DistributorNotificationsPage />} />
            <Route path="settings" element={<DistributorSettingsPage />} />
            <Route path="*" element={<Navigate to="/distributor" replace />} />
          </Routes>
        </DistributorShell>
        <DistributorToasts />
      </div>
    </DistributorProvider>
  );
}
