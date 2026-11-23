import React from "react";
import mistImage from "../../assets/mist.png";

interface FogTransitionProps {
  active: boolean;
}

export const FogTransition: React.FC<FogTransitionProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="wm-overlay wm-fog-overlay" aria-hidden="true">
      <div className="wm-fog-half wm-fog-left">
        <img src={mistImage} alt="" draggable={false} />
      </div>
      <div className="wm-fog-half wm-fog-right">
        <img src={mistImage} alt="" draggable={false} />
      </div>
      <div className="wm-fog-label">ESPAÇO ACIMA DA NÉVOA</div>
    </div>
  );
};