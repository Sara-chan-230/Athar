import { Navigate, Route, Routes } from "react-router-dom";
import { AdminProvider } from "./state/AdminStore";
import AdminLoader from "./components/AdminLoader";
import AdminShell from "./components/AdminShell";
import Toasts from "./components/ui/Toasts";
import OverviewPage from "./pages/OverviewPage";
import CampaignsAdminPage from "./pages/CampaignsAdminPage";
import DonationsAdminPage from "./pages/DonationsAdminPage";
import VolunteeringAdminPage from "./pages/VolunteeringAdminPage";
import AidRequestsAdminPage from "./pages/AidRequestsAdminPage";
import AidRequestReviewPage from "./pages/AidRequestReviewPage";
import DistributionsAdminPage from "./pages/DistributionsAdminPage";
import CommunityAdminPage from "./pages/CommunityAdminPage";
import UsersAdminPage from "./pages/UsersAdminPage";
import AnalyticsAdminPage from "./pages/AnalyticsAdminPage";
import SettingsAdminPage from "./pages/SettingsAdminPage";
import "./styles/admin.css";

export default function AdminEntry() {
  return (
    <AdminProvider>
      <div className="athar-admin">
        <AdminLoader />
        <AdminShell>
          <Routes>
            <Route index element={<OverviewPage />} />
            <Route path="campaigns" element={<CampaignsAdminPage />} />
            <Route path="donations" element={<DonationsAdminPage />} />
            <Route path="volunteering" element={<VolunteeringAdminPage />} />
            <Route path="aid-requests" element={<AidRequestsAdminPage />} />
            <Route path="aid-requests/:id" element={<AidRequestReviewPage />} />
            <Route path="distributions" element={<DistributionsAdminPage />} />
            <Route path="community" element={<CommunityAdminPage />} />
            <Route path="users" element={<UsersAdminPage />} />
            <Route path="analytics" element={<AnalyticsAdminPage />} />
            <Route path="settings" element={<SettingsAdminPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </AdminShell>
        <Toasts />
      </div>
    </AdminProvider>
  );
}
