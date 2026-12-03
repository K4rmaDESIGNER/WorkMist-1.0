import React from "react";

interface ColorPalettePickerProps {
  legend: string;
  value: string;
  onChange: (color: string) => void;
}

const SPECTRUM_NAMES = [
  "Vermelho",
  "Vermelho-alaranjado",
  "Laranja",
  "Amarelo",
  "Amarelo-limão",
  "Verde-limão",
  "Verde",
  "Verde-água",
  "Turquesa",
  "Ciano",
  "Azul-ciano",
  "Azul",
  "Azul-anil",
  "Azul-violeta",
  "Violeta",
  "Magenta",
  "Rosa",
  "Rosa-avermelhado",
];

const COLORS = [
  { name: "Preto", value: "#000000" },
  ...SPECTRUM_NAMES.map((name, index) => ({
    name,
    value: `hsl(${index * 20} 100% 50%)`,
  })),
  { name: "Branco", value: "#ffffff" },
];

function colorToHex(value: string): string | null {
  const hexMatch = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const hex = hexMatch[1].length === 3
      ? hexMatch[1].split("").map((digit) => digit + digit).join("")
      : hexMatch[1];
    return `#${hex.toLowerCase()}`;
  }

  const hslMatch = value.match(/^hsl\(\s*(-?[\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/i);
  if (!hslMatch) return null;

  const hue = ((((Number(hslMatch[1]) % 360) + 360) % 360) / 360);
  const saturation = Math.max(0, Math.min(100, Number(hslMatch[2]))) / 100;
  const lightness = Math.max(0, Math.min(100, Number(hslMatch[3]))) / 100;
  const channel = (offset: number) => {
    const k = (offset + hue * 12) % 12;
    const chroma = saturation * Math.min(lightness, 1 - lightness);
    return lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const rgb = [channel(0), channel(8), channel(4)]
    .map((component) => Math.round(component * 255).toString(16).padStart(2, "0"))
    .join("");

  return `#${rgb}`;
}

export const ColorPalettePicker: React.FC<ColorPalettePickerProps> = ({ legend, value, onChange }) => {
  const currentColor = colorToHex(value);

  return (
    <fieldset className="wm-color-palette">
      <legend>{legend}</legend>
      {COLORS.map((color, index) => (
        <button
          type="button"
          key={color.name}
          className={currentColor === colorToHex(color.value) ? "is-selected" : ""}
          style={{ background: color.value }}
          onClick={() => onChange(color.value)}
          aria-label={`Cor ${index + 1} de 20: ${color.name}`}
          aria-pressed={currentColor === colorToHex(color.value)}
          title={color.name}
        />
      ))}
    </fieldset>
  );
};
