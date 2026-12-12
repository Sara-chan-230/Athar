import { Navigate, Route, Routes } from "react-router-dom";
import { getAuthUser } from "../services/authService";
import { HelperProvider } from "./HelperStore";
import HelperShell from "./HelperShell";
import HelperDashboardPage from "./pages/HelperDashboardPage";
import HelperDonationsPage from "./pages/HelperDonationsPage";
import HelperVolunteeringPage from "./pages/HelperVolunteeringPage";
import HelperActivitiesPage from "./pages/HelperActivitiesPage";
import HelperProfilePage from "./pages/HelperProfilePage";
import HelperSettingsPage from "./pages/HelperSettingsPage";
import VolunteerProfilePage from "./pages/VolunteerProfilePage";
import { HelperToastRegion } from "./components/HelperPageParts";
import "../admin/styles/admin.css";
import "./styles/helper.css";

export default function HelperEntry() {
  const user = getAuthUser();
  if (!user) return <Navigate to="/login" state={{ from: "/helper" }} replace />;
  if (user.role !== "helper") return <Navigate to="/" replace />;

  return <HelperProvider user={user}>
    <div className="athar-admin helper-admin">
      <HelperShell>
        <Routes>
          <Route index element={<HelperDashboardPage />} />
          <Route path="donations" element={<HelperDonationsPage />} />
          <Route path="volunteering" element={<HelperVolunteeringPage />} />
          <Route path="activities" element={<HelperActivitiesPage />} />
          <Route path="profile" element={<HelperProfilePage />} />
          <Route path="volunteer-profile" element={<VolunteerProfilePage />} />
          <Route path="settings" element={<HelperSettingsPage />} />
          <Route path="*" element={<Navigate to="/helper" replace />} />
        </Routes>
      </HelperShell>
      <HelperToastRegion />
    </div>
  </HelperProvider>;
}
