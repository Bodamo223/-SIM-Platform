import "@fortawesome/fontawesome-free/css/all.min.css";
import "./App.css";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { Routes, Route } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { OTPPage } from "./pages/OTPPage";
import { NewPasswordPage } from "./pages/NewPasswordPage";
import { SchedulePage } from "./pages/SchedulePage";
import { AssignmentsPage } from "./pages/AssignmentsPage";
import { BuildSchedule } from "./pages/BuildSchedule";
import { CoursesPage } from "./pages/CoursesPage";
import { MaterialViewerPage } from "./pages/MaterialViewerPage";
import StudentProfilePage from "./pages/StudentProfilePage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ExamsPage } from "./pages/ExamsPage";
import { ProjectsPage } from "./pages/ProjectsPage";

function App() {

  return (
    <>
      <Navbar />

      <main className="app-layout">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<OTPPage />} />
          <Route path="/new-password" element={<NewPasswordPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route
            path="/courses/:courseId/materials/:materialId"
            element={<MaterialViewerPage />}
          />
          <Route path="/assignments" element={<AssignmentsPage />} />
          <Route path="/exams" element={<ExamsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/build-schedule" element={<BuildSchedule />} />
          <Route path="/profile" element={<StudentProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default App;

