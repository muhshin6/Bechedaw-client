"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";

export function KanbanFilters({ filters = [], className = "" }) {
  if (!filters.length) return null;
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {filters.map((filter) => (
        <Select
          key={filter.key}
          value={String(filter.value ?? "all")}
          onValueChange={(value) => filter.onChange(value)}
        >
          <SelectTrigger
            className={filter.className || "w-auto min-w-32"}
            aria-label={filter.label}
          >
            <SelectValue placeholder={filter.label} />
          </SelectTrigger>
          <SelectContent>
            {filter.options.map((option) => (
              <SelectItem key={String(option.value)} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  );
}
