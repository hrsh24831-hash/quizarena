// Student page to enter a 6-character room code and join a waiting session

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../utils/api";

function StudentJoin() {
  const navigate = useNavigate();

  const [roomCode, setRoomCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanedCode = roomCode.trim().toUpperCase();
    if (!cleanedCode) {
      setError("Please enter a room code.");
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest("/api/sessions/join", {
        method: "POST",
        body: JSON.stringify({ roomCode: cleanedCode }),
      });

      navigate(`/student/lobby/${data.roomCode}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Join a Quiz</h2>
        <Link
          to="/student"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          Back
        </Link>
      </div>

      {error && (
        <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="roomCode"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Room Code
          </label>
          <input
            id="roomCode"
            type="text"
            required
            maxLength={6}
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-center font-mono text-lg tracking-widest uppercase focus:border-indigo-500 focus:outline-none"
            placeholder="ABC234"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? "Joining..." : "Join"}
        </button>
      </form>
    </section>
  );
}

export default StudentJoin;
