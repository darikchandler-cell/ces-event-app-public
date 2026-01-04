import { Lightbulb } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Lightbulb className="w-5 h-5 text-gray-700 dark:text-gray-300" strokeWidth={2} fill="none" />
      ) : (
        <Lightbulb className="w-5 h-5 text-gray-700 dark:text-gray-300" strokeWidth={1.5} fill="currentColor" />
      )}
    </button>
  );
}
