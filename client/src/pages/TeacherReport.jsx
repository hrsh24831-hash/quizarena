// Teacher session report page with summary cards, leaderboard, and question analysis

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../utils/api";

function TeacherReport() {
  const { sessionId } = useParams();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await apiRequest(`/api/results/teacher/${sessionId}`);
        setReport(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
        Loading session report...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {report?.summary?.quizTitle || "Session Report"}
          </h2>
          {report?.summary?.date && (
            <p className="text-sm text-slate-500">
              Played on {new Date(report.summary.date).toLocaleString()}
            </p>
          )}
        </div>

        <Link
          to="/teacher/history"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          Back to History
        </Link>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {report && (
        <>
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase text-slate-500">
                Total Players
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {report.summary.totalPlayers}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase text-slate-500">
                Average Score
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {report.summary.averageScore} pts
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase text-slate-500">
                Overall Accuracy
              </p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">
                {report.summary.overallAccuracy}%
              </p>
            </div>
          </div>

          {/* Final leaderboard table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Final Leaderboard
              </h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Correct Answers</th>
                  <th className="px-4 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.leaderboard.map((player, idx) => (
                  <tr key={`${player.name}-${idx}`}>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      #{player.rank}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {player.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {player.correctCount}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-indigo-600">
                      {player.score} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Question-by-question analysis */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Question Analysis
            </h3>

            {report.questions.map((q) => {
              const isHardest = q.questionIndex === report.hardestQuestionIndex;

              return (
                <div
                  key={q.questionIndex}
                  className={`space-y-4 rounded-lg border bg-white p-6 shadow-sm ${
                    isHardest ? "border-amber-400" : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase text-slate-500">
                      Question {q.questionIndex + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      {isHardest && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Hardest Question
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        Avg time: {q.averageTimeTaken}s
                      </span>
                    </div>
                  </div>

                  <p className="font-semibold text-slate-900">
                    {q.questionText}
                  </p>

                  {/* Simple CSS horizontal bar for percent correct */}
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                      <span>Percent Correct</span>
                      <span>{q.percentCorrect}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${q.percentCorrect}%` }}
                      />
                    </div>
                  </div>

                  {/* Option counts with the correct option marked */}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, idx) => {
                      const isCorrect = q.correctIndex === idx;
                      const pickedCount = q.optionCounts[idx] || 0;

                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                            isCorrect
                              ? "border-emerald-500 bg-emerald-50 font-medium text-emerald-900"
                              : "border-slate-200 text-slate-700"
                          }`}
                        >
                          <span>
                            {opt} {isCorrect ? "(Correct)" : ""}
                          </span>
                          <span className="font-semibold">{pickedCount}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default TeacherReport;
