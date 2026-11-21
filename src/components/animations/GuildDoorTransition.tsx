import React from "react";

interface GuildDoorTransitionProps {
  active: boolean;
}

export const GuildDoorTransition: React.FC<GuildDoorTransitionProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="wm-overlay wm-doors-overlay" aria-hidden="true">
      <div className="wm-door wm-door-left">
        <div className="wm-door-planks" />
      </div>
      <div className="wm-door wm-door-right">
        <div className="wm-door-planks" />
      </div>
      <div className="wm-door-badge">GUILDA</div>
    </div>
  );
};