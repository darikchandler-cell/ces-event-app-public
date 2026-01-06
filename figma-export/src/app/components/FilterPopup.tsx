import { useState, useEffect } from 'react';
import { X, Filter } from 'lucide-react';
import { StripZone, zoneNames, zoneColors } from '../data/mockData';

interface FilterPopupProps {
  isOpen: boolean;
  onClose: () => void;
  selectedZones: StripZone[];
  selectedTimeFilter: 'all' | 'today' | 'tomorrow' | 'week';
  selectedHourFilter: 'all' | 'morning' | 'afternoon' | 'evening' | 'night';
  selectedYear?: number;
  showFoodOnly?: boolean;
  onApplyFilters: (zones: StripZone[], timeFilter: 'all' | 'today' | 'tomorrow' | 'week', hourFilter: 'all' | 'morning' | 'afternoon' | 'evening' | 'night', showFoodOnly: boolean, year: number) => void;
  onClearFilters: () => void;
}

export function FilterPopup({
  isOpen,
  onClose,
  selectedZones,
  selectedTimeFilter,
  selectedHourFilter,
  selectedYear,
  showFoodOnly = false,
  onApplyFilters,
  onClearFilters
}: FilterPopupProps) {
  const currentYear = new Date().getFullYear();
  const defaultYear = selectedYear ?? currentYear;
  
  // Generate last 3 years
  const availableYears = [currentYear, currentYear - 1, currentYear - 2];
  
  const [localZones, setLocalZones] = useState<StripZone[]>(selectedZones);
  const [localTimeFilter, setLocalTimeFilter] = useState<'all' | 'today' | 'tomorrow' | 'week'>(selectedTimeFilter);
  const [localHourFilter, setLocalHourFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>(selectedHourFilter);
  const [localSelectedYear, setLocalSelectedYear] = useState<number>(defaultYear);
  const [localShowFoodOnly, setLocalShowFoodOnly] = useState<boolean>(showFoodOnly);

  // Update local state when props change
  useEffect(() => {
    setLocalZones(selectedZones);
    setLocalTimeFilter(selectedTimeFilter);
    setLocalHourFilter(selectedHourFilter);
    setLocalSelectedYear(selectedYear ?? currentYear);
    setLocalShowFoodOnly(showFoodOnly);
  }, [selectedZones, selectedTimeFilter, selectedHourFilter, selectedYear, showFoodOnly, isOpen, currentYear]);

  if (!isOpen) return null;

  const toggleZone = (zone: StripZone) => {
    setLocalZones(prev =>
      prev.includes(zone)
        ? prev.filter(z => z !== zone)
        : [...prev, zone]
    );
  };

  const handleClear = () => {
    setLocalZones([]);
    setLocalTimeFilter('all');
    setLocalHourFilter('all');
    setLocalSelectedYear(currentYear);
    setLocalShowFoodOnly(false);
    onClearFilters();
  };

  const handleApply = () => {
    onApplyFilters(localZones, localTimeFilter, localHourFilter, localShowFoodOnly, localSelectedYear);
    onClose();
  };

  const hasActiveFilters = localZones.length > 0 || localTimeFilter !== 'all' || localHourFilter !== 'all' || localShowFoodOnly || localSelectedYear !== currentYear;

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
            <Filter className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Filters</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3 space-y-3">
          {/* Year Filters */}
          <div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Year</p>
            <div className="flex flex-wrap gap-1.5">
              {availableYears.map((year) => (
                <FilterChip
                  key={year}
                  label={year.toString()}
                  active={localSelectedYear === year}
                  onClick={() => setLocalSelectedYear(year)}
                />
              ))}
            </div>
          </div>

          {/* Date Filters */}
          <div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Date</p>
            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                label="All"
                active={localTimeFilter === 'all'}
                onClick={() => setLocalTimeFilter('all')}
              />
              <FilterChip
                label="Today"
                active={localTimeFilter === 'today'}
                onClick={() => setLocalTimeFilter('today')}
              />
              <FilterChip
                label="Tomorrow"
                active={localTimeFilter === 'tomorrow'}
                onClick={() => setLocalTimeFilter('tomorrow')}
              />
              <FilterChip
                label="This Week"
                active={localTimeFilter === 'week'}
                onClick={() => setLocalTimeFilter('week')}
              />
            </div>
          </div>

          {/* Hour Filters */}
          <div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Time of Day</p>
            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                label="All"
                active={localHourFilter === 'all'}
                onClick={() => setLocalHourFilter('all')}
              />
              <FilterChip
                label="Morning (6am-12pm)"
                active={localHourFilter === 'morning'}
                onClick={() => setLocalHourFilter('morning')}
              />
              <FilterChip
                label="Afternoon (12pm-5pm)"
                active={localHourFilter === 'afternoon'}
                onClick={() => setLocalHourFilter('afternoon')}
              />
              <FilterChip
                label="Evening (5pm-9pm)"
                active={localHourFilter === 'evening'}
                onClick={() => setLocalHourFilter('evening')}
              />
              <FilterChip
                label="Night (9pm-6am)"
                active={localHourFilter === 'night'}
                onClick={() => setLocalHourFilter('night')}
              />
            </div>
          </div>

          {/* Zone Filters */}
          <div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Zone</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(zoneNames) as StripZone[]).map((zone) => (
                <FilterChip
                  key={zone}
                  label={zoneNames[zone]}
                  active={localZones.includes(zone)}
                  onClick={() => toggleZone(zone)}
                  color={zoneColors[zone]}
                />
              ))}
            </div>
          </div>

          {/* Food Filter */}
          <div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Category</p>
            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                label="Food/Drink"
                active={localShowFoodOnly}
                onClick={() => setLocalShowFoodOnly(!localShowFoodOnly)}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-4 py-2 flex items-center justify-between gap-2 rounded-b-2xl">
          {hasActiveFilters && (
            <button
              onClick={handleClear}
              className="text-xs text-blue-600 dark:text-gray-400 hover:underline flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              Clear all
            </button>
          )}
          <div className="flex gap-2 ml-auto">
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
    </div>
  );
}

interface FilterChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  color?: string;
}

function FilterChip({ label, active, onClick, color }: FilterChipProps) {
  return (
    <button
      onClick={onClick}
      className={`
        px-2.5 py-1 rounded-full text-xs font-medium transition-all
        ${active
          ? 'bg-blue-600 text-white'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
        }
      `}
      style={
        active && color
          ? { backgroundColor: color }
          : {}
      }
    >
      {label}
    </button>
  );
}

