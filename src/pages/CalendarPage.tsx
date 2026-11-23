import React, { useMemo, useState } from "react";
import { useUserStore } from "../store/useUserStore";
import type { WorkMistBackupData } from "../types/backup";
import { getBrazilHolidays, type HolidayItem } from "../services/holidays";
import { getEffectiveNow, formatDateKey } from "../systems/time/clock";

interface CalendarPageProps {
  onBack: () => void;
}

type CalendarView = "month" | "week";
type TimePeriod = "morning" | "afternoon" | "evening";

const PERIOD_RANGES: Record<TimePeriod, { start: number; end: number }> = {
  morning: { start: 6 * 60, end: 12 * 60 },
  afternoon: { start: 12 * 60, end: 18 * 60 },
  evening: { start: 18 * 60, end: 24 * 60 },
};

const BLOCK_COLORS = ["#2563eb", "#7c3aed", "#db2777", "#ea580c", "#16a34a", "#0891b2"];

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const safe = Math.max(0, Math.min(24 * 60 - 15, minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function snapMinutes(minutes: number): number {
  return Math.round(minutes / 15) * 15;
}

function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function fromDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ onBack }) => {
  const data = useUserStore((state) => state.data);
  const setManualDateOverride = useUserStore((state) => state.setManualDateOverride);
  const toggleHolidaysMode = useUserStore((state) => state.toggleHolidaysMode);
  const toggleHideCalendarAnnotations = useUserStore((state) => state.toggleHideCalendarAnnotations);
  const addCalendarEvent = useUserStore((state) => state.addCalendarEvent);
  const removeCalendarEvent = useUserStore((state) => state.removeCalendarEvent);
  const addCalendarTimeBlock = useUserStore((state) => state.addCalendarTimeBlock);
  const updateCalendarTimeBlock = useUserStore((state) => state.updateCalendarTimeBlock);
  const removeCalendarTimeBlock = useUserStore((state) => state.removeCalendarTimeBlock);

  const effectiveNow = useMemo(
    () => getEffectiveNow(data.manualDateOverride),
    [data.manualDateOverride]
  );
  const todayKey = formatDateKey(effectiveNow);
  const [view, setView] = useState<CalendarView>("month");
  const [monthCursor, setMonthCursor] = useState(
    () => new Date(effectiveNow.getFullYear(), effectiveNow.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [showTools, setShowTools] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventNotes, setEventNotes] = useState("");

  const [blockTitle, setBlockTitle] = useState("");
  const [blockDate, setBlockDate] = useState(todayKey);
  const [blockPeriod, setBlockPeriod] = useState<TimePeriod>("morning");
  const [blockStart, setBlockStart] = useState("08:00");
  const [blockEnd, setBlockEnd] = useState("09:00");
  const [activePanel, setActivePanel] = useState<"event" | "block" | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockColor, setBlockColor] = useState("#2563eb");

  const holidays = useMemo<HolidayItem[]>(() => {
    if (!data.holidaysMode) return [];
    const start = monthCursor.getFullYear() - 1;
    return [start, start + 1, start + 2].flatMap(getBrazilHolidays);
  }, [data.holidaysMode, monthCursor]);

  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(monthCursor);

  const openWeek = (dateKey: string) => {
    setSelectedDate(dateKey);
    setBlockDate(dateKey);
    setView("week");
  };

  const getWeekDates = (): Date[] => {
    const selected = fromDateKey(selectedDate);
    const mondayOffset = (selected.getDay() + 6) % 7;
    const monday = new Date(selected);
    monday.setDate(selected.getDate() - mondayOffset);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return date;
    });
  };

  const monthDays = useMemo(() => {
    const first = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1);
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - ((first.getDay() + 6) % 7));

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [monthCursor]);

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const title = eventTitle.trim();
    if (!title) return;
    addCalendarEvent({
      id: makeId("event"),
      date: selectedDate,
      title,
      notes: eventNotes.trim() || undefined,
    });
    setEventTitle("");
    setEventNotes("");
  };

  const addBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const title = blockTitle.trim();
    if (!title) return;
    const range = PERIOD_RANGES[blockPeriod];
    const start = snapMinutes(Math.max(range.start, timeToMinutes(blockStart)));
    const end = snapMinutes(Math.min(range.end, timeToMinutes(blockEnd)));
    if (end <= start) return;
    if (editingBlockId) {
      const existing = data.worldX.calendar.timeBlocks.find((item) => item.id === editingBlockId);
      if (existing) {
        updateCalendarTimeBlock({
          ...existing,
          date: blockDate,
          period: blockPeriod,
          startTime: minutesToTime(start),
          endTime: minutesToTime(end),
          title,
          color: blockColor,
        });
      }
    } else {
      addCalendarTimeBlock({
        id: makeId("block"),
        date: blockDate,
        period: blockPeriod,
        startTime: minutesToTime(start),
        endTime: minutesToTime(end),
        title,
        color: blockColor,
      });
    }
    setBlockTitle("");
    setEditingBlockId(null);
    setBlockColor("#2563eb");
    setActivePanel(null);
  };

  const moveBlockToSlot = (
    blockId: string,
    date: string,
    period: TimePeriod
  ) => {
    const block = data.worldX.calendar.timeBlocks.find((item) => item.id === blockId);
    if (!block) return;
    const range = PERIOD_RANGES[period];
    const currentStart = timeToMinutes(block.startTime);
    const currentEnd = timeToMinutes(block.endTime);
    const duration = Math.min(currentEnd - currentStart, range.end - range.start);
    const firstStart = currentStart >= range.start && currentStart < range.end
      ? currentStart
      : range.start;
    const start = snapMinutes(Math.min(range.end - duration, Math.max(range.start, firstStart)));
    updateCalendarTimeBlock({
      ...block,
      date,
      period,
      startTime: minutesToTime(start),
      endTime: minutesToTime(start + duration),
    });
  };

  const startResize = (
    event: React.PointerEvent,
    block: WorkMistBackupData["worldX"]["calendar"]["timeBlocks"][number]
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const initialEnd = timeToMinutes(block.endTime);
    const range = PERIOD_RANGES[block.period];

    const onMove = (pointerEvent: PointerEvent) => {
      const deltaMinutes = snapMinutes((pointerEvent.clientY - startY) * 0.5);
      const nextEnd = Math.max(
        timeToMinutes(block.startTime) + 15,
        Math.min(range.end, initialEnd + deltaMinutes)
      );
      updateCalendarTimeBlock({
        ...block,
        endTime: minutesToTime(nextEnd),
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const weekDates = view === "week" ? getWeekDates() : [];
  const weekLabel = weekDates.length
    ? `${weekDates[0].toLocaleDateString("pt-BR")} – ${weekDates[6].toLocaleDateString("pt-BR")}`
    : "";

  return (
    <main className="wm-calendar-page">
      <header className="wm-calendar-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Mundo Acima da Névoa</button>
        <div>
          <span className="wm-eyebrow">Calendário</span>
          <h2>{view === "month" ? monthLabel : weekLabel}</h2>
        </div>
        <div className="wm-calendar-actions">
          <button type="button" onClick={() => setShowTools((value) => !value)}>
            Configurar
          </button>
          <button
            type="button"
            className={data.holidaysMode ? "is-active" : ""}
            onClick={toggleHolidaysMode}
            aria-pressed={data.holidaysMode}
          >
            Feriados
          </button>
          <button
            type="button"
            className={data.hideCalendarAnnotations ? "is-active" : ""}
            onClick={toggleHideCalendarAnnotations}
            aria-pressed={Boolean(data.hideCalendarAnnotations)}
          >
            Ocultar marcações
          </button>
        </div>
      </header>

      {showTools && (
        <section className="wm-calendar-config">
          <label>
            Data manual
            <input
              type="date"
              value={data.manualDateOverride ?? todayKey}
              onChange={(event) => setManualDateOverride(event.target.value || null)}
            />
          </label>
          {data.manualDateOverride && (
            <button type="button" onClick={() => setManualDateOverride(null)}>
              Usar data do dispositivo
            </button>
          )}
        </section>
      )}

      {view === "month" ? (
        <section className="wm-month-view">
          <div className="wm-month-nav">
            <button type="button" onClick={() => setMonthCursor(addMonths(monthCursor, -1))}>←</button>
            <button
              type="button"
              onClick={() => setMonthCursor(new Date(effectiveNow.getFullYear(), effectiveNow.getMonth(), 1))}
            >
              Hoje
            </button>
            <button type="button" onClick={() => setMonthCursor(addMonths(monthCursor, 1))}>→</button>
          </div>
          <div className="wm-weekdays">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div className="wm-month-grid">
            {monthDays.map((date) => {
              const key = formatDateKey(date);
              const outside = date.getMonth() !== monthCursor.getMonth();
              const dayEvents = data.worldX.calendar.events.filter((event) => event.date === key);
              const dayBlocks = data.worldX.calendar.timeBlocks.filter((block) => block.date === key);
              const dayHolidays = holidays.filter((holiday) => holiday.date === key);

              return (
                <button
                  type="button"
                  key={key}
                  className={[
                    "wm-month-day",
                    outside ? "is-outside" : "",
                    key === todayKey ? "is-today" : "",
                  ].join(" ")}
                  onClick={() => openWeek(key)}
                >
                  <span className="wm-day-number">{date.getDate()}</span>
                  {dayHolidays.map((holiday) => (
                    <span key={holiday.title} className={`wm-holiday is-${holiday.kind}`}>
                      {holiday.title}
                    </span>
                  ))}
                  {!data.hideCalendarAnnotations && dayEvents.slice(0, 2).map((event) => (
                    <span key={event.id} className="wm-day-item">{event.title}</span>
                  ))}
                  {!data.hideCalendarAnnotations && dayBlocks.length > 0 && (
                    <span className="wm-day-count">{dayBlocks.length} bloco(s)</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="wm-week-view">
          <div className="wm-week-nav">
            <button type="button" onClick={() => setView("month")}>
              Voltar ao mês
            </button>
            <div>
              <button type="button" onClick={() => openWeek(formatDateKey(new Date(fromDateKey(selectedDate).setDate(fromDateKey(selectedDate).getDate() - 7))))}>← Semana</button>
              <button type="button" onClick={() => openWeek(formatDateKey(new Date(fromDateKey(selectedDate).setDate(fromDateKey(selectedDate).getDate() + 7))))}>Semana →</button>
            </div>
          </div>

          <div className="wm-calendar-action-bar">
            <button type="button" onClick={() => setActivePanel(activePanel === "event" ? null : "event")}>
              + Marcação
            </button>
            <button type="button" onClick={() => setActivePanel(activePanel === "block" ? null : "block")}>
              + Bloco de horário
            </button>
          </div>

          <div className="wm-week-grid">
            {weekDates.map((date) => {
              const key = formatDateKey(date);
              const blocks = data.worldX.calendar.timeBlocks
                .filter((block) => block.date === key)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              const events = data.worldX.calendar.events.filter((event) => event.date === key);
              const dayHolidays = holidays.filter((holiday) => holiday.date === key);

              return (
                <article key={key} className={key === todayKey ? "is-today" : ""}>
                  <header>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(key);
                        setBlockDate(key);
                      }}
                    >
                      {date.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" })}
                    </button>
                  </header>
                  {dayHolidays.map((holiday) => (
                    <span key={holiday.title} className={`wm-holiday is-${holiday.kind}`}>
                      {holiday.title}
                    </span>
                  ))}
                  {!data.hideCalendarAnnotations && events.map((event) => (
                    <div className="wm-event-card" key={event.id}>
                      <strong>{event.title}</strong>
                      {event.notes && <small>{event.notes}</small>}
                      <button type="button" onClick={() => removeCalendarEvent(event.id)}>Remover</button>
                    </div>
                  ))}
                  {!data.hideCalendarAnnotations && (["morning", "afternoon", "evening"] as TimePeriod[]).map((period) => (
                    <section
                      key={period}
                      className="wm-period"
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const blockId = event.dataTransfer.getData("text/block-id");
                        if (blockId) moveBlockToSlot(blockId, key, period);
                      }}
                    >
                      <h4>
                        {period === "morning" ? "Manhã" : period === "afternoon" ? "Tarde" : "Noite"}
                      </h4>
                      {blocks.filter((block) => block.period === period).map((block) => (
                        <div
                          className="wm-time-block"
                          key={block.id}
                          draggable
                          onDragStart={(event) => event.dataTransfer.setData("text/block-id", block.id)}
                          style={{
                            borderLeftColor: block.color ?? "#2563eb",
                            height: `${Math.max(54, (timeToMinutes(block.endTime) - timeToMinutes(block.startTime)) * 0.9)}px`,
                          }}
                        >
                          <span>{block.startTime}–{block.endTime}</span>
                          <strong
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setEditingBlockId(block.id);
                              setBlockTitle(block.title);
                              setBlockDate(block.date);
                              setBlockPeriod(block.period);
                              setBlockStart(block.startTime);
                              setBlockEnd(block.endTime);
                              setBlockColor(block.color ?? "#2563eb");
                              setActivePanel("block");
                            }}
                          >
                            {block.title}
                          </strong>
                          <button type="button" onClick={() => removeCalendarTimeBlock(block.id)}>×</button>
                          <span
                            className="wm-resize-handle"
                            onPointerDown={(event) => startResize(event, block)}
                            aria-label="Redimensionar bloco"
                          />
                        </div>
                      ))}
                    </section>
                  ))}
                </article>
              );
            })}
          </div>

          {activePanel && (
            <div className="wm-calendar-editors">
              {activePanel === "event" && (
                <form onSubmit={addEvent}>
                  <h3>Adicionar marcação</h3>
                  <label>Data
                    <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
                  </label>
                  <label>Nome
                    <input value={eventTitle} onChange={(event) => setEventTitle(event.target.value)} placeholder="Compromisso" />
                  </label>
                  <label>Observações
                    <textarea value={eventNotes} onChange={(event) => setEventNotes(event.target.value)} />
                  </label>
                  <button type="submit">Adicionar marcação</button>
                </form>
              )}

              {activePanel === "block" && (
                <form onSubmit={addBlock}>
                  <h3>{editingBlockId ? "Editar bloco" : "Adicionar bloco de horário"}</h3>
                  <label>Data
                    <input type="date" value={blockDate} onChange={(event) => setBlockDate(event.target.value)} />
                  </label>
                  <label>Atividade
                    <input value={blockTitle} onChange={(event) => setBlockTitle(event.target.value)} />
                  </label>
                  <label>Período
                    <select
                      value={blockPeriod}
                      onChange={(event) => {
                        const period = event.target.value as TimePeriod;
                        const range = PERIOD_RANGES[period];
                        setBlockPeriod(period);
                        setBlockStart(minutesToTime(range.start));
                        setBlockEnd(minutesToTime(range.start + 60));
                      }}
                    >
                      <option value="morning">Manhã • 06:00–12:00</option>
                      <option value="afternoon">Tarde • 12:00–18:00</option>
                      <option value="evening">Noite • 18:00–24:00</option>
                    </select>
                  </label>
                  <div className="wm-time-fields">
                    <label>Início
                      <input
                        type="time"
                        min={minutesToTime(PERIOD_RANGES[blockPeriod].start)}
                        max={minutesToTime(PERIOD_RANGES[blockPeriod].end - 15)}
                        step="900"
                        value={blockStart}
                        onChange={(event) => setBlockStart(event.target.value)}
                      />
                    </label>
                    <label>Término
                      <input
                        type="time"
                        min={minutesToTime(PERIOD_RANGES[blockPeriod].start + 15)}
                        max={minutesToTime(PERIOD_RANGES[blockPeriod].end)}
                        step="900"
                        value={blockEnd}
                        onChange={(event) => setBlockEnd(event.target.value)}
                      />
                    </label>
                  </div>
                  <fieldset className="wm-color-picker">
                    <legend>Cor do bloco</legend>
                    {BLOCK_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={blockColor === color ? "is-selected" : ""}
                        style={{ background: color }}
                        onClick={() => setBlockColor(color)}
                        aria-label={`Usar cor ${color}`}
                      />
                    ))}
                  </fieldset>
                  <div className="wm-editor-actions">
                    {editingBlockId && (
                      <button
                        type="button"
                        onClick={() => {
                          removeCalendarTimeBlock(editingBlockId);
                          setEditingBlockId(null);
                          setActivePanel(null);
                        }}
                      >
                        Excluir bloco
                      </button>
                    )}
                    <button type="submit">{editingBlockId ? "Salvar alterações" : "Adicionar bloco"}</button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
};
