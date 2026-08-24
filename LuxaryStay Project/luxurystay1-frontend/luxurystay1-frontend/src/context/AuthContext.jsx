import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

// Real auth state, backed by the JWT the backend issues on login. The token
// lives in localStorage; on refresh we re-fetch /users/me to confirm it's
// still valid and repopulate the user object (id, role, etc.).
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("ls_token");
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/users/me")
      .then((res) => setUser(res.data))
      .catch(() => {
        localStorage.removeItem("ls_token");
        localStorage.removeItem("ls_currentUser");
      })
      .finally(() => setLoading(false));
  }, []);

  // Called after a successful POST /auth/login with the backend's response.
  const login = ({ token, email, fullName, role }) => {
    localStorage.setItem("ls_token", token);
    const partialUser = { email, fullName, role };
    setUser(partialUser);

    // Fetch the full profile (includes id, phone, address) right after.
    api
      .get("/users/me")
      .then((res) => setUser(res.data))
      .catch(() => {});
  };

  const logout = () => {
    localStorage.removeItem("ls_token");
    setUser(null);
  };

  const refreshUser = async () => {
    const res = await api.get("/users/me");
    setUser(res.data);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{ user, login, logout, refreshUser, loading, isAdmin: user?.role === "ADMIN", isOwner: user?.role === "OWNER" }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
