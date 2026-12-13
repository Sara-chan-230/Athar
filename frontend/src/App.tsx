import { type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PageTransition from "./components/ui/PageTransition";
import Home from "./pages/Home";
import AboutPage from "./pages/AboutPage";
import FaqPage from "./pages/FaqPage";
import ContactPage from "./pages/ContactPage";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";
import AuthPage from "./pages/AuthPage";
import InternalLoginPage from "./pages/InternalLoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import CampaignsPage from "./pages/CampaignsPage";
import CommunityPage from "./pages/CommunityPage";
import AdminEntry from "./admin/AdminEntry";
import DistributorEntry from "./distributor/DistributorEntry";
import HelperEntry from "./helper/HelperEntry";
import BeneficiaryEntry from "./beneficiary/BeneficiaryEntry";
import DonationPage from "./pages/DonationPage";
import { useAuthUser } from "./hooks/useAuthUser";
import { getDashboardPath } from "./services/authService";

function GuestOnly({ children }: { children: ReactNode }) {
  const user = useAuthUser();
  return user ? <Navigate to={getDashboardPath(user.role)} replace /> : children;
}

function InternalLoginRoute() {
  const user = useAuthUser();
  return user ? <NotFoundPage /> : <InternalLoginPage />;
}

export default function App() {
  return (
    <PageTransition>
      {(displayLocation) => (
        <Routes location={displayLocation}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<GuestOnly><AuthPage initialMode="login" /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><AuthPage initialMode="register" /></GuestOnly>} />
          <Route path="/internal/login" element={<InternalLoginRoute />} />
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="/donate/:campaignId" element={<DonationPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/admin/*" element={<AdminEntry />} />
          <Route path="/distributor/*" element={<DistributorEntry />} />
          <Route path="/helper/*" element={<HelperEntry />} />
          <Route path="/beneficiary/*" element={<BeneficiaryEntry />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      )}
    </PageTransition>
  );
}
