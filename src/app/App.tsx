import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "../pages/Login/LoginPage";
import RegisterPage from "../pages/Register/RegisterPage";
import DashboardPage from "../pages/dashboard/DashboardPage.tsx";
import ProtectedRoute from "../shared/components/ProtectedRoute.tsx";
import AdminPanelPage from "../pages/admin/AdminPage.tsx";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage.tsx";
import LibraryPage from "../pages/Library/LibraryPage.tsx";
import ExerciseDetailPage from "../pages/Library/ExerciseDetailPage.tsx";
import AdminLibraryPage from "../pages/admin/AdminLibraryPage.tsx";
import AdminRoutinesPage from "../pages/admin/AdminRoutinesPage.tsx";
import AdminProgramsPage from "../pages/admin/AdminProgramsPage.tsx";
import AdminUsersPage from "../pages/admin/AdminUsersPage.tsx";
import DashboardHomePage from "../pages/dashboard/DashboardHomePage.tsx";
import WorkoutPage from "../pages/dashboard/WorkoutPage.tsx";
import WorkoutSessionsPage from "../pages/dashboard/WorkoutSessionsPage.tsx";
import ProgramsPage from "../pages/dashboard/ProgramsPage.tsx";
import ProfilePage from "../pages/dashboard/ProfilePage.tsx";
import LandingPage from "../pages/Landing/LandingPage";
import { AuthProvider } from "../shared/context/AuthProvider";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />}>
              <Route index element={<DashboardHomePage />} />
              <Route path="skills" element={<LibraryPage />} />
              <Route path="skills/:id" element={<ExerciseDetailPage />} />
              <Route path="workout" element={<WorkoutPage />} />
              <Route path="sessions" element={<WorkoutSessionsPage />} />
              <Route path="programs" element={<ProgramsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="/admin" element={<AdminPanelPage />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="library" element={<AdminLibraryPage />} />
              <Route path="routines" element={<AdminRoutinesPage />} />
              <Route path="programs" element={<AdminProgramsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
