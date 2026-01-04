import { useState } from 'react';
import { X, Calendar, MapPin, Clock, FileText } from 'lucide-react';
import { DateTimePicker } from './ui/datetime-picker';
import { getApiUrl } from '@/utils/api';

interface AddEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AddEventModal({ isOpen, onClose, onSuccess }: AddEventModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    startTime: '',
    endTime: '',
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Set default times (next hour for start, 2 hours later for end)
  const getDefaultStartTime = () => {
    const now = new Date();
    now.setHours(now.getHours() + 1, 0, 0, 0);
    return now.toISOString();
  };

  const getDefaultEndTime = () => {
    const now = new Date();
    now.setHours(now.getHours() + 3, 0, 0, 0);
    return now.toISOString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      // Get auth token from localStorage (adjust key name based on your app)
      const token = localStorage.getItem('authToken') || localStorage.getItem('token');
      
      if (!token) {
        setError('Please log in to create events');
        setIsSubmitting(false);
        return;
      }

      // Use ISO strings directly (DateTimePicker already returns ISO strings)
      const startTime = formData.startTime;
      const endTime = formData.endTime;

      // Validate dates
      if (new Date(endTime) <= new Date(startTime)) {
        setError('End time must be after start time');
        setIsSubmitting(false);
        return;
      }

      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/calendar/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title,
          location: formData.location || undefined,
          startTime,
          endTime,
          description: formData.description || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to create event' }));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Reset form
      setFormData({
        title: '',
        location: '',
        startTime: '',
        endTime: '',
        description: '',
      });

      onSuccess?.();
      onClose();
    } catch (err: any) {
      console.error('Error creating event:', err);
      setError(err.message || 'Failed to create event. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData({
        title: '',
        location: '',
        startTime: '',
        endTime: '',
        description: '',
      });
      setError(null);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70">
      <div className="bg-white dark:bg-[#1e2a3a] rounded-lg shadow-xl w-full max-w-md md:max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-[#2d4a6f]">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Add New Event</h2>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-full transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4 text-gray-700 dark:text-gray-300" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-3 space-y-3">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-2">
              <p className="text-xs text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              <Calendar className="w-3.5 h-3.5 inline mr-1" />
              Event Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#0d1b2a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
              placeholder="Enter event title"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              <MapPin className="w-3.5 h-3.5 inline mr-1" />
              Location
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#0d1b2a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
              placeholder="Enter location (optional)"
            />
          </div>

          {/* Start Time */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              <Clock className="w-3.5 h-3.5 inline mr-1" />
              Start Time *
            </label>
            <DateTimePicker
              value={formData.startTime || getDefaultStartTime()}
              onChange={(value) => setFormData({ ...formData, startTime: value })}
              placeholder="Select start date and time"
              required
            />
          </div>

          {/* End Time */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              <Clock className="w-3.5 h-3.5 inline mr-1" />
              End Time *
            </label>
            <DateTimePicker
              value={formData.endTime || getDefaultEndTime()}
              onChange={(value) => setFormData({ ...formData, endTime: value })}
              placeholder="Select end date and time"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              <FileText className="w-3.5 h-3.5 inline mr-1" />
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#0d1b2a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent resize-none"
              placeholder="Enter event description (optional)"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-[#1e3a5f] rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#2d4a6f] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.title || !formData.startTime || !formData.endTime}
              className="flex-1 px-3 py-1.5 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-500 dark:to-purple-500 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 dark:hover:from-indigo-600 dark:hover:to-purple-600 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

