// Student waiting lobby using Socket.io for live player count and quiz start

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../utils/api";
import { useSocket } from "../context/SocketContext";

function StudentLobby() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { socket, connected } = useSocket();

  const [sessionInfo, setSessionInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  // Load initial session info once through the REST API
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const data = await apiRequest(`/api/sessions/code/${roomCode}`);
        setSessionInfo(data);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, [roomCode]);

  // Join the Socket.io room and listen for lobby updates and quiz start
  useEffect(() => {
    const code = sessionInfo?.roomCode;
    if (!socket || !code) {
      return;
    }

    let redirectTimer = null;

    const handleLobbyUpdate = (data) => {
      setSessionInfo((prev) =>
        prev
          ? {
              ...prev,
              status: data.status,
              playerCount: data.players.length,
            }
          : prev
      );
    };

    const handleQuizStarted = () => {
      setStarting(true);
      redirectTimer = setTimeout(() => {
        navigate(`/student/live/${code}`);
      }, 800);
    };

    const handleSyncState = (data) => {
      if (data.status === "live") {
        navigate(`/student/live/${code}`);
      }
    };

    const handleSessionError = (data) => {
      setError(data?.message || "A session error occurred");
    };

    const joinRoom = () => {
      socket.emit("join-room", { roomCode: code });
    };

    socket.on("lobby-update", handleLobbyUpdate);
    socket.on("quiz-started", handleQuizStarted);
    socket.on("sync-state", handleSyncState);
    socket.on("session-error", handleSessionError);
    socket.on("connect", joinRoom);

    // Join immediately if already connected
    if (socket.connected) {
      joinRoom();
    }

    // Clean up listeners and timers when the page closes
    return () => {
      if (redirectTimer) {
        clearTimeout(redirectTimer);
      }
      socket.off("lobby-update", handleLobbyUpdate);
      socket.off("quiz-started", handleQuizStarted);
      socket.off("sync-state", handleSyncState);
      socket.off("session-error", handleSessionError);
      socket.off("connect", joinRoom);
      socket.emit("leave-room", { roomCode: code });
    };
  }, [socket, sessionInfo?.roomCode, navigate]);

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
        Joining lobby...
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-md space-y-4 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
      {error ? (
        <div className="space-y-4">
          <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
          <Link
            to="/student/join"
            className="inline-block text-sm font-medium text-indigo-600 hover:underline"
          >
            Back to Join
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center gap-2">
            <p className="font-mono text-sm font-semibold tracking-widest text-indigo-600">
              ROOM {sessionInfo?.roomCode}
            </p>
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

          <h2 className="text-2xl font-bold text-slate-900">
            {sessionInfo?.quizTitle}
          </h2>

          <p className="text-sm text-slate-600">
            Players in lobby:{" "}
            <span className="font-semibold text-slate-900">
              {sessionInfo?.playerCount ?? 0}
            </span>
          </p>

          <p
            className={`rounded-md p-4 text-sm font-medium ${
              starting
                ? "bg-emerald-50 text-emerald-800"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {starting
              ? "Quiz starting, get ready!"
              : "Waiting for the teacher to start..."}
          </p>
        </>
      )}
    </section>
  );
}

export default StudentLobby;
