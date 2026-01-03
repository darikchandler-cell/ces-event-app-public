import { useState } from 'react';
import { Check, AlertTriangle, TrendingUp, Map as MapIcon } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { EventCard } from '../EventCard';
import { Event, zoneNames } from '../../data/mockData';
import { isSameDay, differenceInMinutes } from 'date-fns';
import { ThemeToggle } from '../ThemeToggle';

interface RoutePlanningScreenProps {
  events: Event[];
  selectedEvents: string[];
  onToggleEvent: (eventId: string) => void;
  onOptimizeRoute: () => void;
  onViewOnMap: () => void;
  onResolveConflicts: (event1: Event, event2: Event) => void;
  currentTab: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
}

export function RoutePlanningScreen({
  events,
  selectedEvents,
  onToggleEvent,
  onOptimizeRoute,
  onViewOnMap,
  onResolveConflicts,
  currentTab,
  onTabChange
}: RoutePlanningScreenProps) {
  const [showQuickSelect, setShowQuickSelect] = useState(false);

  const selectedEventObjects = events.filter(e => selectedEvents.includes(e.id));
  
  // Detect conflicts (overlapping times)
  const conflicts = [];
  for (let i = 0; i < selectedEventObjects.length; i++) {
    for (let j = i + 1; j < selectedEventObjects.length; j++) {
      const event1 = selectedEventObjects[i];
      const event2 = selectedEventObjects[j];
      
      if (
        (event1.startTime <= event2.startTime && event1.endTime > event2.startTime) ||
        (event2.startTime <= event1.startTime && event2.endTime > event1.startTime)
      ) {
        conflicts.push([event1, event2] as [Event, Event]);
      }
    }
  }

  // Detect clusters (multiple events in same zone on same day)
  const clusters = new Map<string, Event[]>();
  selectedEventObjects.forEach(event => {
    const key = `${event.zone}-${event.startTime.toDateString()}`;
    if (!clusters.has(key)) {
      clusters.set(key, []);
    }
    clusters.get(key)!.push(event);
  });

  const significantClusters = Array.from(clusters.entries())
    .filter(([_, events]) => events.length >= 3)
    .map(([key, events]) => ({ zone: events[0].zone, events }));

  const handleQuickSelect = (zone: 'north' | 'central' | 'south' | 'off-strip') => {
    const zoneEvents = events.filter(e => e.zone === zone);
    zoneEvents.forEach(e => {
      if (!selectedEvents.includes(e.id)) {
        onToggleEvent(e.id);
      }
    });
  };

  const handleSelectToday = () => {
    const today = new Date();
    const todayEvents = events.filter(e => isSameDay(e.startTime, today));
    todayEvents.forEach(e => {
      if (!selectedEvents.includes(e.id)) {
        onToggleEvent(e.id);
      }
    });
  };

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Plan Your Route"
      showHeader={true}
      headerActions={<ThemeToggle />}
    >
      <div className="p-4 space-y-4 pb-24">
        {/* Quick Select Actions */}
        <div>
          <button
            onClick={() => setShowQuickSelect(!showQuickSelect)}
            className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline"
          >
            {showQuickSelect ? 'Hide Quick Select' : 'Show Quick Select'}
          </button>
          
          {showQuickSelect && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickSelect('north')}
                className="px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
              >
                North Strip
              </button>
              <button
                onClick={() => handleQuickSelect('central')}
                className="px-3 py-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
              >
                Central Strip
              </button>
              <button
                onClick={() => handleQuickSelect('south')}
                className="px-3 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 rounded-lg text-sm font-medium hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
              >
                South Strip
              </button>
              <button
                onClick={handleSelectToday}
                className="px-3 py-2 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 rounded-lg text-sm font-medium hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
              >
                Today's Events
              </button>
            </div>
          )}
        </div>

        {/* Selection Counter */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {selectedEvents.length} {selectedEvents.length === 1 ? 'event' : 'events'} selected
          </p>
        </div>

        {/* Conflict Warning */}
        {conflicts.length > 0 && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                  ⚠️ {conflicts.length} event {conflicts.length === 1 ? 'conflict' : 'conflicts'} detected
                </p>
                <p className="text-xs text-red-600 dark:text-red-300 mt-1">
                  Some events have overlapping times
                </p>
                <button
                  onClick={() => onResolveConflicts(conflicts[0][0], conflicts[0][1])}
                  className="mt-2 text-sm text-red-700 dark:text-red-300 font-medium hover:underline"
                >
                  Resolve Conflicts
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cluster Suggestion */}
        {significantClusters.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  💡 {significantClusters[0].events.length} events in {zoneNames[significantClusters[0].zone]} can be grouped together
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                  These events are close to each other and will save travel time
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Events List with Checkboxes */}
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Select Events
          </h2>
          
          {events.map((event) => {
            const isSelected = selectedEvents.includes(event.id);
            return (
              <div key={event.id} className="relative">
                <label className="flex items-start gap-3 cursor-pointer">
                  <div className="pt-4">
                    <div className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </div>
                  <div className="flex-1">
                    <EventCard
                      event={event}
                      onClick={() => onToggleEvent(event.id)}
                      isSelected={isSelected}
                    />
                  </div>
                </label>
              </div>
            );
          })}
        </div>

        {/* Selected Events Preview */}
        {selectedEvents.length > 0 && (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              Your Route Preview
            </h3>
            <div className="space-y-2 mb-4">
              {selectedEventObjects.map((event, idx) => (
                <div key={event.id} className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {event.title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {event.location}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              <p>Total: ~{selectedEvents.length * 2.5}mi • ~{selectedEvents.length * 35}min</p>
            </div>

            <div className="space-y-2">
              <button
                onClick={onOptimizeRoute}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Optimize Route
              </button>
              <button
                onClick={onViewOnMap}
                className="w-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
              >
                <MapIcon className="w-4 h-4" />
                View on Map
              </button>
            </div>
          </div>
        )}
      </div>
    </MobileLayout>
  );
}
