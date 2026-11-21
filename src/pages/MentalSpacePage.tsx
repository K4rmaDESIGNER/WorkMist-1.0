import React, { useEffect, useMemo, useRef, useState } from "react";
import { useUserStore } from "../store/useUserStore";
import type { MentalBoard, MentalNodeItem, MentalStroke } from "../types/backup";
import { sanitizeRichText } from "../systems/mental/richText";

interface MentalSpacePageProps {
  onBack: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

function distanceToStroke(point: { x: number; y: number }, stroke: MentalStroke): number {
  if (stroke.points.length === 1) {
    const only = stroke.points[0];
    return Math.hypot(point.x - only.x, point.y - only.y);
  }

  let minimum = Number.POSITIVE_INFINITY;
  for (let index = 1; index < stroke.points.length; index += 1) {
    const start = stroke.points[index - 1];
    const end = stroke.points[index];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
    minimum = Math.min(
      minimum,
      Math.hypot(point.x - (start.x + projection * dx), point.y - (start.y + projection * dy))
    );
  }
  return minimum;
}

export const MentalSpacePage: React.FC<MentalSpacePageProps> = ({ onBack }) => {
  const boards = useUserStore((state) => state.data.worldX.mentalSpace.boards);
  const replaceMentalBoards = useUserStore((state) => state.replaceMentalBoards);
  const replaceActiveMentalBoard = useUserStore((state) => state.replaceActiveMentalBoard);

  const [activeBoardId, setActiveBoardId] = useState(boards[0]?.id ?? "");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [edgeSourceId, setEdgeSourceId] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [penMode, setPenMode] = useState(false);
  const [eraserMode, setEraserMode] = useState(false);
  const [penColor, setPenColor] = useState("#ef4444");
  const [penWidth, setPenWidth] = useState(4);
  const [previewStroke, setPreviewStroke] = useState<MentalStroke | null>(null);
  const [renamingBoardId, setRenamingBoardId] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const replacementNodeIdRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const drawingPointsRef = useRef<Array<{ x: number; y: number }>>([]);

  const activeBoard = useMemo(
    () => boards.find((board) => board.id === activeBoardId) ?? boards[0],
    [boards, activeBoardId]
  );

  const selectedNode =
    activeBoard?.nodes.find((node) => node.id === selectedNodeId) ?? null;

  useEffect(() => {
    if (selectedNode?.type === "note" || selectedNode?.type === "balloon") {
      editorRef.current?.focus();
    }
  }, [selectedNodeId, selectedNode?.type]);

  const saveBoard = (board: MentalBoard) => {
    replaceActiveMentalBoard(board);
  };

  const addBoard = () => {
    const board: MentalBoard = {
      id: makeId("board"),
      name: `Board ${boards.length + 1}`,
      nodes: [],
      edges: [],
    };
    replaceMentalBoards([...boards, board]);
    setActiveBoardId(board.id);
  };

  const removeBoard = (boardId: string) => {
    if (boards.length <= 1) return;
    const next = boards.filter((board) => board.id !== boardId);
    replaceMentalBoards(next);
    setActiveBoardId(next[0].id);
  };

  const addNode = (type: MentalNodeItem["type"]) => {
    if (!activeBoard) return;
    const node: MentalNodeItem = {
      id: makeId("node"),
      type,
      title: type === "note" ? "Nova anotação" : type === "balloon" ? "Novo balão" : "Nova imagem",
      content: "",
      x: 220 + (activeBoard.nodes.length % 5) * 36,
      y: 150 + (activeBoard.nodes.length % 5) * 36,
      width: type === "image" ? 220 : 180,
      height: type === "image" ? 150 : 110,
      color: type === "note" ? "#f4e8a8" : type === "balloon" ? "#dbeafe" : "#1f2937",
      imageMissing: type === "image",
    };
    saveBoard({ ...activeBoard, nodes: [...activeBoard.nodes, node] });
    setSelectedNodeId(node.id);
  };

  const updateNode = (nodeId: string, patch: Partial<MentalNodeItem>) => {
    if (!activeBoard) return;
    saveBoard({
      ...activeBoard,
      nodes: activeBoard.nodes.map((node) =>
        node.id === nodeId ? { ...node, ...patch } : node
      ),
    });
  };

  const removeNode = (nodeId: string) => {
    if (!activeBoard) return;
    saveBoard({
      ...activeBoard,
      nodes: activeBoard.nodes.filter((node) => node.id !== nodeId),
      edges: activeBoard.edges.filter(
        (edge) => edge.fromNodeId !== nodeId && edge.toNodeId !== nodeId
      ),
    });
    setSelectedNodeId(null);
  };

  const startMove = (event: React.PointerEvent, node: MentalNodeItem) => {
    if ((event.target as HTMLElement).closest(".wm-node-resize, [contenteditable='true']")) return;
    if (penMode || eraserMode) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialX = node.x;
    const initialY = node.y;

    const onMove = (pointerEvent: PointerEvent) => {
      updateNode(node.id, {
        x: Math.max(0, initialX + (pointerEvent.clientX - startX) / zoom),
        y: Math.max(0, initialY + (pointerEvent.clientY - startY) / zoom),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (event: React.PointerEvent, node: MentalNodeItem) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialWidth = node.width;
    const initialHeight = node.height;

    const onMove = (pointerEvent: PointerEvent) => {
      updateNode(node.id, {
        width: Math.max(120, initialWidth + (pointerEvent.clientX - startX) / zoom),
        height: Math.max(70, initialHeight + (pointerEvent.clientY - startY) / zoom),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleNodeClick = (nodeId: string) => {
    if (!isConnecting) {
      setSelectedNodeId(nodeId);
      return;
    }
    if (!activeBoard) return;
    const node = activeBoard.nodes.find((item) => item.id === nodeId);
    if (!node || node.type === "image") return;
    if (!edgeSourceId) {
      setEdgeSourceId(nodeId);
      setSelectedNodeId(nodeId);
      return;
    }
    if (edgeSourceId === nodeId) {
      setEdgeSourceId(null);
      return;
    }
    const alreadyLinked = activeBoard.edges.some(
      (edge) =>
        (edge.fromNodeId === edgeSourceId && edge.toNodeId === nodeId) ||
        (edge.fromNodeId === nodeId && edge.toNodeId === edgeSourceId)
    );
    if (!alreadyLinked) {
      saveBoard({
        ...activeBoard,
        edges: [
          ...activeBoard.edges,
          { id: makeId("edge"), fromNodeId: edgeSourceId, toNodeId: nodeId },
        ],
      });
    }
    setEdgeSourceId(null);
    setIsConnecting(false);
    setSelectedNodeId(nodeId);
  };

  const rememberTextSelection = () => {
    const selection = window.getSelection();
    const editor = editorRef.current;
    if (
      selection &&
      selection.rangeCount > 0 &&
      editor?.contains(selection.anchorNode) &&
      editor.contains(selection.focusNode)
    ) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const formatSelection = (command: "fontSize" | "foreColor", value: string) => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || !savedRangeRef.current) return;
    editor.focus();
    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(command, false, value);
    rememberTextSelection();
  };

  const getCanvasPoint = (event: React.PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left + canvas.scrollLeft) / zoom,
      y: (event.clientY - bounds.top + canvas.scrollTop) / zoom,
    };
  };

  const startDrawing = (event: React.PointerEvent<HTMLDivElement>) => {
    if (eraserMode && activeBoard) {
      event.preventDefault();
      event.stopPropagation();
      const point = getCanvasPoint(event);
      const nearest = (activeBoard.strokes ?? [])
        .map((stroke) => ({ stroke, distance: distanceToStroke(point, stroke) }))
        .filter(({ stroke, distance }) => distance <= Math.max(14, stroke.width / 2 + 8))
        .sort((a, b) => a.distance - b.distance)[0];
      if (nearest) {
        saveBoard({
          ...activeBoard,
          strokes: (activeBoard.strokes ?? []).filter((stroke) => stroke.id !== nearest.stroke.id),
        });
      }
      return;
    }
    if (!penMode || !activeBoard) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingPointsRef.current = [getCanvasPoint(event)];
    setPreviewStroke({
      id: makeId("stroke"),
      color: penColor,
      width: penWidth,
      points: drawingPointsRef.current,
    });
  };

  const continueDrawing = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!penMode || drawingPointsRef.current.length === 0) return;
    drawingPointsRef.current = [...drawingPointsRef.current, getCanvasPoint(event)];
    setPreviewStroke((stroke) =>
      stroke ? { ...stroke, points: drawingPointsRef.current } : null
    );
  };

  const finishDrawing = () => {
    if (!activeBoard || drawingPointsRef.current.length === 0) return;
    const stroke: MentalStroke = {
      id: makeId("stroke"),
      color: penColor,
      width: penWidth,
      points: drawingPointsRef.current,
    };
    saveBoard({ ...activeBoard, strokes: [...(activeBoard.strokes ?? []), stroke] });
    drawingPointsRef.current = [];
    setPreviewStroke(null);
  };

  const applyEditorText = (nodeId: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    updateNode(nodeId, { content: sanitizeRichText(editor.innerHTML) });
  };

  const replaceImage = (nodeId: string) => {
    replacementNodeIdRef.current = nodeId;
    imageInputRef.current?.click();
  };

  const handleImageFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const nodeId = replacementNodeIdRef.current;
    if (!file || !nodeId) return;

    const reader = new FileReader();
    reader.onload = () => {
      updateNode(nodeId, {
        imagePath: String(reader.result),
        imageMissing: false,
        title: file.name,
      });
      replacementNodeIdRef.current = null;
    };
    reader.readAsDataURL(file);
  };

  if (!activeBoard) {
    return null;
  }

  return (
    <main className="wm-mental-page">
      <header className="wm-mental-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Mundo</button>
        <div className="wm-board-tabs">
          {boards.map((board) =>
            renamingBoardId === board.id ? (
              <input
                key={board.id}
                autoFocus
                value={board.name}
                onChange={(event) =>
                  replaceMentalBoards(
                    boards.map((item) =>
                      item.id === board.id ? { ...item, name: event.target.value } : item
                    )
                  )
                }
                onBlur={() => setRenamingBoardId(null)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") setRenamingBoardId(null);
                }}
              />
            ) : (
              <button
                type="button"
                key={board.id}
                className={board.id === activeBoard.id ? "is-active" : ""}
                onClick={() => setActiveBoardId(board.id)}
                onDoubleClick={() => setRenamingBoardId(board.id)}
              >
                {board.name}
              </button>
            )
          )}
          <button type="button" onClick={addBoard}>+ Board</button>
          {boards.length > 1 && (
            <button type="button" onClick={() => removeBoard(activeBoard.id)}>Excluir board</button>
          )}
        </div>
        <div className="wm-mental-tools">
          <button type="button" onClick={() => addNode("note")}>Nota</button>
          <button type="button" onClick={() => addNode("balloon")}>Balão</button>
          <button type="button" onClick={() => addNode("image")}>Imagem</button>
          <button
            type="button"
            className={isConnecting ? "is-active" : ""}
            onClick={() => {
              setIsConnecting((value) => !value);
              setEdgeSourceId(null);
              setPenMode(false);
              setEraserMode(false);
            }}
          >
            Conectar
          </button>
          <button
            type="button"
            className={penMode ? "is-active" : ""}
            onClick={() => {
              setPenMode((value) => !value);
              setIsConnecting(false);
              setEdgeSourceId(null);
              setEraserMode(false);
            }}
          >
            Caneta
          </button>
          <button
            type="button"
            className={eraserMode ? "is-active" : ""}
            onClick={() => {
              setEraserMode((value) => !value);
              setPenMode(false);
              setIsConnecting(false);
              setEdgeSourceId(null);
            }}
            title="Apaga somente os traços da caneta"
          >
            Borracha
          </button>
          {penMode && (
            <>
              <label className="wm-pen-control">Traço
                <input type="color" value={penColor} onChange={(event) => setPenColor(event.target.value)} />
              </label>
              <label className="wm-pen-control">Grossura
                <input
                  type="range"
                  min="1"
                  max="18"
                  value={penWidth}
                  onChange={(event) => setPenWidth(Number(event.target.value))}
                />
              </label>
            </>
          )}
          <button type="button" onClick={() => setZoom((value) => Math.max(0.5, value - 0.1))}>−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((value) => Math.min(1.8, value + 0.1))}>+</button>
        </div>
      </header>

      <section className="wm-mental-workspace">
        <aside className="wm-node-properties">
          {selectedNode ? (
            <>
              <h3>Propriedades</h3>
              <label>Título
                <input
                  value={selectedNode.title}
                  onChange={(event) => updateNode(selectedNode.id, { title: event.target.value })}
                />
              </label>
              {selectedNode.type !== "image" && (
                <>
                  <span className="wm-property-label">Anotação</span>
                  {selectedNode.type === "note" && (
                    <div className="wm-text-format-tools">
                      <span>Tamanho do texto</span>
                      <div className="wm-format-row">
                        {[
                          { label: "Pequeno", value: "2" },
                          { label: "Normal", value: "3" },
                          { label: "Grande", value: "4" },
                          { label: "Maior", value: "5" },
                        ].map((size) => (
                          <button
                            type="button"
                            key={size.value}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => formatSelection("fontSize", size.value)}
                            aria-label={size.label}
                          >
                            {size.value === "2" ? "A−" : size.value === "3" ? "A" : size.value === "4" ? "A+" : "A++"}
                          </button>
                        ))}
                      </div>
                      <span>Cor do texto</span>
                      <div className="wm-format-row">
                        {["#111827", "#dc2626", "#2563eb", "#15803d", "#9333ea", "#ffffff"].map((color) => (
                          <button
                            type="button"
                            key={color}
                            className="wm-text-color-swatch"
                            style={{ background: color }}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => formatSelection("foreColor", color)}
                            aria-label={`Cor de texto ${color}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              <label>Cor
                <input
                  type="color"
                  value={selectedNode.color ?? "#dbeafe"}
                  onChange={(event) => updateNode(selectedNode.id, { color: event.target.value })}
                />
              </label>
              {selectedNode.type === "image" && (
                <button type="button" onClick={() => replaceImage(selectedNode.id)}>
                  Selecionar imagem
                </button>
              )}
              {isConnecting && (
                <p className="wm-connection-hint">
                  {edgeSourceId ? "Agora selecione a outra anotação." : "Selecione a primeira anotação."}
                </p>
              )}
              {activeBoard.edges.some(
                (edge) => edge.fromNodeId === selectedNode.id || edge.toNodeId === selectedNode.id
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    saveBoard({
                      ...activeBoard,
                      edges: activeBoard.edges.filter(
                        (edge) =>
                          edge.fromNodeId !== selectedNode.id &&
                          edge.toNodeId !== selectedNode.id
                      ),
                    });
                  }}
                >
                  Remover conexões
                </button>
              )}
              <button type="button" className="wm-danger" onClick={() => removeNode(selectedNode.id)}>Excluir item</button>
            </>
          ) : (
            <p>
              {isConnecting
                ? "Selecione a primeira anotação para iniciar a conexão."
                : "Selecione um item para editar suas propriedades."}
            </p>
          )}
        </aside>

        <div
          className={`wm-board-canvas${penMode ? " is-drawing" : ""}${eraserMode ? " is-erasing" : ""}`}
          ref={canvasRef}
          onPointerDown={startDrawing}
          onPointerMove={continueDrawing}
          onPointerUp={finishDrawing}
          onPointerCancel={finishDrawing}
          onClick={() => setSelectedNodeId(null)}
        >
          <div
            className="wm-board-content"
            style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
          >
            <svg className="wm-edge-layer" aria-hidden="true">
              {activeBoard.edges.map((edge) => {
                const from = activeBoard.nodes.find((node) => node.id === edge.fromNodeId);
                const to = activeBoard.nodes.find((node) => node.id === edge.toNodeId);
                if (!from || !to) return null;
                return (
                  <g key={edge.id}>
                    <line
                      x1={from.x + from.width / 2}
                      y1={from.y + from.height / 2}
                      x2={to.x + to.width / 2}
                      y2={to.y + to.height / 2}
                    />
                    <circle cx={to.x + to.width / 2} cy={to.y + to.height / 2} r="5" />
                  </g>
                );
              })}
            </svg>

            {activeBoard.nodes.map((node) => (
              <article
                key={node.id}
                className={[
                  "wm-mental-node",
                  `is-${node.type}`,
                  selectedNodeId === node.id ? "is-selected" : "",
                  edgeSourceId === node.id ? "is-edge-source" : "",
                ].join(" ")}
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.width,
                  height: node.height,
                  background: node.type === "image" ? "#1f2937" : node.color,
                }}
                onPointerDown={(event) => startMove(event, node)}
                onClick={(event) => {
                  event.stopPropagation();
                  if (penMode || eraserMode) return;
                  handleNodeClick(node.id);
                }}
              >
                {node.type === "image" ? (
                  node.imageMissing || !node.imagePath ? (
                    <button type="button" onClick={() => replaceImage(node.id)}>
                      <strong>Imagem ausente</strong>
                      <span>Selecionar novamente</span>
                    </button>
                  ) : (
                    <img src={node.imagePath} alt={node.title} />
                  )
                ) : (
                  <>
                    <strong>{node.title}</strong>
                    {selectedNodeId === node.id ? (
                      <div
                        ref={editorRef}
                        className="wm-rich-editor wm-inline-rich-editor"
                        contentEditable
                        suppressContentEditableWarning
                        dangerouslySetInnerHTML={{ __html: sanitizeRichText(node.content) }}
                        onMouseUp={rememberTextSelection}
                        onKeyUp={rememberTextSelection}
                        onInput={() => {
                          savedRangeRef.current = null;
                        }}
                        onBlur={() => applyEditorText(node.id)}
                      />
                    ) : (
                      <div
                        className="wm-node-content"
                        dangerouslySetInnerHTML={{ __html: sanitizeRichText(node.content) }}
                      />
                    )}
                  </>
                )}
                <span
                  className="wm-node-resize"
                  onPointerDown={(event) => startResize(event, node)}
                  aria-label="Redimensionar item"
                />
              </article>
            ))}
            <svg className="wm-drawing-layer" aria-hidden="true">
              {[...(activeBoard.strokes ?? []), ...(previewStroke ? [previewStroke] : [])].map((stroke) => (
                <g key={stroke.id}>
                  {stroke.points.length === 1 ? (
                    <circle
                      cx={stroke.points[0].x}
                      cy={stroke.points[0].y}
                      r={stroke.width / 2}
                      fill={stroke.color}
                    />
                  ) : (
                    <polyline
                      points={stroke.points.map((point) => `${point.x},${point.y}`).join(" ")}
                      fill="none"
                      stroke={stroke.color}
                      strokeWidth={stroke.width}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFile}
        hidden
      />
    </main>
  );
};
