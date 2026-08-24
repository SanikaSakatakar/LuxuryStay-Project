import { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext(null);

// Light/dark toggle for the luxury theme. Default stays dark (the theme the
// project already established); light mode swaps the base surface + text
// tokens while keeping the same gold accent and glass-card language.
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("ls_theme") || "dark");

  useEffect(() => {
    localStorage.setItem("ls_theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark: theme === "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
