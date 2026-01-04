import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Clock } from 'lucide-react';
import { Event } from '../data/mockData';
import { format } from 'date-fns';

interface EventPreviewPopupProps {
  event: Event | null;
  isOpen: boolean;
  onClose: () => void;
  onView: () => void;
}

export function EventPreviewPopup({ event, isOpen, onClose, onView }: EventPreviewPopupProps) {
  if (!event) return null;

  const formatStartTime = (date: Date) => {
    return format(date, 'EEEE, MMMM d • h:mm a');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-white pr-8">
            {event.title}
          </DialogTitle>
          <DialogDescription className="pt-2">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">
                {formatStartTime(event.startTime)}
              </span>
            </div>
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => {
              onView();
              onClose();
            }}
            className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg"
          >
            View
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

