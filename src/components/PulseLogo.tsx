import React from "react";

interface PulseLogoProps {
  className?: string;
}

export const PulseLogo: React.FC<PulseLogoProps> = ({ className = "" }) => (
  <img
    className={className}
    src="/assets/optimized-v3/pulse-logo.webp"
    width="220"
    height="52"
    alt="PULSE"
    decoding="async"
  />
);
