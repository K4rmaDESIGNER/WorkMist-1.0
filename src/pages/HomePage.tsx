import React, { useEffect, useRef, useState } from "react";
import { Download, Upload, RotateCcw } from "lucide-react";
import { useNavigationStore } from "../store/useNavigationStore";
import { useUserStore } from "../store/useUserStore";
import { exportWorkMistJSON } from "../storage/backup/exportJSON";
import { importWorkMistJSON } from "../storage/backup/importJSON";
import { calculateRankFromAttributes } from "../systems/progression/ranks";

export const HomePage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const data = useUserStore((s) => s.data);
  const replaceAllData = useUserStore((s) => s.replaceAllData);
  const resetAllData = useUserStore((s) => s.resetAllData);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { rank, average } = calculateRankFromAttributes(data.userStatus.attributes);
  const { hp, maxHp, stamina, maxStamina } = data.userStatus.vitality;
  const { STR, INT, DEX, WIS, FIN } = data.userStatus.attributes;

  const statusSlides = [
    `Rank ${rank} • Média de Atributos: ${average}`,
    `Vitalidade (HP): ${hp}/${maxHp} • Vigor (Stamina): ${stamina}/${maxStamina}`,
    `STR ${STR} • INT ${INT} • DEX ${DEX} • WIS ${WIS} • FIN ${FIN}`,
  ];

  const [slideIndex, setSlideIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let swapTimeout: number | undefined;

    const interval = window.setInterval(() => {
      setVisible(false);
      swapTimeout = window.setTimeout(() => {
        setSlideIndex((prev) => (prev + 1) % statusSlides.length);
        setVisible(true);
      }, 450);
    }, 3400);

    return () => {
      window.clearInterval(interval);
      if (swapTimeout) window.clearTimeout(swapTimeout);
    };
  }, [statusSlides.length]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importWorkMistJSON(file);
      replaceAllData(imported);
      alert("Backup JSON importado com sucesso!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Falha ao importar JSON.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <main className="wm-home">
      <div className="wm-home-top">
        <h1 className="wm-title">WORKMIST</h1>
        <div className={`wm-status-ticker ${visible ? "is-visible" : "is-hidden"}`}>
          {statusSlides[slideIndex]}
        </div>
      </div>

      <div className="wm-xyz-stack">
        <button
          type="button"
          className="wm-xyz-btn"
          onClick={() => navigateToWorld("world-x", "fog")}
        >
          Espaço Acima da Névoa
        </button>

        <button
          type="button"
          className="wm-xyz-btn"
          onClick={() => navigateToWorld("world-y", "doors")}
        >
          Guilda
        </button>

        <button
          type="button"
          className="wm-xyz-btn"
          onClick={() => navigateToWorld("world-z", "zoom")}
        >
          Insight
        </button>
      </div>

      <footer className="wm-json-footer">
        <button
          type="button"
          className="wm-btn-secondary"
          onClick={() => exportWorkMistJSON(data)}
        >
          <Download size={15} /> Exportar JSON
        </button>

        <button
          type="button"
          className="wm-btn-secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={15} /> Importar JSON
        </button>

        <button
          type="button"
          className="wm-btn-secondary"
          onClick={() => {
            if (confirm("Deseja resetar todos os dados locais do WorkMist?")) {
              resetAllData();
            }
          }}
        >
          <RotateCcw size={15} /> Resetar
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          style={{ display: "none" }}
          onChange={handleImportFile}
        />
      </footer>
    </main>
  );
};