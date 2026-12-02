// Student past results page showing score, rank, and accuracy with pagination

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../utils/api";

// Format a number as an ordinal rank (1st, 2nd, 3rd, 4th...)
const formatOrdinal = (rank) => {
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${rank}th`;
  }

  const mod10 = rank % 10;
  if (mod10 === 1) return `${rank}st`;
  if (mod10 === 2) return `${rank}nd`;
  if (mod10 === 3) return `${rank}rd`;
  return `${rank}th`;
};

function StudentResults() {
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await apiRequest(
          `/api/results/student/my-results?page=${page}&limit=10`
        );
        setResults(data.results);
        setTotalPages(data.totalPages);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [page]);

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-slate-900">My Results</h2>
        <Link
          to="/student"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          Back to Dashboard
        </Link>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {loading && (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
          Loading your results...
        </div>
      )}

      {!loading && results.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          No quizzes played yet
        </div>
      )}

      {!loading && results.length > 0 && (
        <>
          <div className="space-y-3">
            {results.map((item) => (
              <div
                key={item.sessionId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {item.quizTitle}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {new Date(item.date).toLocaleDateString()} &middot;{" "}
                    {formatOrdinal(item.rank)} of {item.totalPlayers}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-base font-bold text-indigo-600">
                    {item.score} pts
                  </p>
                  <p className="text-xs text-slate-600">
                    Accuracy: {item.accuracy}% ({item.correctCount}/
                    {item.totalAnswered})
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination controls */}
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-slate-600">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default StudentResults;
