import { useEffect, useRef, useState, type FC } from "react";
import { Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export const PwaInstallControl: FC = () => {
  const [canInstall, setCanInstall] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/i.test(navigator.userAgent);
  const isStandalone = typeof window !== "undefined" &&
    window.matchMedia("(display-mode: standalone)").matches;

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      installPromptRef.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const handleAppInstalled = () => {
      installPromptRef.current = null;
      setCanInstall(false);
      setIsHelpOpen(false);
      setErrorMessage("");
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    const installPrompt = installPromptRef.current;
    if (!installPrompt) {
      setIsHelpOpen(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      installPromptRef.current = null;
      setCanInstall(false);
      if (choice.outcome === "dismissed") {
        setErrorMessage("A instalação não foi concluída.");
        setIsHelpOpen(true);
      } else {
        setIsHelpOpen(false);
        setErrorMessage("");
      }
    } catch (error) {
      console.error("Não foi possível iniciar a instalação do WorkMist.", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível iniciar a instalação."
      );
      setIsHelpOpen(true);
    }
  };

  const handleButtonClick = () => {
    if (canInstall) {
      void installApp();
      return;
    }
    setIsHelpOpen((isOpen) => !isOpen);
  };

  return (
    <aside className="wm-pwa-control">
      {isHelpOpen && (
        <section
          className="wm-pwa-help"
          role="dialog"
          aria-labelledby="wm-pwa-title"
        >
          <button
            type="button"
            className="wm-pwa-close"
            aria-label="Fechar informações"
            onClick={() => setIsHelpOpen(false)}
          >
            <X size={17} aria-hidden="true" />
          </button>
          <span className="wm-pwa-help-icon" aria-hidden="true">
            <Smartphone size={20} />
          </span>
          <h2 id="wm-pwa-title">Instale o WorkMist como app</h2>
          <p>
            A instalação abre o WorkMist em uma janela própria e permite carregá-lo offline
            depois da primeira visita. No celular, páginas web instaladas não ficam sobre
            outros aplicativos.
          </p>
          {isIOS ? (
            <p>
              No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.
            </p>
          ) : (
            <p>
              Use “Instalar app” no menu do navegador ou no ícone de instalação da barra de endereço.
            </p>
          )}
          {errorMessage && <p className="wm-pwa-error" role="alert">{errorMessage}</p>}
          {canInstall && (
            <button type="button" className="wm-pwa-install" onClick={() => void installApp()}>
              <Download size={16} aria-hidden="true" />
              Instalar WorkMist
            </button>
          )}
        </section>
      )}
      <button
        type="button"
        className="wm-pwa-button"
        onClick={handleButtonClick}
        aria-expanded={isHelpOpen}
        aria-label={
          canInstall
            ? "Instalar WorkMist"
            : isStandalone ? "Informações sobre o WorkMist instalado" : "Instruções para instalar o WorkMist"
        }
      >
        {canInstall ? (
          <Download size={18} aria-hidden="true" />
        ) : (
          <Smartphone size={18} aria-hidden="true" />
        )}
        <span>
          {canInstall ? "Instalar app" : isStandalone ? "Sobre o app" : "Instalar como app"}
        </span>
      </button>
    </aside>
  );
};
