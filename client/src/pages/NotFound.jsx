// 404 Not Found page for unknown routes

import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
        404
      </p>
      <h2 className="mt-2 text-2xl font-bold text-slate-900">
        Page not found
      </h2>
      <p className="mt-2 mb-6 text-sm text-slate-600">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="inline-block rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        Go Home
      </Link>
    </section>
  );
}

export default NotFound;
