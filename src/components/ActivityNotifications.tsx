import React, { useEffect, useMemo, useState } from "react";
import { Bell, CalendarDays, Dumbbell, ListChecks, X } from "lucide-react";
import { useNavigationStore, type ActivityTarget } from "../store/useNavigationStore";
import { useUserStore } from "../store/useUserStore";
import { formatDateKey, getEffectiveNow } from "../systems/time/clock";

interface ActiveActivity {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  target: ActivityTarget;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export const ActivityNotifications: React.FC = () => {
  const data = useUserStore((state) => state.data);
  const openActivity = useNavigationStore((state) => state.openActivity);
  const [isOpen, setIsOpen] = useState(false);
  const [, setClock] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setClock((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const now = getEffectiveNow(data.manualDateOverride);
  const todayKey = formatDateKey(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const activities = useMemo<ActiveActivity[]>(() => {
    const items: ActiveActivity[] = [];
    data.worldY.missions.active.forEach((mission) => {
      if (mission.startAt && new Date(mission.startAt).getTime() > now.getTime()) return;
      items.push({
        id: `mission-${mission.id}`,
        title: mission.title,
        description: "Missão ativa",
        icon: <ListChecks size={17} />,
        target: { kind: "mission", id: mission.id },
      });
    });

    const activeExercise = data.worldY.sanctuary.activeExercise;
    if (activeExercise) {
      const exercise = data.worldY.sanctuary.levels
        .find((level) => level.id === activeExercise.levelId)
        ?.exercises.find((item) => item.id === activeExercise.exerciseId);
      if (exercise && !exercise.completed) {
        items.push({
          id: `exercise-${activeExercise.exerciseId}`,
          title: exercise.name,
          description: "Exercício em andamento",
          icon: <Dumbbell size={17} />,
          target: {
            kind: "exercise",
            levelId: activeExercise.levelId,
            exerciseId: activeExercise.exerciseId,
          },
        });
      }
    }

    data.worldX.calendar.events
      .filter((event) => event.date === todayKey)
      .forEach((event) => items.push({
        id: `event-${event.id}`,
        title: event.title,
        description: "Evento de hoje",
        icon: <CalendarDays size={17} />,
        target: { kind: "calendar-event", id: event.id, date: event.date },
      }));

    data.worldX.calendar.timeBlocks
      .filter((block) =>
        block.date === todayKey &&
        toMinutes(block.startTime) <= currentMinutes &&
        currentMinutes < toMinutes(block.endTime)
      )
      .forEach((block) => items.push({
        id: `block-${block.id}`,
        title: block.title,
        description: `${block.startTime}–${block.endTime}`,
        icon: <CalendarDays size={17} />,
        target: { kind: "calendar-block", id: block.id, date: block.date },
      }));

    return items;
  }, [currentMinutes, data, now, todayKey]);

  const goToActivity = (target: ActivityTarget) => {
    setIsOpen(false);
    openActivity(target);
  };

  return (
    <div className="wm-activity-notifications">
      <button
        type="button"
        className="wm-activity-bell"
        aria-label={`Atividades ativas: ${activities.length}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((value) => !value)}
      >
        <Bell size={19} />
        {activities.length > 0 && <span>{activities.length > 99 ? "99+" : activities.length}</span>}
      </button>
      {isOpen && (
        <section className="wm-activity-panel" aria-label="Monitor de atividades">
          <header>
            <div><strong>Atividades ativas</strong><small>{activities.length} para acompanhar</small></div>
            <button type="button" aria-label="Fechar notificações" onClick={() => setIsOpen(false)}>
              <X size={17} />
            </button>
          </header>
          {activities.length === 0 ? (
            <p className="wm-activity-empty">Nenhuma atividade ativa agora.</p>
          ) : (
            <div className="wm-activity-list">
              {activities.map((activity) => (
                <button
                  type="button"
                  className="wm-activity-item"
                  key={activity.id}
                  onClick={() => goToActivity(activity.target)}
                >
                  <span className="wm-activity-icon">{activity.icon}</span>
                  <span><strong>{activity.title}</strong><small>{activity.description}</small></span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
