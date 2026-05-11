import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

function readStoredUser() {
  const userId = localStorage.getItem("loggedInUserId");
  const role = localStorage.getItem("loggedInUserRole");
  const name = localStorage.getItem("loggedInUserName");

  if (!userId || !role) {
    return null;
  }

  return { userId, role: role.toLowerCase(), name: name || "" };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const login = (nextUser) => {
    localStorage.setItem("loggedInUserId", String(nextUser.user_id));
    localStorage.setItem("loggedInUserRole", String(nextUser.role).toLowerCase());
    localStorage.setItem("loggedInUserName", nextUser.name || "");
    setUser({
      userId: String(nextUser.user_id),
      role: String(nextUser.role).toLowerCase(),
      name: nextUser.name || ""
    });
  };

  const logout = () => {
    localStorage.removeItem("loggedInUserId");
    localStorage.removeItem("loggedInUserRole");
    localStorage.removeItem("loggedInUserName");
    setUser(null);
  };

  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
