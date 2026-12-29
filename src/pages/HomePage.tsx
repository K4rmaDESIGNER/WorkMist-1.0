import React, { useRef } from "react";
import {
  ArrowUpRight,
  Brain,
  CalendarDays,
  Download,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  Upload,
} from "lucide-react";
import { useNavigationStore } from "../store/useNavigationStore";
import { useUserStore } from "../store/useUserStore";
import { exportWorkMistJSON } from "../storage/backup/exportJSON";
import { importWorkMistJSON } from "../storage/backup/importJSON";

interface HomePageProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ theme, onToggleTheme }) => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const data = useUserStore((s) => s.data);
  const replaceAllData = useUserStore((s) => s.replaceAllData);
  const resetAllData = useUserStore((s) => s.resetAllData);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      <header className="wm-command-bar">
        <div className="wm-brand-lockup">
          <span className="wm-brand-mark" aria-hidden="true"><span>W</span></span>
          <span>WORK<span>MIST</span></span>
        </div>
        <div className="wm-command-context">
          <span className="wm-live-indicator" />
          <span>PAINEL DE CONTROLE</span>
        </div>
        <div className="wm-command-controls">
          <div className="wm-command-rank" aria-label="Sistema operacional">
            <span className="wm-live-indicator" />
            <span>OPERACIONAL</span>
          </div>
          <button
            type="button"
            className="wm-theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === "light" ? "Ativar tema noturno" : "Ativar tema diurno"}
          >
            {theme === "light" ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            {theme === "light" ? "Tema noturno" : "Tema diurno"}
          </button>
        </div>
      </header>

      <div className="wm-dashboard">
        <section className="wm-home-console">
          <div className="wm-home-intro">
            <span className="wm-eyebrow">SISTEMA PESSOAL / ONLINE</span>
            <h1>Central de operações</h1>
            <p className="wm-home-guide">Selecione uma área para continuar.</p>
          </div>

          <div className="wm-section-heading">
            <span>ÁREAS DE OPERAÇÃO</span>
            <span>SELECIONE UM DESTINO <ArrowUpRight size={13} aria-hidden="true" /></span>
          </div>

          <nav className="wm-xyz-stack" aria-label="Áreas de operação">
            <button
              type="button"
              className="wm-xyz-btn"
              onClick={() => navigateToWorld("world-x", "fog")}
            >
              <span className="wm-destination-icon"><CalendarDays size={21} aria-hidden="true" /></span>
              <span className="wm-destination-copy">
                <small>01 / ORGANIZAÇÃO</small>
                <strong>Espaço Acima da Névoa</strong>
                <span>Planejamento, ideias e finanças</span>
              </span>
              <ArrowUpRight className="wm-destination-arrow" size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="wm-xyz-btn"
              onClick={() => navigateToWorld("world-y", "doors")}
            >
              <span className="wm-destination-icon"><Shield size={21} aria-hidden="true" /></span>
              <span className="wm-destination-copy">
                <small>02 / PROGRESSO</small>
                <strong>Guilda</strong>
                <span>Missões, treinos e recuperação</span>
              </span>
              <ArrowUpRight className="wm-destination-arrow" size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="wm-xyz-btn"
              onClick={() => navigateToWorld("world-z", "zoom")}
            >
              <span className="wm-destination-icon"><Brain size={21} aria-hidden="true" /></span>
              <span className="wm-destination-copy">
                <small>03 / AUTOCONHECIMENTO</small>
                <strong>Insight</strong>
                <span>Status, atributos e vitalidade</span>
              </span>
              <ArrowUpRight className="wm-destination-arrow" size={18} aria-hidden="true" />
            </button>
          </nav>

          <footer className="wm-json-footer">
            <span className="wm-footer-label">DADOS LOCAIS</span>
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
              className="wm-btn-secondary wm-reset-button"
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
        </section>
      </div>
    </main>
  );
};
