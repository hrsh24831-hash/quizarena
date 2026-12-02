// Home page component that checks the connection to the Express server

import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

function Home() {
  const [serverMessage, setServerMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkServerHealth = async () => {
      try {
        const data = await apiRequest("/api/health");
        setServerMessage(data.message);
      } catch (err) {
        setError(err.message || "Could not connect to the server");
      } finally {
        setLoading(false);
      }
    };

    checkServerHealth();
  }, []);

  return (
    <section className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="mb-2 text-2xl font-bold text-slate-900">
        Welcome to QuizArena
      </h2>
      <p className="mb-6 text-slate-600">
        Live AI-powered classroom quizzes with real-time leaderboards and
        instant analytics.
      </p>

      {loading && (
        <p className="rounded-md bg-slate-100 p-4 text-slate-700">
          Connecting to server...
        </p>
      )}

      {!loading && error && (
        <p className="rounded-md bg-red-50 p-4 text-red-700">
          Connection failed: {error}
        </p>
      )}

      {!loading && !error && (
        <p className="rounded-md bg-emerald-50 p-4 font-medium text-emerald-800">
          Server status: {serverMessage}
        </p>
      )}
    </section>
  );
}

export default Home;
