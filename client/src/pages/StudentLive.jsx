// Student live quiz page for answering questions, viewing results, and final rank

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

function StudentLive() {
  const { roomCode } = useParams();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const [quizTitle, setQuizTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Live phases: "waiting" | "question" | "results" | "ended"
  const [phase, setPhase] = useState("waiting");
  const [question, setQuestion] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [questionResult, setQuestionResult] = useState(null);
  const [finalLeaderboard, setFinalLeaderboard] = useState([]);

  // Load basic session info via REST on mount
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const data = await apiRequest(`/api/sessions/code/${roomCode}`);
        setQuizTitle(data.quizTitle);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [roomCode]);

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
    const code = (roomCode || "").toUpperCase().trim();
    if (!socket || !code) {
      return;
    }

    const handleQuestion = (data) => {
      setError("");
      setQuestion(data);
      setSecondsLeft(data.timeLimit);
      setSelectedIndex(null);
      setAnswerLocked(false);
      setQuestionResult(null);
      setPhase("question");
    };

    const handleAnswerReceived = () => {
      setAnswerLocked(true);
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
        setAnswerLocked(Boolean(data.alreadyAnswered));
        setPhase("question");
      }
    };

    const handleSessionError = (data) => {
      setError(data?.message || "A session error occurred");
    };

    const joinRoom = () => {
      socket.emit("join-room", { roomCode: code });
    };

    socket.on("question", handleQuestion);
    socket.on("answer-received", handleAnswerReceived);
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
      socket.off("answer-received", handleAnswerReceived);
      socket.off("question-ended", handleQuestionEnded);
      socket.off("quiz-ended", handleQuizEnded);
      socket.off("sync-state", handleSyncState);
      socket.off("session-error", handleSessionError);
      socket.off("connect", joinRoom);
      socket.emit("leave-room", { roomCode: code });
    };
  }, [socket, roomCode]);

  // Submit the student's selected option to the server
  const handleSelectOption = (optionIndex) => {
    if (!socket || !question || selectedIndex !== null || answerLocked) {
      return;
    }

    setError("");
    setSelectedIndex(optionIndex);
    socket.emit("submit-answer", {
      roomCode: roomCode.toUpperCase().trim(),
      questionIndex: question.index,
      selectedIndex: optionIndex,
    });
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
        Loading quiz...
      </div>
    );
  }

  // Find this student's entry in a leaderboard list
  const findMyEntry = (list) => {
    const index = list.findIndex((entry) => entry.name === user?.name);
    if (index === -1) {
      return null;
    }
    return { rank: index + 1, score: list[index].score };
  };

  const myQuestionEntry = questionResult
    ? findMyEntry(questionResult.leaderboard)
    : null;
  const myFinalEntry = findMyEntry(finalLeaderboard);

  return (
    <section className="mx-auto max-w-xl space-y-5">
      {/* Header with room code, quiz title, and connection indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-indigo-600">
            Room {roomCode.toUpperCase()}
          </p>
          <h2 className="text-lg font-bold text-slate-900">{quizTitle}</h2>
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

      {/* Phase 1: Waiting for the teacher to send the first question */}
      {phase === "waiting" && (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            Get ready! Waiting for the teacher to show the question...
          </p>
        </div>
      )}

      {/* Phase 2: Active question with big tap-friendly option buttons */}
      {phase === "question" && question && (
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm font-medium">
            <span className="text-slate-600">
              Question {question.index + 1} of {question.total}
            </span>
            <span className="rounded-md bg-indigo-50 px-3 py-1 font-bold text-indigo-700">
              {secondsLeft}s
            </span>
          </div>

          <h3 className="text-xl font-bold text-slate-900">
            {question.questionText}
          </h3>

          <div className="grid gap-3">
            {question.options.map((option, idx) => {
              const isSelected = selectedIndex === idx;
              const isDisabled = selectedIndex !== null || answerLocked;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full rounded-lg border p-4 text-left text-base font-medium transition ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50 disabled:opacity-60"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {answerLocked && (
            <p className="rounded-md bg-indigo-50 p-3 text-center text-sm font-medium text-indigo-800">
              Answer locked, waiting for others...
            </p>
          )}
        </div>
      )}

      {/* Phase 3: Question ended feedback and top 5 leaderboard */}
      {phase === "results" && question && questionResult && (
        <div className="space-y-5">
          <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            {selectedIndex === null ? (
              <p className="rounded-md bg-amber-50 p-3 text-center text-sm font-semibold text-amber-800">
                Time&apos;s up! No answer submitted.
              </p>
            ) : selectedIndex === questionResult.correctIndex ? (
              <p className="rounded-md bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-800">
                Correct! Great job!
              </p>
            ) : (
              <p className="rounded-md bg-red-50 p-3 text-center text-sm font-semibold text-red-700">
                Incorrect. Better luck on the next one!
              </p>
            )}

            <div className="grid gap-2">
              {question.options.map((option, idx) => {
                const isCorrect = idx === questionResult.correctIndex;
                const isPicked = idx === selectedIndex;

                return (
                  <div
                    key={idx}
                    className={`rounded-md border p-3 text-sm font-medium ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                        : isPicked
                          ? "border-red-400 bg-red-50 text-red-800"
                          : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {option} {isCorrect ? "(Correct)" : ""}
                  </div>
                );
              })}
            </div>

            {myQuestionEntry && (
              <p className="text-center text-sm font-semibold text-indigo-700">
                Your score: {myQuestionEntry.score} pts (Rank #
                {myQuestionEntry.rank})
              </p>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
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

      {/* Phase 4: Quiz ended, final rank, score, and full leaderboard */}
      {phase === "ended" && (
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-slate-900">Quiz Finished!</h3>
            {myFinalEntry && (
              <p className="mt-2 rounded-md bg-indigo-50 p-3 text-base font-semibold text-indigo-800">
                Your Final Rank: #{myFinalEntry.rank} &middot;{" "}
                {myFinalEntry.score} pts
              </p>
            )}
          </div>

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

          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/student/results"
              className="inline-block w-full rounded-md border border-indigo-600 px-5 py-3 text-center text-sm font-semibold text-indigo-600 hover:bg-indigo-50 sm:w-auto"
            >
              My Results
            </Link>
            <Link
              to="/student"
              className="inline-block w-full rounded-md bg-indigo-600 px-5 py-3 text-center text-sm font-semibold text-white hover:bg-indigo-700 sm:w-auto"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

export default StudentLive;
