// app/components/manual-location-input.tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ManualLocationInputProps {
  onLocationChange: (location: string) => void;
  initialLocation?: string;
}

export function ManualLocationInput({
  onLocationChange,
  initialLocation = "",
}: ManualLocationInputProps) {
  const [location, setLocation] = useState(initialLocation);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (location.trim()) {
      onLocationChange(location.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-center">
      <Input
        type="text"
        placeholder="Enter your location (city, country)"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        className="flex-grow"
      />
      <Button type="submit">Set Location</Button>
    </form>
  );
}
