// Fetch helper that attaches the Bearer token and notifies the UI if the server is waking up

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

// Helper function to get the dashboard path for a given user role
export const getDashboardPath = (role) => {
  return role === "teacher" ? "/teacher" : "/student";
};

// Send an HTTP request to the backend API and return parsed JSON
export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Attach the Authorization header if a token is saved
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // If a request takes more than 5 seconds, notify the app that the server may be waking up
  let wokeTimer = null;
  let showedWakeBanner = false;

  wokeTimer = setTimeout(() => {
    showedWakeBanner = true;
    window.dispatchEvent(new CustomEvent("server-waking", { detail: true }));
  }, 5000);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  } finally {
    clearTimeout(wokeTimer);
    if (showedWakeBanner) {
      window.dispatchEvent(new CustomEvent("server-waking", { detail: false }));
    }
  }
};
