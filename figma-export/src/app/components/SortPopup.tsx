import { useState, useEffect } from 'react';
import { X, ArrowUpDown } from 'lucide-react';

export type SortOption = 'a-z' | 'start-time' | 'end-time';

interface SortPopupProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSort: SortOption;
  onApplySort: (sort: SortOption) => void;
}

export function SortPopup({
  isOpen,
  onClose,
  selectedSort,
  onApplySort
}: SortPopupProps) {
  const [localSort, setLocalSort] = useState<SortOption>(selectedSort);

  // Update local state when props change
  useEffect(() => {
    setLocalSort(selectedSort);
  }, [selectedSort, isOpen]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApplySort(localSort);
    onClose();
  };

  const sortOptions: { value: SortOption; label: string; description: string }[] = [
    { value: 'a-z', label: 'A-Z', description: 'Sort alphabetically by title' },
    { value: 'start-time', label: 'Start Time', description: 'Sort by event start time' },
    { value: 'end-time', label: 'End Time', description: 'Sort by event end time' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-sm w-full mx-4 border border-gray-200 dark:border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 py-2 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Sort Events</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3 space-y-2">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setLocalSort(option.value)}
              className={`
                w-full text-left p-2.5 rounded-lg border-2 transition-all
                ${localSort === option.value
                  ? 'border-blue-600 dark:border-gray-500 bg-blue-50 dark:bg-gray-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-600'
                }
              `}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${localSort === option.value ? 'text-blue-600 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                    {option.label}
                  </p>
                  <p className={`text-xs mt-0.5 ${localSort === option.value ? 'text-blue-600 dark:text-gray-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    {option.description}
                  </p>
                </div>
                {localSort === option.value && (
                  <div className="w-4 h-4 rounded-full bg-blue-600 dark:bg-gray-500 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-4 py-2 flex items-center justify-end gap-2 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-3 py-1.5 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-500 dark:to-purple-500 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 dark:hover:from-indigo-600 dark:hover:to-purple-600 transition-all shadow-lg hover:shadow-xl"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

