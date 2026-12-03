import React from "react";
import { BODY_MUSCLES_BY_VIEW, BODY_MUSCLE_LABELS } from "../data/bodyMuscles";
import type { BodyMuscle } from "../types/exercise";
import type { BodyModel } from "../types/user";

interface BodyMuscleSelectorProps {
  profile: BodyModel;
  selectedMuscles: BodyMuscle[];
  onChange: (muscles: BodyMuscle[]) => void;
}

interface MuscleRegionProps {
  muscle: BodyMuscle;
  selected: boolean;
  interactive: boolean;
  onToggle: (muscle: BodyMuscle) => void;
  children: React.ReactNode;
}

function MuscleRegion({ muscle, selected, interactive, onToggle, children }: MuscleRegionProps) {
  return (
    <g
      className={`wm-body-muscle-region${selected ? " is-selected" : ""}`}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={BODY_MUSCLE_LABELS[muscle]}
      aria-pressed={interactive ? selected : undefined}
      onClick={interactive ? () => onToggle(muscle) : undefined}
      onKeyDown={interactive ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle(muscle);
        }
      } : undefined}
    >
      <title>{BODY_MUSCLE_LABELS[muscle]}</title>
      {children}
    </g>
  );
}

interface BodyFigureProps extends BodyMuscleSelectorProps {
  view: "front" | "back";
  interactive: boolean;
}

function BodySilhouette({ profile, view, selectedMuscles, onChange, interactive }: BodyFigureProps) {
  const isSelected = (muscle: BodyMuscle) => selectedMuscles.includes(muscle);
  const toggleMuscle = (muscle: BodyMuscle) => {
    onChange(
      isSelected(muscle)
        ? selectedMuscles.filter((selected) => selected !== muscle)
        : [...selectedMuscles, muscle]
    );
  };
  const region = (muscle: BodyMuscle, children: React.ReactNode) => (
    <MuscleRegion
      key={muscle}
      muscle={muscle}
      selected={isSelected(muscle)}
      interactive={interactive}
      onToggle={toggleMuscle}
    >
      {children}
    </MuscleRegion>
  );

  const frontRegions = (
    <>
      {region("shoulders", <>
        <ellipse cx="67" cy="73" rx="16" ry="13" />
        <ellipse cx="133" cy="73" rx="16" ry="13" />
      </>)}
      {region("chest", <>
        <path d="M75 77 Q87 70 98 79 L98 100 Q85 105 74 97Z" />
        <path d="M102 79 Q113 70 125 77 L126 97 Q115 105 102 100Z" />
      </>)}
      {region("biceps", <>
        <ellipse cx="52" cy="104" rx="8" ry="19" />
        <ellipse cx="148" cy="104" rx="8" ry="19" />
      </>)}
      {region("forearms", <>
        <path d="M43 122 Q51 119 55 125 L45 147 Q42 153 37 151 Q32 149 35 143Z" />
        <path d="M157 122 Q149 119 145 125 L155 147 Q158 153 163 151 Q168 149 165 143Z" />
      </>)}
      {region("abs", <>
        <path d="M88 104 Q100 101 112 104 L111 146 Q100 151 89 146Z" />
        <path d="M90 114 H110 M90 124 H110 M90 134 H110" />
      </>)}
      {region("obliques", <>
        <path d="M77 105 L87 108 L86 143 L77 151 Q72 132 77 105Z" />
        <path d="M123 105 L113 108 L114 143 L123 151 Q128 132 123 105Z" />
      </>)}
      {region("quadriceps", <>
        <path d="M76 183 Q86 188 96 190 L91 243 Q82 250 76 241 L70 210Z" />
        <path d="M124 183 Q114 188 104 190 L109 243 Q118 250 124 241 L130 210Z" />
      </>)}
      {region("adductors", <>
        <path d="M97 190 L100 190 L98 237 L92 220Z" />
        <path d="M103 190 L100 190 L102 237 L108 220Z" />
      </>)}
      {region("calves", <>
        <path d="M75 250 Q82 254 89 250 L87 286 Q83 294 77 289Z" />
        <path d="M125 250 Q118 254 111 250 L113 286 Q117 294 123 289Z" />
      </>)}
    </>
  );

  const backRegions = (
    <>
      {region("shoulders", <>
        <ellipse cx="67" cy="73" rx="16" ry="13" />
        <ellipse cx="133" cy="73" rx="16" ry="13" />
      </>)}
      {region("triceps", <>
        <ellipse cx="52" cy="104" rx="8" ry="19" />
        <ellipse cx="148" cy="104" rx="8" ry="19" />
      </>)}
      {region("forearms", <>
        <path d="M43 122 Q51 119 55 125 L45 147 Q42 153 37 151 Q32 149 35 143Z" />
        <path d="M157 122 Q149 119 145 125 L155 147 Q158 153 163 151 Q168 149 165 143Z" />
      </>)}
      {region("upperBack", <>
        <path d="M82 65 Q100 76 118 65 L113 91 L100 103 L87 91Z" />
      </>)}
      {region("lats", <>
        <path d="M82 91 L98 101 L94 143 L80 135 Q73 116 82 91Z" />
        <path d="M118 91 L102 101 L106 143 L120 135 Q127 116 118 91Z" />
      </>)}
      {region("lowerBack", <>
        <path d="M96 105 H104 L108 157 L100 166 L92 157Z" />
      </>)}
      {region("glutes", <>
        <path d="M78 158 Q89 152 98 161 L97 184 Q85 191 77 180Z" />
        <path d="M122 158 Q111 152 102 161 L103 184 Q115 191 123 180Z" />
      </>)}
      {region("hamstrings", <>
        <path d="M78 187 Q87 189 96 187 L91 236 Q84 244 78 237Z" />
        <path d="M122 187 Q113 189 104 187 L109 236 Q116 244 122 237Z" />
      </>)}
      {region("calves", <>
        <path d="M75 250 Q82 254 89 250 L87 286 Q83 294 77 289Z" />
        <path d="M125 250 Q118 254 111 250 L113 286 Q117 294 123 289Z" />
      </>)}
    </>
  );

  return (
    <div className={`wm-body-figure ${profile === "feminine" ? "is-feminine" : "is-masculine"}`}>
      <h4>{view === "front" ? "Frente" : "Costas"}</h4>
      <svg
        viewBox="0 0 200 330"
        role="group"
        aria-label={`Modelo corporal: ${view === "front" ? "frente" : "costas"}`}
      >
        <g className="wm-body-silhouette">
          <circle cx="100" cy="25" r="16" />
          <path d="M91 43 H109 L113 61 L100 69 L87 61Z" />
          <path d={profile === "feminine"
            ? "M84 58 Q69 61 59 70 L69 108 Q73 122 74 140 L71 160 Q69 177 81 187 Q89 195 100 197 Q111 195 119 187 Q131 177 129 160 L126 140 Q127 122 131 108 L141 70 Q131 61 116 58 L108 54 H92Z"
            : "M79 58 Q64 61 52 70 L66 110 Q72 124 73 140 L71 160 Q69 177 81 187 Q89 195 100 197 Q111 195 119 187 Q131 177 129 160 L127 140 Q128 124 134 110 L148 70 Q136 61 121 58 L108 54 H92Z"} />
          <path d="M59 69 Q47 71 42 84 L31 124 Q28 137 34 145 Q39 150 43 140 L57 105 L70 93Z" />
          <path d="M141 69 Q153 71 158 84 L169 124 Q172 137 166 145 Q161 150 157 140 L143 105 L130 93Z" />
          <path d="M81 180 Q69 185 70 204 L75 242 L72 289 Q71 302 78 305 Q85 306 88 295 L94 245 L100 196Z" />
          <path d="M119 180 Q131 185 130 204 L125 242 L128 289 Q129 302 122 305 Q115 306 112 295 L106 245 L100 196Z" />
          <path d="M72 298 Q66 306 69 311 H87 Q91 307 87 301Z M128 298 Q134 306 131 311 H113 Q109 307 113 301Z" />
        </g>
        {view === "front" ? frontRegions : backRegions}
      </svg>
    </div>
  );
}

export const BodyMuscleSelector: React.FC<BodyMuscleSelectorProps> = (props) => {
  const selected = new Set(props.selectedMuscles);

  return (
    <fieldset className="wm-body-muscle-selector">
      <legend>Selecione os músculos trabalhados</legend>
      <p>Clique nas regiões verdes do modelo. Você pode marcar músculos na frente e nas costas.</p>
      <div className="wm-body-figures">
        <BodySilhouette {...props} view="front" interactive />
        <BodySilhouette {...props} view="back" interactive />
      </div>
      <div className="wm-body-muscle-list" aria-label="Músculos selecionáveis">
        {Array.from(new Set([
          ...BODY_MUSCLES_BY_VIEW.front,
          ...BODY_MUSCLES_BY_VIEW.back,
        ])).map((muscle) => (
          <button
            type="button"
            key={muscle}
            className={selected.has(muscle) ? "is-selected" : ""}
            aria-pressed={selected.has(muscle)}
            onClick={() => {
              props.onChange(
                selected.has(muscle)
                  ? props.selectedMuscles.filter((selectedMuscle) => selectedMuscle !== muscle)
                  : [...props.selectedMuscles, muscle]
              );
            }}
          >
            {BODY_MUSCLE_LABELS[muscle]}
          </button>
        ))}
      </div>
    </fieldset>
  );
};

export const BodyMuscleMap: React.FC<Pick<BodyMuscleSelectorProps, "profile" | "selectedMuscles">> = ({
  profile,
  selectedMuscles,
}) => (
  <div className="wm-body-figures wm-body-muscle-map" aria-label="Mapa corporal dos músculos trabalhados">
    <BodySilhouette
      profile={profile}
      selectedMuscles={selectedMuscles}
      onChange={() => undefined}
      view="front"
      interactive={false}
    />
    <BodySilhouette
      profile={profile}
      selectedMuscles={selectedMuscles}
      onChange={() => undefined}
      view="back"
      interactive={false}
    />
  </div>
);
