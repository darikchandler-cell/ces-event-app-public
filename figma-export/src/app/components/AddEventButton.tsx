import { Plus } from 'lucide-react';

interface AddEventButtonProps {
  onClick: () => void;
}

export function AddEventButton({ onClick }: AddEventButtonProps) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-4 left-1/2 z-50 w-8 h-8 bg-orange-700 dark:bg-orange-600 hover:bg-orange-600 dark:hover:bg-orange-500 text-white rounded-r-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center active:scale-95 border border-orange-600 dark:border-orange-500 border-l-0"
      aria-label="Add event"
      title="Add event"
    >
      <Plus className="w-4 h-4" />
    </button>
  );
}


