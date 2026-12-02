// Teacher lobby page using Socket.io for live player updates

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../utils/api";
import { useSocket } from "../context/SocketContext";

function TeacherLobby() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket, connected } = useSocket();

  const [lobby, setLobby] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);

  // Load the lobby once through the REST API when the page opens
  useEffect(() => {
    const fetchLobby = async () => {
      try {
        const data = await apiRequest(`/api/sessions/${id}/lobby`);
        setLobby(data);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLobby();
  }, [id]);

  // Join the Socket.io room and listen for live lobby updates
  useEffect(() => {
    const roomCode = lobby?.roomCode;
    if (!socket || !roomCode) {
      return;
    }

    const handleLobbyUpdate = (data) => {
      setLobby((prev) =>
        prev
          ? {
              ...prev,
              status: data.status,
              players: data.players,
            }
          : prev
      );
    };

    const handleSessionError = (data) => {
      setError(data?.message || "A session error occurred");
      setStarting(false);
    };

    const handleQuizStarted = () => {
      navigate(`/teacher/live/${id}`);
    };

    const joinRoom = () => {
      socket.emit("join-room", { roomCode });
    };

    socket.on("lobby-update", handleLobbyUpdate);
    socket.on("session-error", handleSessionError);
    socket.on("quiz-started", handleQuizStarted);
    socket.on("connect", joinRoom);

    // Join immediately if already connected
    if (socket.connected) {
      joinRoom();
    }

    // Clean up listeners and leave the room when the page closes
    return () => {
      socket.off("lobby-update", handleLobbyUpdate);
      socket.off("session-error", handleSessionError);
      socket.off("quiz-started", handleQuizStarted);
      socket.off("connect", joinRoom);
      socket.emit("leave-room", { roomCode });
    };
  }, [socket, lobby?.roomCode, id, navigate]);

  // Emit start-quiz to begin the live quiz session
  const handleStartQuiz = () => {
    if (!socket || !lobby?.roomCode) {
      return;
    }

    setError("");
    setStarting(true);
    socket.emit("start-quiz", { roomCode: lobby.roomCode });
  };

  // Copy the room code to the clipboard
  const handleCopyCode = async () => {
    if (!lobby?.roomCode) {
      return;
    }

    try {
      await navigator.clipboard.writeText(lobby.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError("Could not copy room code to clipboard");
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
        Loading session lobby...
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-slate-900">Session Lobby</h2>
          {/* Small live connection indicator */}
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              connected
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {connected ? "Connected" : "Reconnecting..."}
          </span>
        </div>

        <Link
          to="/teacher"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          Back to Dashboard
        </Link>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</p>
      )}

      {lobby && (
        <>
          {/* Room code card */}
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
              {lobby.quizTitle}
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">
              Share this room code with your students:
            </p>
            <p className="my-4 font-mono text-5xl font-extrabold tracking-widest text-indigo-600">
              {lobby.roomCode}
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? "Copied!" : "Copy code"}
            </button>
          </div>

          {/* Joined students list */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Joined Students ({lobby.players.length})
              </h3>
              <button
                type="button"
                disabled={lobby.players.length < 1 || !connected || starting}
                onClick={handleStartQuiz}
                className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {starting ? "Starting..." : "Start Quiz"}
              </button>
            </div>

            {lobby.players.length === 0 ? (
              <p className="text-sm text-slate-500">
                No students have joined yet. Waiting for players...
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {lobby.players.map((player, index) => (
                  <li
                    key={player._id || `${player.name}-${index}`}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="font-medium text-slate-800">
                      {player.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default TeacherLobby;
