// Root App component with AuthProvider, SocketProvider, Navbar, wake-up banner, and routes

import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import QuizForm from "./pages/QuizForm";
import TeacherLobby from "./pages/TeacherLobby";
import TeacherLive from "./pages/TeacherLive";
import TeacherHistory from "./pages/TeacherHistory";
import TeacherReport from "./pages/TeacherReport";
import StudentJoin from "./pages/StudentJoin";
import StudentLobby from "./pages/StudentLobby";
import StudentLive from "./pages/StudentLive";
import StudentResults from "./pages/StudentResults";
import NotFound from "./pages/NotFound";

function App() {
  const [serverWaking, setServerWaking] = useState(false);

  // Listen for slow initial requests (>5s) to show a friendly wake-up banner
  useEffect(() => {
    const handleWakingEvent = (event) => {
      setServerWaking(Boolean(event.detail));
    };

    window.addEventListener("server-waking", handleWakingEvent);
    return () => window.removeEventListener("server-waking", handleWakingEvent);
  }, []);

  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-slate-50 text-slate-900">
            <Navbar />

            {serverWaking && (
              <div className="bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-800 border-b border-amber-200">
                Server is waking up, please wait...
              </div>
            )}

            <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                  path="/teacher"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <TeacherDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/quizzes/new"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <QuizForm />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/quizzes/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <QuizForm />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/session/:id"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <TeacherLobby />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/live/:sessionId"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <TeacherLive />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/history"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <TeacherHistory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/report/:sessionId"
                  element={
                    <ProtectedRoute allowedRoles={["teacher"]}>
                      <TeacherReport />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student"
                  element={
                    <ProtectedRoute allowedRoles={["student"]}>
                      <StudentDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/join"
                  element={
                    <ProtectedRoute allowedRoles={["student"]}>
                      <StudentJoin />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/lobby/:roomCode"
                  element={
                    <ProtectedRoute allowedRoles={["student"]}>
                      <StudentLobby />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/live/:roomCode"
                  element={
                    <ProtectedRoute allowedRoles={["student"]}>
                      <StudentLive />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/results"
                  element={
                    <ProtectedRoute allowedRoles={["student"]}>
                      <StudentResults />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
