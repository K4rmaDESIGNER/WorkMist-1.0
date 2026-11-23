import React from "react";
import doorImage from "../../assets/door.png";

interface GuildDoorTransitionProps {
  active: boolean;
}

export const GuildDoorTransition: React.FC<GuildDoorTransitionProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="wm-overlay wm-doors-overlay" aria-hidden="true">
      <div className="wm-door wm-door-left">
        <img className="wm-door-art" src={doorImage} alt="" draggable={false} />
      </div>
      <div className="wm-door wm-door-right">
        <img className="wm-door-art" src={doorImage} alt="" draggable={false} />
      </div>
      <div className="wm-door-badge">GUILDA</div>
    </div>
  );
};