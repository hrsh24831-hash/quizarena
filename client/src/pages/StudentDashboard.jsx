// Student dashboard with a button to join a live quiz session

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function StudentDashboard() {
  const { user } = useAuth();

  return (
    <section className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <h2 className="mb-2 text-2xl font-bold text-slate-900">
        Student Dashboard
      </h2>
      <p className="mb-6 text-slate-600">
        Welcome, <span className="font-medium text-slate-900">{user?.name}</span>.
        Ready to join a quiz?
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/student/join"
          className="inline-block rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Join a Quiz
        </Link>
        <Link
          to="/student/results"
          className="inline-block rounded-md border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          My Results
        </Link>
      </div>
    </section>
  );
}

export default StudentDashboard;
