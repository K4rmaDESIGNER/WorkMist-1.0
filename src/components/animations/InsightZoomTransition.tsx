import React from "react";

interface InsightZoomTransitionProps {
  active: boolean;
}

export const InsightZoomTransition: React.FC<InsightZoomTransitionProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="wm-overlay wm-zoom-overlay" aria-hidden="true">
      <div className="wm-zoom-ring ring-1" />
      <div className="wm-zoom-ring ring-2" />
      <div className="wm-zoom-ring ring-3" />
      <div className="wm-zoom-core">INSIGHT</div>
    </div>
  );
};