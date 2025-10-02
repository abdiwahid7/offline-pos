import React, { createContext, useContext, useState, useEffect } from "react";

// Move User interface outside the file to avoid fast refresh warning
export interface User {
  id: number;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Restore user session from localStorage if available
    const savedUser = localStorage.getItem("pos_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        setUser(null);
        localStorage.removeItem("pos_user");
      }
    }
    // Listen for force-logout event from main process
    if (window.electronAPI && window.electronAPI.onForceLogout) {
      window.electronAPI.onForceLogout(() => {
        setUser(null);
        localStorage.removeItem("pos_user");
      });
    }
  }, []);

  const login = async (
    username: string,
    password: string
  ): Promise<boolean> => {
    try {
      if (!window.electronAPI) {
        // Fallback for development
        if (username === "admin" && password === "admin123") {
          const user = { id: 1, username: "admin", role: "admin" };
          setUser(user);
          localStorage.setItem("pos_user", JSON.stringify(user));
          return true;
        }
        return false;
      }

      // Only allow login if invite_pending = 0 (approved by admin) and status = 'active'
      const users = await window.electronAPI.query(
        "SELECT id, username, role FROM users WHERE username = ? AND password = ? AND invite_pending = 0 AND status = 'active'",
        [username, password]
      );

      if (users && users.length > 0) {
        const user = users[0];
        setUser(user);
        localStorage.setItem("pos_user", JSON.stringify(user));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("pos_user");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
