import React, { useMemo, useState } from "react";
import { useUserStore } from "../store/useUserStore";
import { getBrazilHolidays, type HolidayItem } from "../services/holidays";
import { getEffectiveNow, formatDateKey } from "../systems/time/clock";

interface CalendarPageProps {
  onBack: () => void;
}

type CalendarView = "month" | "week";
type TimePeriod = "morning" | "afternoon" | "evening";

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
    if (!title || blockEnd <= blockStart) return;
    addCalendarTimeBlock({
      id: makeId("block"),
      date: blockDate,
      period: blockPeriod,
      startTime: blockStart,
      endTime: blockEnd,
      title,
    });
    setBlockTitle("");
  };

  const weekDates = view === "week" ? getWeekDates() : [];
  const weekLabel = weekDates.length
    ? `${weekDates[0].toLocaleDateString("pt-BR")} – ${weekDates[6].toLocaleDateString("pt-BR")}`
    : "";

  return (
    <main className="wm-calendar-page">
      <header className="wm-calendar-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Mundo X</button>
        <div>
          <span className="wm-eyebrow">1x • Calendário</span>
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
                    <section key={period} className="wm-period">
                      <h4>
                        {period === "morning" ? "Manhã" : period === "afternoon" ? "Tarde" : "Noite"}
                      </h4>
                      {blocks.filter((block) => block.period === period).map((block) => (
                        <div className="wm-time-block" key={block.id}>
                          <span>{block.startTime}–{block.endTime}</span>
                          <strong>{block.title}</strong>
                          <button type="button" onClick={() => removeCalendarTimeBlock(block.id)}>×</button>
                        </div>
                      ))}
                    </section>
                  ))}
                </article>
              );
            })}
          </div>

          <div className="wm-calendar-editors">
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
              <button type="submit">Adicionar evento</button>
            </form>

            <form onSubmit={addBlock}>
              <h3>Adicionar bloco de horário</h3>
              <label>Data
                <input type="date" value={blockDate} onChange={(event) => setBlockDate(event.target.value)} />
              </label>
              <label>Atividade
                <input value={blockTitle} onChange={(event) => setBlockTitle(event.target.value)} />
              </label>
              <label>Período
                <select value={blockPeriod} onChange={(event) => setBlockPeriod(event.target.value as TimePeriod)}>
                  <option value="morning">Manhã</option>
                  <option value="afternoon">Tarde</option>
                  <option value="evening">Noite</option>
                </select>
              </label>
              <div className="wm-time-fields">
                <label>Início
                  <input type="time" value={blockStart} onChange={(event) => setBlockStart(event.target.value)} />
                </label>
                <label>Término
                  <input type="time" value={blockEnd} onChange={(event) => setBlockEnd(event.target.value)} />
                </label>
              </div>
              <button type="submit">Adicionar bloco</button>
            </form>
          </div>
        </section>
      )}
    </main>
  );
};
