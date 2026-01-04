import { useState, useEffect, useMemo } from 'react';
import { Check, Map as MapIcon } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { EventCard } from '../EventCard';
import { Event, zoneNames, StripZone } from '../../data/mockData';
import { isSameDay, differenceInMinutes } from 'date-fns';
import { AddEventButton } from '../AddEventButton';
import { MenuButton } from '../MenuButton';
import { AddEventModal } from '../AddEventModal';
import { QuickSelectFilterPopup } from '../QuickSelectFilterPopup';

interface RoutePlanningScreenProps {
  events: Event[];
  selectedEvents: string[];
  onToggleEvent: (eventId: string) => void;
  onSelectAll?: (eventIds: string[]) => void;
  onDeselectAll?: (eventIds: string[]) => void;
  onOptimizeRoute: () => void;
  onViewOnMap: () => void;
  currentTab: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
  onSignOut?: () => void;
  onSettingsClick?: () => void;
}

export function RoutePlanningScreen({
  events,
  selectedEvents,
  onToggleEvent,
  onSelectAll,
  onDeselectAll,
  onOptimizeRoute,
  onViewOnMap,
  currentTab,
  onTabChange,
  onSignOut,
  onSettingsClick
}: RoutePlanningScreenProps) {
  const [showQuickSelectPopup, setShowQuickSelectPopup] = useState(false);
  const [displayedEvents, setDisplayedEvents] = useState<Event[]>(events);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);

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

  const handleApplyFilters = (filtered: Event[]) => {
    setDisplayedEvents(filtered);
    // Auto-select all filtered events
    filtered.forEach(e => {
      if (!selectedEvents.includes(e.id)) {
        onToggleEvent(e.id);
      }
    });
  };

  // Reset displayed events when events prop changes
  useEffect(() => {
    setDisplayedEvents(events);
  }, [events]);

  // Check if all displayed events are selected
  const allDisplayedSelected = useMemo(() => {
    if (displayedEvents.length === 0) return false;
    return displayedEvents.every(e => selectedEvents.includes(e.id));
  }, [displayedEvents, selectedEvents]);

  // Check if any displayed events are selected
  const anyDisplayedSelected = useMemo(() => {
    if (displayedEvents.length === 0) return false;
    return displayedEvents.some(e => selectedEvents.includes(e.id));
  }, [displayedEvents, selectedEvents]);

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Plan Your Route"
      showHeader={true}
      onSignOut={onSignOut}
      onSettingsClick={onSettingsClick}
      isMenuOpen={isMenuOpen}
      onMenuToggle={setIsMenuOpen}
    >
      <div className="p-4 space-y-4 pb-24">
        {/* Quick Select Actions */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowQuickSelectPopup(true)}
            className="text-sm text-blue-600 dark:text-gray-400 font-medium hover:underline"
          >
            Show Quick Select
          </button>
          {displayedEvents.length !== events.length && (
            <button
              onClick={() => setDisplayedEvents(events)}
              className="text-sm text-gray-600 dark:text-gray-400 font-medium hover:underline"
            >
              Show All Events
            </button>
          )}
        </div>

        {/* Selection Counter */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {selectedEvents.length} {selectedEvents.length === 1 ? 'event' : 'events'} selected
          </p>
          <div className="flex items-center gap-3">
            {displayedEvents.length > 0 && (
              <>
                {anyDisplayedSelected ? (
                  <button
                    onClick={() => {
                      // Deselect all displayed events
                      const eventIdsToDeselect = displayedEvents
                        .filter(event => selectedEvents.includes(event.id))
                        .map(event => event.id);
                      
                      if (onDeselectAll && eventIdsToDeselect.length > 0) {
                        onDeselectAll(eventIdsToDeselect);
                      } else {
                        // Fallback to individual toggles if bulk function not provided
                        eventIdsToDeselect.forEach(eventId => {
                          onToggleEvent(eventId);
                        });
                      }
                    }}
                    className="text-sm text-red-600 dark:text-red-400 font-medium hover:underline"
                  >
                    {allDisplayedSelected ? 'Deselect All' : 'Deselect Selected'}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      // Select all displayed events
                      const eventIdsToSelect = displayedEvents
                        .filter(event => !selectedEvents.includes(event.id))
                        .map(event => event.id);
                      
                      if (onSelectAll && eventIdsToSelect.length > 0) {
                        onSelectAll(eventIdsToSelect);
                      } else {
                        // Fallback to individual toggles if bulk function not provided
                        eventIdsToSelect.forEach(eventId => {
                          onToggleEvent(eventId);
                        });
                      }
                    }}
                    className="text-sm text-blue-600 dark:text-gray-400 font-medium hover:underline"
                  >
                    Select All
                  </button>
                )}
              </>
            )}
          </div>
        </div>


        {/* Events List with Checkboxes */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Select Events
            </h2>
            {displayedEvents.length !== events.length && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Showing {displayedEvents.length} of {events.length}
              </span>
            )}
          </div>
          
          {displayedEvents.map((event) => {
            const isSelected = selectedEvents.includes(event.id);
            return (
              <div key={event.id} className="relative w-full min-w-0">
                <label className="flex items-start gap-3 cursor-pointer w-full min-w-0">
                  <div className="pt-4 flex-shrink-0">
                    <div 
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleEvent(event.id);
                      }}
                      className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600'
                          : 'border-gray-300 dark:border-gray-700'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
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
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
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
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                Optimize Route
              </button>
              <button
                onClick={onViewOnMap}
                className="w-full border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-100 dark:hover:bg-[#1e3a5f] transition-colors flex items-center justify-center gap-2"
              >
                <MapIcon className="w-4 h-4" />
                View on Map
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Select Filter Popup */}
      {showQuickSelectPopup && (
        <QuickSelectFilterPopup
          events={events}
          onApplyFilters={handleApplyFilters}
          onClose={() => setShowQuickSelectPopup(false)}
          selectedEvents={selectedEvents}
        />
      )}

      {/* Add Event Modal */}
      <AddEventModal
        isOpen={showAddEventModal}
        onClose={() => setShowAddEventModal(false)}
        onSuccess={() => {
          // Refresh events list after successful creation
          window.dispatchEvent(new CustomEvent('refreshEvents'));
        }}
      />

      {/* Floating Button Pair */}
      <MenuButton onClick={() => setIsMenuOpen(true)} />
      <AddEventButton onClick={() => setShowAddEventModal(true)} />
    </MobileLayout>
  );
}
