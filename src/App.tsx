import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './components/AuthProvider';
import { MinorGuardLayout } from './components/MinorGuardLayout';
import { Toaster } from 'sonner';

const Home = React.lazy(() => import('./pages/Home'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const Terms = React.lazy(() => import('./pages/Terms'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const FAQ = React.lazy(() => import('./pages/FAQ'));
const Marketplace = React.lazy(() => import('./pages/Marketplace'));
const Support = React.lazy(() => import('./pages/Support'));
const Account = React.lazy(() => import('./pages/Account'));
const PatientRecords = React.lazy(() => import('./pages/PatientRecords'));
const PatientManagement = React.lazy(() => import('./pages/PatientManagement'));
const CustomerPortal = React.lazy(() => import('./pages/CustomerPortal'));
const HealthcarePortal = React.lazy(() => import('./pages/HealthcarePortal'));
const RegulatoryPortal = React.lazy(() => import('./pages/RegulatoryPortal'));
const StoreManagement = React.lazy(() => import('./pages/StoreManagement'));
const Checkout = React.lazy(() => import('./pages/Checkout'));

const AdminLogin = React.lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const AdminUserManagement = React.lazy(() => import('./pages/AdminUserManagement'));
const AdminReports = React.lazy(() => import('./pages/AdminReports'));
const AdminCompliance = React.lazy(() => import('./pages/AdminCompliance'));
const AdminCommunications = React.lazy(() => import('./pages/AdminCommunications'));
const AdminMonitoring = React.lazy(() => import('./pages/AdminMonitoring'));
const AdminSettings = React.lazy(() => import('./pages/AdminSettings'));
const AdminFoodManagement = React.lazy(() => import('./pages/AdminFoodManagement'));
const AdminLayout = React.lazy(() => import('./components/AdminLayout'));

const FoodMonitoring = React.lazy(() => import('./pages/FoodMonitoring'));
const SelfCare = React.lazy(() => import('./pages/SelfCare'));
const Telemedicine = React.lazy(() => import('./pages/Telemedicine'));
const SupportGroupForum = React.lazy(() => import('./pages/SupportGroupForum'));
const ForumDetail = React.lazy(() => import('./pages/ForumDetail'));
const SupportGroupDetail = React.lazy(() => import('./pages/SupportGroupDetail'));
const ClinicalWorkflowTracker = React.lazy(() => import('./pages/ClinicalWorkflowTracker'));
const AdminForumManagement = React.lazy(() => import('./pages/AdminForumManagement').then(module => ({ default: module.AdminForumManagement })));
const AdminComplaintsManagement = React.lazy(() => import('./pages/AdminComplaintsManagement'));
const AdminPayouts = React.lazy(() => import('./pages/AdminPayouts'));
const AdminOrders = React.lazy(() => import('./pages/AdminOrders'));
const AdminOrderDisputes = React.lazy(() => import('./pages/AdminOrderDisputes'));
const AdminIndigentSupport = React.lazy(() => import('./pages/AdminIndigentSupport'));

function App() {
  return (
    <Router>
      <React.Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-green-500"></div>
        </div>
      }>
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/*" element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUserManagement />} />
            <Route path="users/:userId" element={<AdminUserManagement />} />
            <Route path="monitoring" element={<AdminMonitoring />} />
            <Route path="compliance" element={<AdminCompliance />} />
            <Route path="communications" element={<AdminCommunications />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="food-management" element={<AdminFoodManagement />} />
            <Route path="forum-management" element={<AdminForumManagement />} />
            <Route path="complaints" element={<AdminComplaintsManagement />} />
            <Route path="payouts" element={<AdminPayouts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="order-disputes" element={<AdminOrderDisputes />} />
            <Route path="indigent-support" element={<AdminIndigentSupport />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route index element={<Navigate to="dashboard" replace />} />
          </Route>

          <Route path="/*" element={
            <AuthProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route path="forgot-password" element={<ForgotPassword />} />
                  <Route path="reset-password" element={<ResetPassword />} />
                  <Route path="terms" element={<Terms />} />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="faq" element={<FAQ />} />

                  <Route path="marketplace" element={<Marketplace />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="support" element={<Support />} />
                  <Route path="account" element={<Account />} />

                  {/* Routes restricted for under-18 customers without declared minor status */}
                  <Route element={<MinorGuardLayout />}>
                    <Route path="food-monitoring" element={<FoodMonitoring />} />
                    <Route path="self-care" element={<SelfCare />} />
                    <Route path="telemedicine" element={<Telemedicine />} />
                    <Route path="support-forum" element={<SupportGroupForum />} />
                    <Route path="support-forum/forum/:forumId" element={<ForumDetail />} />
                    <Route path="support-forum/group/:groupId" element={<SupportGroupDetail />} />
                    <Route path="clinical-workflow" element={<ClinicalWorkflowTracker />} />
                    <Route path="personal-account" element={<CustomerPortal />} />
                    <Route path="healthcare-portal" element={<HealthcarePortal />} />
                    <Route path="regulatory-portal" element={<RegulatoryPortal />} />
                    <Route path="store-management" element={<StoreManagement />} />
                    <Route path="patient/:patientId" element={<PatientRecords />} />
                    <Route path="patients" element={<PatientManagement />} />
                  </Route>
                </Route>
              </Routes>
            </AuthProvider>
          } />
        </Routes>
        <Toaster position="top-right" />
      </React.Suspense>
    </Router>
  );
}

export default App;
