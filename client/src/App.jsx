import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MasterDataProvider } from './context/MasterDataContext';
import Navbar from './components/Navbar';
import PageBackBar from './components/PageBackBar';
import LandingPage from './pages/LandingPage';
import LoginOnboardingPage from './pages/LoginOnboardingPage';
import NotificationsPage from './pages/NotificationsPage';
import FarmerDashboardPage from './pages/farmer/FarmerDashboardPage';
import AddProductWizardPage from './pages/farmer/AddProductWizardPage';
import MultipleLivestockPage from './pages/farmer/MultipleLivestockPage';
import FarmerProductsPage from './pages/farmer/FarmerProductsPage';
import FarmerEnquiriesPage from './pages/farmer/FarmerEnquiriesPage';
import FarmerProfilePage from './pages/farmer/FarmerProfilePage';
import MarketplaceSearchPage from './pages/buyer/MarketplaceSearchPage';
import ProductDetailPage from './pages/buyer/ProductDetailPage';
import BuyerDashboardPage from './pages/buyer/BuyerDashboardPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AiFarmingHubPage from './pages/ai/AiFarmingHubPage';
import ExpertConsultationDashboardPage from './pages/ai/ExpertConsultationDashboardPage';
import SellerDashboardPage from './pages/seller/SellerDashboardPage';
import AgriStorePage from './pages/farmer/AgriStorePage';
import EquipmentMarketplacePage from './pages/equipment/EquipmentMarketplacePage';
import ListEquipmentWizardPage from './pages/equipment/ListEquipmentWizardPage';
import EquipmentDetailPage from './pages/equipment/EquipmentDetailPage';
import EquipmentOwnerDashboardPage from './pages/equipment/EquipmentOwnerDashboardPage';
import FarmerRentalsDashboardPage from './pages/equipment/FarmerRentalsDashboardPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { loading, user } = useAuth();
  if (loading) return <div className="container" style={{ padding: 32 }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MasterDataProvider>
          <BrowserRouter>
            <Navbar />
            <PageBackBar />
            <main>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginOnboardingPage />} />
                <Route path="/marketplace" element={<MarketplaceSearchPage />} />
                <Route path="/listings/:id" element={<ProductDetailPage />} />
                <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

                {/* Farmer Routes */}
                <Route path="/farmer" element={<ProtectedRoute allowedRoles={['FARMER']}><FarmerDashboardPage /></ProtectedRoute>} />
                <Route path="/farmer/add-product" element={<ProtectedRoute allowedRoles={['FARMER']}><AddProductWizardPage /></ProtectedRoute>} />
                <Route path="/farmer/livestock-multi" element={<ProtectedRoute allowedRoles={['FARMER']}><MultipleLivestockPage /></ProtectedRoute>} />
                <Route path="/farmer/products" element={<ProtectedRoute allowedRoles={['FARMER']}><FarmerProductsPage /></ProtectedRoute>} />
                <Route path="/farmer/enquiries" element={<ProtectedRoute allowedRoles={['FARMER']}><FarmerEnquiriesPage /></ProtectedRoute>} />
                <Route path="/farmer/profile" element={<ProtectedRoute allowedRoles={['FARMER']}><FarmerProfilePage /></ProtectedRoute>} />
                <Route path="/ai-assistant" element={<ProtectedRoute allowedRoles={['FARMER', 'ADMIN', 'FIELD_COORDINATOR']}><AiFarmingHubPage /></ProtectedRoute>} />
                <Route path="/expert-consultations" element={<ProtectedRoute><ExpertConsultationDashboardPage /></ProtectedRoute>} />
                <Route path="/agri-store" element={<AgriStorePage />} />
                <Route path="/seller" element={<ProtectedRoute allowedRoles={['AGRI_SELLER']}><SellerDashboardPage /></ProtectedRoute>} />

                {/* Farm Equipment Rental Marketplace */}
                <Route path="/equipment-rental" element={<EquipmentMarketplacePage />} />
                <Route path="/equipment-rental/list" element={<ProtectedRoute><ListEquipmentWizardPage /></ProtectedRoute>} />
                <Route path="/equipment-rental/edit/:id" element={<ProtectedRoute><ListEquipmentWizardPage /></ProtectedRoute>} />
                <Route path="/equipment-rental/owner" element={<ProtectedRoute><EquipmentOwnerDashboardPage /></ProtectedRoute>} />
                <Route path="/equipment-rental/my-bookings" element={<ProtectedRoute><FarmerRentalsDashboardPage /></ProtectedRoute>} />
                <Route path="/equipment-rental/:id" element={<EquipmentDetailPage />} />

                {/* Buyer Routes */}
                <Route path="/buyer" element={<ProtectedRoute allowedRoles={['BUYER']}><BuyerDashboardPage /></ProtectedRoute>} />

                {/* Admin & Field Coordinator Routes */}
                <Route
                  path="/admin"
                  element={<ProtectedRoute allowedRoles={['ADMIN', 'FIELD_COORDINATOR']}><AdminDashboardPage /></ProtectedRoute>}
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </BrowserRouter>
        </MasterDataProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
