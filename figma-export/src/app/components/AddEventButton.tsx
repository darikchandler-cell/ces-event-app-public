import { Plus } from 'lucide-react';

interface AddEventButtonProps {
  onClick: () => void;
}

export function AddEventButton({ onClick }: AddEventButtonProps) {
  return (
    <button
      onClick={onClick}
      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
      aria-label="Add event"
      title="Add event"
    >
      <Plus className="w-5 h-5 text-gray-700 dark:text-gray-300" />
    </button>
  );
}


