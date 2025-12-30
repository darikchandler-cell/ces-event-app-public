import { MapPin, Clock, Navigation, Calendar, Share2 } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, zoneNames } from '../../data/mockData';
import { format, formatDistanceToNow } from 'date-fns';

interface EventDetailScreenProps {
  event: Event;
  onBack: () => void;
  onSkip: () => void;
  onAddToRoute: () => void;
  isInRoute: boolean;
}

export function EventDetailScreen({
  event,
  onBack,
  onSkip,
  onAddToRoute,
  isInRoute
}: EventDetailScreenProps) {
  return (
    <MobileLayout
      showHeader={true}
      headerTitle="Event Details"
      showBackButton={true}
      onBack={onBack}
      showTabBar={false}
      headerActions={
        <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
          <Share2 className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        </button>
      }
    >
      <div className="pb-24">
        {/* Hero Section */}
        <div className="relative h-48 bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
          <div className="text-center px-4">
            <div
              className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
              style={{ backgroundColor: zoneColors[event.zone] }}
            >
              <Calendar className="w-8 h-8 text-white" />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Title & Zone */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: zoneColors[event.zone] }}
              />
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                {zoneNames[event.zone]}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
              {event.title}
            </h1>
          </div>

          {/* Time Info */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  {format(event.startTime, 'EEEE, MMMM d')}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {format(event.startTime, 'h:mm a')} - {format(event.endTime, 'h:mm a')}
                </p>
                <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                  Starts {formatDistanceToNow(event.startTime, { addSuffix: true })}
                </p>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">
                  {event.location}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {event.address}
                </p>
              </div>
            </div>
          </div>

          {/* Get Directions Button */}
          <button className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors">
            <Navigation className="w-5 h-5" />
            Get Directions
          </button>

          {/* Mini Map Preview */}
          <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center overflow-hidden">
            <div className="relative w-full h-full bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700">
              <div 
                className="absolute w-8 h-8 rounded-full flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2"
                style={{ 
                  backgroundColor: zoneColors[event.zone],
                  top: '50%',
                  left: '50%'
                }}
              >
                <MapPin className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white mb-2">
              About This Event
            </h2>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              {event.description}
            </p>
          </div>
        </div>

        {/* Fixed Bottom Actions */}
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-[#1a1a24] border-t border-gray-200 dark:border-gray-800 p-4 space-y-3 shadow-lg">
          {!isInRoute ? (
            <button
              onClick={onAddToRoute}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Add to Route
            </button>
          ) : (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 text-center">
              <p className="text-sm font-medium text-green-800 dark:text-green-200">
                ✓ Already in your route
              </p>
            </div>
          )}
          <button
            onClick={onSkip}
            className="w-full border border-red-500 text-red-500 py-3 px-4 rounded-lg font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            Skip Event
          </button>
        </div>
      </div>
    </MobileLayout>
  );
}