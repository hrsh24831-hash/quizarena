// Top navigation bar showing login/register links or the user's name and logout button

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "../utils/api";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4">
        <Link to="/" className="text-xl font-bold text-indigo-600">
          QuizArena
        </Link>

        <nav className="flex items-center gap-3 text-sm font-medium">
          {user ? (
            <>
              <Link
                to={getDashboardPath(user.role)}
                className="truncate max-w-[140px] py-1.5 text-slate-700 hover:text-indigo-600 sm:max-w-none"
              >
                {user.name}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md bg-slate-100 px-3 py-2 text-slate-700 hover:bg-slate-200"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-2 py-2 text-slate-700 hover:text-indigo-600"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-indigo-600 px-3.5 py-2 text-white hover:bg-indigo-700"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
