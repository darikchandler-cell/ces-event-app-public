import { useState, useEffect, useRef } from 'react';
import { MapPin, Clock, Navigation, Share2, Car, User } from 'lucide-react';
import { toast } from 'sonner';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, zoneNames, getZoneDisplayName, getZoneColor } from '../../data/mockData';
import { format, formatDistanceToNow } from 'date-fns';
import { EventMap } from '../EventMap';
import { FormattedContent } from '../ui/FormattedContent';

// Helper function to detect mobile devices
const isMobileDevice = (): boolean => {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || 
         ('ontouchstart' in window) || 
         (navigator.maxTouchPoints > 0);
};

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
  const [distance, setDistance] = useState<{ miles: number; driveTime: number; walkTime: number } | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isTitleSticky, setIsTitleSticky] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);

  // Calculate distance using Haversine formula
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 3959; // Earth's radius in miles
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  useEffect(() => {
    if (!event?.lat || !event?.lng || isNaN(event.lat) || isNaN(event.lng)) {
      console.log('Event missing coordinates:', { lat: event?.lat, lng: event?.lng });
      return;
    }

    setIsLoadingDistance(true);
    
    if (!navigator.geolocation) {
      console.log('Geolocation not available');
      setIsLoadingDistance(false);
      return;
    }

    console.log('Requesting location...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log('Location received:', position.coords);
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;

        const miles = calculateDistance(userLat, userLng, event.lat, event.lng);
        const driveTime = Math.round(miles * 3); // ~3 minutes per mile driving
        const walkTime = Math.round(miles * 20); // ~20 minutes per mile walking

        console.log('Distance calculated:', { miles, driveTime, walkTime });
        setDistance({ miles, driveTime, walkTime });
        setIsLoadingDistance(false);
      },
      (error) => {
        // Handle different error types gracefully
        let errorMessage = 'Location unavailable';
        if (error.code === 1) {
          // Permission denied - this is a user choice, not really an error
          errorMessage = 'Location permission denied';
          console.log('[EventDetail] Location permission denied by user - distance calculation unavailable');
        } else if (error.code === 2) {
          errorMessage = 'Location unavailable';
          console.warn('[EventDetail] Location unavailable:', error.message);
        } else if (error.code === 3) {
          errorMessage = 'Location request timeout';
          console.warn('[EventDetail] Location request timeout');
        } else {
          console.warn('[EventDetail] Location error:', error.message || 'Unknown error');
        }
        setLocationError(errorMessage);
        setIsLoadingDistance(false);
      },
      {
        enableHighAccuracy: false, // Changed to false to reduce permission prompts
        timeout: 10000,
        maximumAge: 300000 // Accept cached location up to 5 minutes old
      }
    );
  }, [event]);

  // Handle scroll to detect when title scrolls past
  useEffect(() => {
    const mainElement = document.querySelector('main.flex-1.overflow-y-auto') as HTMLElement;
    if (!mainElement || !titleRef.current) return;

    const handleScroll = () => {
      const titleRect = titleRef.current?.getBoundingClientRect();
      if (!titleRect) return;

      // Check if title has scrolled past the top of the viewport
      // Account for header height (approximately 60px)
      // Use a small threshold for smoother transition
      const headerHeight = 60;
      const threshold = 10;
      const isScrolledPast = titleRect.top < (headerHeight + threshold);

      setIsTitleSticky(isScrolledPast);
    };

    // Use requestAnimationFrame for smoother scroll handling
    let ticking = false;
    const optimizedScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    mainElement.addEventListener('scroll', optimizedScroll, { passive: true });
    
    // Initial check
    handleScroll();

    return () => {
      mainElement.removeEventListener('scroll', optimizedScroll);
    };
  }, [event]);

  const handleShare = async () => {
    const shareData = {
      title: event.title,
      text: `${event.title}\n${event.location}\n${format(event.startTime, 'EEEE, MMMM d, h:mm a')}`,
      url: window.location.href,
    };

    try {
      // Check if Web Share API is available (works on desktop in modern browsers)
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: Copy to clipboard
        const textToCopy = `${shareData.title}\n${shareData.text}\n${shareData.url}`;
        await navigator.clipboard.writeText(textToCopy);
        toast.success('Event details copied to clipboard!');
      }
    } catch (error: any) {
      // User cancelled or error occurred
      if (error.name !== 'AbortError') {
        console.error('Error sharing event:', error);
        // Fallback to clipboard if share fails
        try {
          const textToCopy = `${shareData.title}\n${shareData.text}\n${shareData.url}`;
          await navigator.clipboard.writeText(textToCopy);
          toast.success('Event details copied to clipboard!');
        } catch (clipboardError) {
          console.error('Error copying to clipboard:', clipboardError);
        }
      }
    }
  };

  const handleGetDirections = () => {
    if (!event) {
      toast.error('Event information is not available');
      return;
    }
    
    if (!event.lat || !event.lng || isNaN(event.lat) || isNaN(event.lng)) {
      toast.error('Event location is not available');
      return;
    }

    // Use Google Maps URL scheme that works on both web and mobile
    // This will open Google Maps app on mobile devices if installed, or browser on desktop
    const url = `https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lng}`;
    
    // On mobile, navigate directly to avoid blank tab
    if (isMobileDevice()) {
      window.location.href = url;
    } else {
      // Desktop: open in new tab
      window.open(url, '_blank');
    }
  };

  return (
    <MobileLayout
      showHeader={true}
      headerTitle={isTitleSticky ? event.title : "Event Details"}
      headerTitleClassName={isTitleSticky ? "text-lg font-bold text-gray-900 dark:text-white" : "text-xl font-semibold text-gray-900 dark:text-white"}
      showBackButton={true}
      onBack={onBack}
      showTabBar={false}
      headerActions={
        <button 
          onClick={handleShare}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          aria-label="Share event"
        >
          <Share2 className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        </button>
      }
    >
      <div className="pb-24">
        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Title & Zone */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: getZoneColor(event.zone, event.location || event.address) }}
              />
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                {getZoneDisplayName(event.zone, event.location || event.address, event.lat, event.lng)}
              </span>
            </div>
            <h1 
              ref={titleRef}
              className={`text-2xl font-bold text-gray-900 dark:text-white mb-1 transition-all duration-300 ease-in-out ${
                isTitleSticky ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
              }`}
            >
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
                <p className="text-sm text-blue-600 dark:text-gray-400 mt-1">
                  Starts {formatDistanceToNow(event.startTime, { addSuffix: true })}
                </p>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
                  onClick={(e) => {
                    // On mobile, prevent opening blank tab - let the native app handle it
                    if (isMobileDevice()) {
                      e.preventDefault();
                      window.location.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
                    }
                  }}
                  target={isMobileDevice() ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
                >
                  {event.location}
                </a>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {event.address}
                </p>
              </div>
            </div>
          </div>

          {/* Distance Info - Above Directions Button */}
          {isLoadingDistance && (
            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 dark:border-gray-700"></div>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Calculating distance...
              </span>
            </div>
          )}

          {distance && !isLoadingDistance && (
            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {distance.miles.toFixed(1)} mi • {distance.driveTime} min drive
                </span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {distance.miles.toFixed(1)} mi • {distance.walkTime} min walk
                </span>
              </div>
            </div>
          )}

          {locationError && !isLoadingDistance && !distance && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
              <p className="text-xs text-yellow-800 dark:text-yellow-200">
                {locationError}. Distance calculation unavailable.
              </p>
            </div>
          )}

          {/* Get Directions Button */}
          <button 
            onClick={handleGetDirections}
            className="w-full flex items-center justify-center gap-2 bg-transparent border-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400 py-3 px-4 rounded-lg font-medium hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all shadow-md hover:shadow-lg"
          >
            <Navigation className="w-5 h-5" />
            Get Directions
          </button>

          {/* Mini Map Preview */}
          <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden relative">
            <EventMap 
              lat={event.lat} 
              lng={event.lng} 
              title={event.title}
              className="rounded-lg"
              zone={event.zone}
              location={event.location}
              address={event.address}
            />
          </div>

          {/* Description */}
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white mb-2">
              About This Event
            </h2>
            <FormattedContent
              content={event.description}
              className="text-gray-600 dark:text-gray-400 leading-relaxed"
            />
          </div>
        </div>

        {/* Fixed Bottom Actions */}
        <div className="fixed bottom-0 left-0 right-0 w-full bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-3 shadow-lg">
          <div className="flex gap-2">
            {!isInRoute ? (
              <button
                onClick={onAddToRoute}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-1.5 px-3 rounded-md text-sm font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg"
              >
                Add to Route
              </button>
            ) : (
              <div className="flex-1 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md py-1.5 px-3 text-center flex items-center justify-center">
                <p className="text-sm font-medium text-green-800 dark:text-green-200">
                  ✓ In route
                </p>
              </div>
            )}
            <button
              onClick={onSkip}
              className="flex-1 border border-gray-500 text-gray-500 py-1.5 px-3 rounded-md text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900/20 transition-colors"
            >
              Skip Event
            </button>
          </div>
        </div>
      </div>
    </MobileLayout>
  );
}