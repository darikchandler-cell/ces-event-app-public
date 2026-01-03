import { AlertTriangle, Clock, MapPin, Navigation } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, zoneNames } from '../../data/mockData';
import { format, differenceInMinutes } from 'date-fns';

interface ConflictResolutionScreenProps {
  event1: Event;
  event2: Event;
  onKeepEvent: (eventId: string) => void;
  onSkipBoth: () => void;
  onBack: () => void;
}

export function ConflictResolutionScreen({
  event1,
  event2,
  onKeepEvent,
  onSkipBoth,
  onBack
}: ConflictResolutionScreenProps) {
  // Calculate overlap
  const overlapStart = new Date(Math.max(event1.startTime.getTime(), event2.startTime.getTime()));
  const overlapEnd = new Date(Math.min(event1.endTime.getTime(), event2.endTime.getTime()));
  const overlapMinutes = differenceInMinutes(overlapEnd, overlapStart);

  // Calculate distance (simplified)
  const distance = Math.sqrt(
    Math.pow(event1.lat - event2.lat, 2) + Math.pow(event1.lng - event2.lng, 2)
  ) * 69; // Rough miles conversion
  
  const travelTime = Math.round(distance * 3); // Rough estimate: 3 min per mile

  return (
    <MobileLayout
      showHeader={true}
      headerTitle="Resolve Conflict"
      showBackButton={true}
      onBack={onBack}
      showTabBar={false}
    >
      <div className="p-4 space-y-6 pb-24">
        {/* Warning Banner */}
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold text-red-800 dark:text-red-200 mb-1">
                Event Conflict Detected
              </h2>
              <p className="text-sm text-red-600 dark:text-red-300">
                These events overlap by {overlapMinutes} minutes
              </p>
              {travelTime > 30 && (
                <p className="text-sm text-red-600 dark:text-red-300 mt-1">
                  Also {travelTime} minutes apart by car
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Conflict Details */}
        <div className="text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Choose which event to keep in your route
          </p>
        </div>

        {/* Event 1 */}
        <div className="relative">
          <div className="absolute -left-2 top-6 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold z-10">
            1
          </div>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border-2 border-gray-200 dark:border-[#2d4a6f] p-4 pl-8">
            {/* Zone Color Bar */}
            <div
              className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg"
              style={{ backgroundColor: zoneColors[event1.zone] }}
            />

            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: zoneColors[event1.zone] }}
                  />
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {zoneNames[event1.zone]}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {event1.title}
                </h3>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <Clock className="w-4 h-4" />
                  <span>
                    {format(event1.startTime, 'h:mm a')} - {format(event1.endTime, 'h:mm a')}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <MapPin className="w-4 h-4" />
                  <span>{event1.location}</span>
                </div>
              </div>

              <button
                onClick={() => onKeepEvent(event1.id)}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2.5 px-4 rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                Keep This Event
              </button>
            </div>
          </div>
        </div>

        {/* VS Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-gray-300 dark:bg-gray-600" />
          <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 px-3">
            OR
          </span>
          <div className="flex-1 h-px bg-gray-300 dark:bg-gray-600" />
        </div>

        {/* Event 2 */}
        <div className="relative">
          <div className="absolute -left-2 top-6 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold z-10">
            2
          </div>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border-2 border-gray-200 dark:border-[#2d4a6f] p-4 pl-8">
            {/* Zone Color Bar */}
            <div
              className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg"
              style={{ backgroundColor: zoneColors[event2.zone] }}
            />

            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: zoneColors[event2.zone] }}
                  />
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {zoneNames[event2.zone]}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {event2.title}
                </h3>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <Clock className="w-4 h-4" />
                  <span>
                    {format(event2.startTime, 'h:mm a')} - {format(event2.endTime, 'h:mm a')}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <MapPin className="w-4 h-4" />
                  <span>{event2.location}</span>
                </div>
              </div>

              <button
                onClick={() => onKeepEvent(event2.id)}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2.5 px-4 rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                Keep This Event
              </button>
            </div>
          </div>
        </div>

        {/* Map Preview */}
        <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-lg overflow-hidden relative">
          {/* Event 1 Marker */}
          <div
            className="absolute w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: zoneColors[event1.zone],
              top: '30%',
              left: '35%',
              transform: 'translate(-50%, -50%)'
            }}
          >
            <MapPin className="w-5 h-5 text-white" />
          </div>
          {/* Event 2 Marker */}
          <div
            className="absolute w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: zoneColors[event2.zone],
              top: '60%',
              left: '65%',
              transform: 'translate(-50%, -50%)'
            }}
          >
            <MapPin className="w-5 h-5 text-white" />
          </div>
          {/* Distance Line */}
          <svg className="absolute inset-0 w-full h-full">
            <line
              x1="35%"
              y1="30%"
              x2="65%"
              y2="60%"
              stroke="#EF4444"
              strokeWidth="2"
              strokeDasharray="4,4"
            />
          </svg>
          {/* Distance Label */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-[#1e2a3a] px-3 py-1 rounded-full shadow-lg border border-gray-200 dark:border-[#2d4a6f]">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {distance.toFixed(1)} mi • {travelTime} min
              </span>
            </div>
          </div>
        </div>

        {/* Skip Both Button */}
        <button
          onClick={onSkipBoth}
          className="w-full border border-red-500 text-red-500 py-3 px-4 rounded-lg font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          Skip Both Events
        </button>
      </div>
    </MobileLayout>
  );
}