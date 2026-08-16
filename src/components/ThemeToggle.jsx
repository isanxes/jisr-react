import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import "./themeToggle.css";

const STORAGE_KEY = "jisr_theme";

function getInitialTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEY);

  if (savedTheme === "dark" || savedTheme === "light") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme);

  const isDarkMode = theme === "dark";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === "dark" ? "light" : "dark"
    );
  }

  return (
    <button
      type="button"
      className="theme-toggle-button"
      onClick={toggleTheme}
      aria-label={isDarkMode ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}
      title={isDarkMode ? "الوضع النهاري" : "الوضع الليلي"}
    >
      {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}

      <span>{isDarkMode ? "نهاري" : "ليلي"}</span>
    </button>
  );
}