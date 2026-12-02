// Teacher live quiz control page for running questions, viewing results, and leaderboard

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../utils/api";
import { useSocket } from "../context/SocketContext";

function TeacherLive() {
  const { sessionId } = useParams();
  const { socket, connected } = useSocket();

  const [roomCode, setRoomCode] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Live quiz phases: "ready" | "question" | "results" | "ended"
  const [phase, setPhase] = useState("ready");
  const [question, setQuestion] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [questionResult, setQuestionResult] = useState(null);
  const [finalLeaderboard, setFinalLeaderboard] = useState([]);

  // Load initial session details via REST to get roomCode and quizTitle
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const data = await apiRequest(`/api/sessions/${sessionId}/lobby`);
        setRoomCode(data.roomCode);
        setQuizTitle(data.quizTitle);
        setTotalPlayers(data.players.length);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  // Run local countdown timer while a question is active
  useEffect(() => {
    if (phase !== "question" || secondsLeft <= 0) {
      return;
    }

    const timerId = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timerId);
  }, [phase, secondsLeft]);

  // Join the Socket.io room and register live quiz event listeners
  useEffect(() => {
    if (!socket || !roomCode) {
      return;
    }

    const handleQuestion = (data) => {
      setError("");
      setQuestion(data);
      setSecondsLeft(data.timeLimit);
      setAnsweredCount(0);
      setQuestionResult(null);
      setPhase("question");
    };

    const handleAnswersUpdate = (data) => {
      setAnsweredCount(data.answered);
      setTotalPlayers(data.totalPlayers);
    };

    const handleQuestionEnded = (data) => {
      setQuestionResult(data);
      setPhase("results");
    };

    const handleQuizEnded = (data) => {
      setFinalLeaderboard(data.leaderboard || []);
      setPhase("ended");
    };

    const handleSyncState = (data) => {
      if (data.status === "live" && data.question) {
        setQuestion(data.question);
        setSecondsLeft(data.remainingSeconds ?? data.question.timeLimit);
        setPhase("question");
      }
    };

    const handleSessionError = (data) => {
      setError(data?.message || "A session error occurred");
    };

    const joinRoom = () => {
      socket.emit("join-room", { roomCode });
    };

    socket.on("question", handleQuestion);
    socket.on("answers-update", handleAnswersUpdate);
    socket.on("question-ended", handleQuestionEnded);
    socket.on("quiz-ended", handleQuizEnded);
    socket.on("sync-state", handleSyncState);
    socket.on("session-error", handleSessionError);
    socket.on("connect", joinRoom);

    if (socket.connected) {
      joinRoom();
    }

    return () => {
      socket.off("question", handleQuestion);
      socket.off("answers-update", handleAnswersUpdate);
      socket.off("question-ended", handleQuestionEnded);
      socket.off("quiz-ended", handleQuizEnded);
      socket.off("sync-state", handleSyncState);
      socket.off("session-error", handleSessionError);
      socket.off("connect", joinRoom);
      socket.emit("leave-room", { roomCode });
    };
  }, [socket, roomCode]);

  // Ask the server to advance to the next question (or end the quiz)
  const handleNextQuestion = () => {
    if (!socket || !roomCode) {
      return;
    }

    setError("");
    socket.emit("next-question", { roomCode });
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
        Loading live quiz...
      </div>
    );
  }

  const isLastQuestion =
    question && question.index + 1 >= question.total;

  // Find the highest option count to scale the result bars
  const maxOptionCount = questionResult
    ? Math.max(1, ...questionResult.optionCounts)
    : 1;

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      {/* Header with quiz title, room code, and connection indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Room {roomCode}
          </p>
          <h2 className="text-xl font-bold text-slate-900">{quizTitle}</h2>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            connected
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          {connected ? "Connected" : "Reconnecting..."}
        </span>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {/* Phase 1: Before the first question */}
      {phase === "ready" && (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="mb-4 text-slate-600">
            Quiz is live with {totalPlayers}{" "}
            {totalPlayers === 1 ? "player" : "players"}.
          </p>
          <button
            type="button"
            disabled={!connected}
            onClick={handleNextQuestion}
            className="rounded-md bg-indigo-600 px-6 py-3 text-base font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Show First Question
          </button>
        </div>
      )}

      {/* Phase 2: Active question with countdown and answer progress */}
      {phase === "question" && question && (
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            <span className="text-slate-600">
              Question {question.index + 1} of {question.total}
            </span>
            <span className="rounded-md bg-indigo-50 px-3 py-1 font-bold text-indigo-700">
              {secondsLeft}s left
            </span>
          </div>

          <h3 className="text-xl font-bold text-slate-900">
            {question.questionText}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            {question.options.map((option, idx) => (
              <div
                key={idx}
                className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm font-medium text-slate-800"
              >
                {option}
              </div>
            ))}
          </div>

          <p className="text-center text-sm font-medium text-slate-600">
            Answered {answeredCount} of {totalPlayers}
          </p>
        </div>
      )}

      {/* Phase 3: Question results, option bars, and top 5 leaderboard */}
      {phase === "results" && question && questionResult && (
        <div className="space-y-6">
          <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-500">
                Results &mdash; Question {question.index + 1} of{" "}
                {question.total}
              </span>
              <button
                type="button"
                disabled={!connected}
                onClick={handleNextQuestion}
                className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {isLastQuestion ? "Finish Quiz" : "Next Question"}
              </button>
            </div>

            <h3 className="text-lg font-bold text-slate-900">
              {question.questionText}
            </h3>

            {/* Option distribution bars with correct option highlighted */}
            <div className="space-y-3">
              {question.options.map((option, idx) => {
                const count = questionResult.optionCounts[idx] || 0;
                const widthPercent = Math.round((count / maxOptionCount) * 100);
                const isCorrect = idx === questionResult.correctIndex;

                return (
                  <div
                    key={idx}
                    className={`rounded-md border p-3 ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span
                        className={`font-medium ${
                          isCorrect ? "text-emerald-900" : "text-slate-800"
                        }`}
                      >
                        {option} {isCorrect ? "(Correct)" : ""}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {count}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full ${
                          isCorrect ? "bg-emerald-500" : "bg-indigo-400"
                        }`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top 5 leaderboard */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h4 className="mb-3 text-base font-semibold text-slate-900">
              Top 5 Leaderboard
            </h4>
            <ul className="divide-y divide-slate-100">
              {questionResult.leaderboard.map((entry, idx) => (
                <li
                  key={`${entry.name}-${idx}`}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="font-medium text-slate-800">
                    #{idx + 1} {entry.name}
                  </span>
                  <span className="font-semibold text-indigo-600">
                    {entry.score} pts
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Phase 4: Final podium and full ranked leaderboard */}
      {phase === "ended" && (
        <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-slate-900">Quiz Finished!</h3>
            <p className="text-sm text-slate-600">Final Standings</p>
          </div>

          {/* Simple top 3 podium */}
          {finalLeaderboard.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {finalLeaderboard.slice(0, 3).map((entry, idx) => (
                <div
                  key={`${entry.name}-${idx}`}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-center"
                >
                  <p className="text-xs font-bold uppercase text-indigo-600">
                    #{idx + 1} Place
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    {entry.name}
                  </p>
                  <p className="text-sm font-semibold text-indigo-700">
                    {entry.score} pts
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Full ranked list */}
          <ul className="divide-y divide-slate-100">
            {finalLeaderboard.map((entry, idx) => (
              <li
                key={`${entry.name}-${idx}`}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <span className="font-medium text-slate-800">
                  #{idx + 1} {entry.name}
                </span>
                <span className="font-semibold text-slate-900">
                  {entry.score} pts
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`/teacher/report/${sessionId}`}
              className="inline-block rounded-md border border-indigo-600 px-5 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              View full report
            </Link>
            <Link
              to="/teacher"
              className="inline-block rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

export default TeacherLive;
