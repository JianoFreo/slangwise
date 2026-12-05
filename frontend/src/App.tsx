import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import ProtectedRoute from "./lib/ProtectedRoute";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import CertificatePage from "./pages/CertificatePage";
import Learner from "./users/learner/Learner";
import Contributor from "./users/contributor/Contributor";
import Admin from "./users/admin/Admin";

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/cert/:id" element={<CertificatePage />} />
        <Route path="/learn" element={<ProtectedRoute allowedRoles={["learner", "contributor", "admin"]}><Learner /></ProtectedRoute>} />
        <Route path="/contribute" element={<ProtectedRoute allowedRoles={["contributor", "admin"]}><Contributor /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><Admin /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
