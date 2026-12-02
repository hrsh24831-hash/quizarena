// Teacher dashboard showing the teacher's quizzes with create, edit, and delete actions

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../utils/api";

function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [startingId, setStartingId] = useState(null);

  // Load the teacher's quizzes when the dashboard mounts
  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const data = await apiRequest("/api/quizzes");
        setQuizzes(data.quizzes);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchQuizzes();
  }, []);

  // Delete a quiz after confirming with the teacher
  const handleDelete = async (quizId, quizTitle) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${quizTitle}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setDeletingId(quizId);

    try {
      await apiRequest(`/api/quizzes/${quizId}`, {
        method: "DELETE",
      });
      // Remove the deleted quiz from the list
      setQuizzes((prev) => prev.filter((q) => q._id !== quizId));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Start a new waiting session for a quiz and open its lobby
  const handleStartSession = async (quizId) => {
    setError("");
    setStartingId(quizId);

    try {
      const data = await apiRequest("/api/sessions", {
        method: "POST",
        body: JSON.stringify({ quizId }),
      });
      navigate(`/teacher/session/${data.session._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setStartingId(null);
    }
  };

  return (
    <section className="space-y-6">
      {/* Top header with welcome text and Create New Quiz button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Teacher Dashboard
          </h2>
          <p className="text-sm text-slate-600">
            Welcome, {user?.name}. Manage your quizzes below.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/teacher/history"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Session History
          </Link>
          <Link
            to="/teacher/quizzes/new"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Create New Quiz
          </Link>
        </div>
      </div>

      {/* Show server error if fetching or deleting failed */}
      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {/* Show loading state */}
      {loading && (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
          Loading your quizzes...
        </div>
      )}

      {/* Show empty state if there are no quizzes */}
      {!loading && quizzes.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="mb-3 text-slate-600">
            You haven&apos;t created any quizzes yet.
          </p>
          <Link
            to="/teacher/quizzes/new"
            className="text-sm font-semibold text-indigo-600 hover:underline"
          >
            Create your first quiz
          </Link>
        </div>
      )}

      {/* Show the list of quizzes */}
      {!loading && quizzes.length > 0 && (
        <div className="space-y-3">
          {quizzes.map((quiz) => (
            <div
              key={quiz._id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {quiz.title}
                </h3>
                {quiz.description && (
                  <p className="mt-0.5 text-sm text-slate-600">
                    {quiz.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  {quiz.questionCount}{" "}
                  {quiz.questionCount === 1 ? "question" : "questions"} &middot;{" "}
                  Created {new Date(quiz.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={startingId === quiz._id}
                  onClick={() => handleStartSession(quiz._id)}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {startingId === quiz._id ? "Starting..." : "Start Session"}
                </button>
                <Link
                  to={`/teacher/quizzes/${quiz._id}/edit`}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={deletingId === quiz._id}
                  onClick={() => handleDelete(quiz._id, quiz.title)}
                  className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  {deletingId === quiz._id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default TeacherDashboard;
