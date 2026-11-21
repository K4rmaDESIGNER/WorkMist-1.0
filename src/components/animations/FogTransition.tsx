import React from "react";

interface FogTransitionProps {
  active: boolean;
}

export const FogTransition: React.FC<FogTransitionProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="wm-overlay wm-fog-overlay" aria-hidden="true">
      <div className="wm-fog-left" />
      <div className="wm-fog-right" />
      <div className="wm-fog-label">ESPAÇO ACIMA DA NÉVOA</div>
    </div>
  );
};