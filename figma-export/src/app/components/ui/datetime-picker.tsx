"use client";

import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "./utils";

interface DateTimePickerProps {
  value?: string; // ISO datetime string or empty
  onChange: (value: string) => void; // Returns ISO datetime string
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick a date and time",
  className,
  disabled = false,
  required = false,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(
    value ? new Date(value) : undefined
  );
  const [timeValue, setTimeValue] = React.useState<string>(() => {
    if (value) {
      const date = new Date(value);
      return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    }
    return "12:00";
  });

  // Update selectedDate when value prop changes
  React.useEffect(() => {
    if (value) {
      const date = new Date(value);
      setSelectedDate(date);
      setTimeValue(
        `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
      );
    } else {
      setSelectedDate(undefined);
      setTimeValue("12:00");
    }
  }, [value]);

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      // Combine date with time
      const [hours, minutes] = timeValue.split(":").map(Number);
      const combinedDate = new Date(date);
      combinedDate.setHours(hours, minutes, 0, 0);
      onChange(combinedDate.toISOString());
    } else if (!selectedDate && !value) {
      // If no date selected and no value, initialize with today's date
      const today = new Date();
      const [hours, minutes] = timeValue.split(":").map(Number);
      today.setHours(hours, minutes, 0, 0);
      setSelectedDate(today);
      onChange(today.toISOString());
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    setTimeValue(newTime);
    if (selectedDate) {
      const [hours, minutes] = newTime.split(":").map(Number);
      const combinedDate = new Date(selectedDate);
      combinedDate.setHours(hours, minutes, 0, 0);
      onChange(combinedDate.toISOString());
    } else if (!value) {
      // If no date selected but time changed, initialize with today's date
      const today = new Date();
      const [hours, minutes] = newTime.split(":").map(Number);
      today.setHours(hours, minutes, 0, 0);
      setSelectedDate(today);
      onChange(today.toISOString());
    }
  };

  const displayValue = selectedDate
    ? `${format(selectedDate, "PPP")} at ${timeValue}`
    : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "w-full px-3 py-2 border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#0d1b2a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-left flex items-center justify-between",
            !selectedDate && "text-gray-500 dark:text-gray-400",
            disabled && "opacity-50 cursor-not-allowed",
            className
          )}
        >
          <span className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" />
            {displayValue}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-0 bg-white dark:bg-[#1e2a3a] border-gray-200 dark:border-[#2d4a6f]"
        align="start"
      >
        <div className="p-3">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleDateSelect}
            defaultMonth={selectedDate || new Date()}
            initialFocus
            className="rounded-md"
          />
          <div className="p-3 border-t border-gray-200 dark:border-[#2d4a6f]">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Clock className="w-4 h-4" />
              Time
            </label>
            <input
              type="time"
              value={timeValue}
              onChange={handleTimeChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#0d1b2a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
            />
          </div>
        </div>
      </PopoverContent>
      {required && (
        <input
          type="hidden"
          value={value || ""}
          required={required}
        />
      )}
    </Popover>
  );
}

