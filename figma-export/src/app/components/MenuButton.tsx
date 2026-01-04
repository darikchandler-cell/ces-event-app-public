import { Menu } from 'lucide-react';

interface MenuButtonProps {
  onClick: () => void;
}

export function MenuButton({ onClick }: MenuButtonProps) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-4 left-1/2 -translate-x-8 z-50 w-8 h-8 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-l-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center active:scale-95 border border-gray-200 dark:border-gray-700 border-r-0"
      aria-label="Open menu"
      title="Open menu"
    >
      <Menu className="w-4 h-4" />
    </button>
  );
}

