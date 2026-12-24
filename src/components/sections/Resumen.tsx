import { CalendarCheck, Plane, Clock, ChevronRight, CheckCircle2, Timer, Pencil, Check, X, Compass, MapPin, Building2, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import FinancialWidget from '../FinancialWidget';
import { useAdmin } from '../../lib/AdminContext';
import JapanMap, { CITIES, type CityConfig } from '../itinerario/JapanMap';
import CityDetailPanel from '../itinerario/CityDetailPanel';
import { WeatherWidgetCompact, type WeatherData } from '../itinerario/WeatherWidget';
import { useTodos, PEOPLE, calcPersonPct, calcOverallProgress, isFullyDone, type Person } from '../../lib/TodoContext';
import { useTrips } from '../../lib/TripContext';

interface TripInfo {
  start_date: string;
  end_date: string;
  title: string;
}

const PERSON_META: Record<Person, { initial: string; bar: string; solid: string }> = {
  Papa:    { initial: 'P', bar: 'linear-gradient(90deg, #0ea5e9, #38bdf8)', solid: '#0284c7' },
  Mama:    { initial: 'M', bar: 'linear-gradient(90deg, #f43f5e, #fb7185)', solid: '#e11d48' },
  Loli:    { initial: 'L', bar: 'linear-gradient(90deg, #f59e0b, #fbbf24)', solid: '#d97706' },
  Alberto: { initial: 'A', bar: 'linear-gradient(90deg, #10b981, #34d399)', solid: '#059669' },
};

interface ResumenProps {
  onSectionChange?: (section: string, city?: string, dayDate?: string) => void;
}

function useCountdown(targetDate: string | null) {
  const calc = useCallback(() => {
    if (!targetDate) return null;
    const now = new Date();
    const target = new Date(targetDate + 'T00:00:00');
    const diff = target.getTime() - now.getTime();
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [targetDate]);

  const [days, setDays] = useState<number | null>(calc);

  useEffect(() => {
    setDays(calc());
    const id = setInterval(() => setDays(calc()), 60_000);
    return () => clearInterval(id);
  }, [calc]);

  return days;
}

function fmtDateShort(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

const GLASS_CARD: React.CSSProperties = {
  background: 'rgba(255,255,255,0.75)',
  backdropFilter: 'blur(25px)',
  WebkitBackdropFilter: 'blur(25px)',
  border: '1px solid rgba(255,255,255,0.52)',
  boxShadow: '0 4px 20px rgba(0,0,0,0.10)',
};

const CITY_THEMES: Record<string, {
  gradientIdle: string;
  gradientHover: string;
  borderColor: string;
  shadowColor: string;
  shadowHover: string;
  orbColor: string;
  accentSolid: string;
}> = {
  Osaka: {
    gradientIdle:  'linear-gradient(145deg, rgba(251,207,232,0.55) 0%, rgba(255,255,255,0.72) 100%)',
    gradientHover: 'linear-gradient(145deg, rgba(249,168,212,0.70) 0%, rgba(255,255,255,0.88) 100%)',
    borderColor:   'rgba(236,72,153,0.30)',
    shadowColor:   'rgba(236,72,153,0.14)',
    shadowHover:   'rgba(236,72,153,0.28)',
    orbColor:      'rgba(249,168,212,0.50)',
    accentSolid:   '#be185d',
  },
  Kioto: {
    gradientIdle:  'linear-gradient(145deg, rgba(254,202,202,0.50) 0%, rgba(255,255,255,0.72) 100%)',
    gradientHover: 'linear-gradient(145deg, rgba(252,165,165,0.68) 0%, rgba(255,255,255,0.88) 100%)',
    borderColor:   'rgba(220,38,38,0.28)',
    shadowColor:   'rgba(220,38,38,0.12)',
    shadowHover:   'rgba(220,38,38,0.26)',
    orbColor:      'rgba(252,165,165,0.48)',
    accentSolid:   '#b91c1c',
  },
  Tokio: {
    gradientIdle:  'linear-gradient(145deg, rgba(186,230,253,0.55) 0%, rgba(255,255,255,0.72) 100%)',
    gradientHover: 'linear-gradient(145deg, rgba(125,211,252,0.68) 0%, rgba(255,255,255,0.88) 100%)',
    borderColor:   'rgba(14,116,144,0.30)',
    shadowColor:   'rgba(14,116,144,0.12)',
    shadowHover:   'rgba(14,116,144,0.26)',
    orbColor:      'rgba(125,211,252,0.48)',
    accentSolid:   '#0369a1',
  },
};

const CITY_IMAGES: Record<string, string> = {
  Osaka: 'https://images.pexels.com/photos/11115038/pexels-photo-11115038.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  Kioto: 'https://images.pexels.com/photos/569893/pexels-photo-569893.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  Tokio: 'https://images.pexels.com/photos/31048512/pexels-photo-31048512.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

const CITY_DESCRIPTIONS: Record<string, string> = {
  Osaka: 'La capital gastronómica de Japón. Street food, cultura vibrante y la energía de Dotonbori te esperan.',
  Kioto: 'Templos milenarios, jardines zen y geishas en Gion. El corazón tradicional de Japón.',
  Tokio: 'La metrópolis del futuro. Tecnología, moda, gastronomía de clase mundial y barrios únicos.',
};

export default function Resumen({ onSectionChange }: ResumenProps) {
  const { todos } = useTodos();
  const { isAdmin } = useAdmin();
  const { activeTrip } = useTrips();
  const [tripInfo, setTripInfo] = useState<TripInfo | null>(null);
  const [selectedCity, setSelectedCity] = useState<CityConfig | null>(null);
  const [weatherData, setWeatherData] = useState<Record<string, WeatherData>>({});
  const [cityDateRanges, setCityDateRanges] = useState<Record<string, string>>({});
  const [cityStats, setCityStats] = useState<Record<string, { dayCount: number; activityCount: number; hotelName: string | null }>>({});

  // Derived todo stats from shared context (always in sync)
  const overallProgress = calcOverallProgress(todos);
  const pending = todos.filter((t) => !isFullyDone(t)).length;

  // Next step logic
  interface NextStep {
    title: string;
    time: string | null;
    date: string;
    city: string;
    label: string;
  }
  const [nextStep, setNextStep] = useState<NextStep | null>(null);

  // Derived trip dates from itinerary_days (single source of truth)
  const [tripFirstDay, setTripFirstDay] = useState<string | null>(null);
  const [tripLastDay, setTripLastDay] = useState<string | null>(null);

  // Title editing state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [bannerHovered, setBannerHovered] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase
      .from('trip_info')
      .select('start_date, end_date, title')
      .maybeSingle()
      .then(({ data }) => {
        if (data) setTripInfo(data);
      });

    supabase
      .from('itinerary_days')
      .select('date')
      .order('date', { ascending: true })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setTripFirstDay(data[0].date);
          setTripLastDay(data[data.length - 1].date);
        }
      });

    const fmt = (d: string) => fmtDateShort(d);
    Promise.all(
      CITIES.map((city) =>
        supabase
          .from('itinerary_days')
          .select('date')
          .eq('city', city.id)
          .order('date', { ascending: true })
          .then(({ data }) => {
            if (!data || data.length === 0) return [city.id, city.dates] as const;
            const first = fmt(data[0].date);
            const last = fmt(data[data.length - 1].date);
            return [city.id, first === last ? first : `${first} – ${last}`] as const;
          }),
      ),
    ).then((entries) => setCityDateRanges(Object.fromEntries(entries)));

    Promise.all(
      CITIES.map(async (city) => {
        const [daysRes, hotelsRes] = await Promise.all([
          supabase.from('itinerary_days').select('id').eq('city', city.id),
          supabase.from('hotels').select('name').eq('city', city.id).limit(1).maybeSingle(),
        ]);
        const dayIds = daysRes.data?.map((d: any) => d.id) ?? [];
        let actCount = 0;
        if (dayIds.length > 0) {
          const { count } = await supabase.from('day_activities').select('id', { count: 'exact', head: true }).in('day_id', dayIds);
          actCount = count ?? 0;
        }
        return [city.id, { dayCount: dayIds.length, activityCount: actCount, hotelName: hotelsRes.data?.name ?? null }] as const;
      }),
    ).then((entries) => setCityStats(Object.fromEntries(entries)));
  }, []);

  // Realtime: re-fetch itinerary_days dates on any change
  useEffect(() => {
    const channel = supabase
      .channel('resumen-itinerary-dates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'itinerary_days' },
        () => {
          supabase
            .from('itinerary_days')
            .select('date')
            .order('date', { ascending: true })
            .then(({ data }) => {
              if (data && data.length > 0) {
                setTripFirstDay(data[0].date);
                setTripLastDay(data[data.length - 1].date);
              }
            });
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Compute next step from itinerary activities
  useEffect(() => {
    async function computeNextStep() {
      const { data: days } = await supabase
        .from('itinerary_days')
        .select('id, date, city')
        .order('date', { ascending: true });
      if (!days || days.length === 0) return;

      const { data: activities } = await supabase
        .from('day_activities')
        .select('title, time, sort_order, day_id')
        .order('time', { ascending: true })
        .order('sort_order', { ascending: true });
      if (!activities || activities.length === 0) return;

      const now = new Date();
      const todayStr = now.toISOString().slice(0, 10);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      const dayMap = new Map(days.map((d) => [d.id, d]));

      // Find next upcoming activity
      for (const day of days) {
        const dayActivities = activities.filter((a) => a.day_id === day.id);
        if (dayActivities.length === 0) continue;

        if (day.date === todayStr) {
          // Find first activity later than now
          const upcoming = dayActivities.find((a) => {
            if (!a.time) return true;
            const [h, m] = a.time.split(':').map(Number);
            return h * 60 + m > nowMinutes;
          });
          if (upcoming) {
            let label = 'Hoy';
            if (upcoming.time) {
              const [h, m] = upcoming.time.split(':').map(Number);
              const diff = h * 60 + m - nowMinutes;
              label = diff <= 60
                ? `Hoy a las ${upcoming.time} · En ${diff} min`
                : `Hoy a las ${upcoming.time}`;
            }
            setNextStep({ title: upcoming.title, time: upcoming.time, date: day.date, city: day.city, label });
            return;
          }
        } else if (day.date > todayStr) {
          const first = dayActivities[0];
          const dateObj = new Date(day.date + 'T00:00:00');
          const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
          const isTomorrow = dateObj.toDateString() === tomorrow.toDateString();
          const dateLabel = isTomorrow
            ? 'Mañana'
            : dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
          const label = first.time ? `${dateLabel} a las ${first.time}` : dateLabel;
          setNextStep({ title: first.title, time: first.time, date: day.date, city: day.city, label });
          return;
        }
      }

      // All activities in the past OR we are before the trip — show first activity ever
      const firstDay = days[0];
      const firstAct = activities.find((a) => a.day_id === firstDay.id);
      if (firstAct) {
        const dateObj = new Date(firstDay.date + 'T00:00:00');
        const label = `${dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`;
        setNextStep({ title: firstAct.title, time: firstAct.time, date: firstDay.date, city: firstDay.city, label });
      }
    }

    computeNextStep();
    const interval = setInterval(computeNextStep, 60_000);
    return () => clearInterval(interval);
  }, []);

  const daysLeft = useCountdown(tripFirstDay ?? tripInfo?.start_date ?? null);

  const effectiveStart = tripFirstDay ?? tripInfo?.start_date ?? null;
  const effectiveEnd = tripLastDay ?? tripInfo?.end_date ?? null;
  const tripDuration =
    effectiveStart && effectiveEnd
      ? Math.ceil(
          (new Date(effectiveEnd).getTime() - new Date(effectiveStart).getTime()) /
            (1000 * 60 * 60 * 24),
        ) + 1
      : null;

  const tripRangeLabel =
    effectiveStart && effectiveEnd
      ? `${fmtDateShort(effectiveStart)} – ${fmtDateShort(effectiveEnd)}`
      : null;

  const handleWeatherData = useCallback(
    (cityId: string) => (data: WeatherData) =>
      setWeatherData((prev) => ({ ...prev, [cityId]: data })),
    [],
  );

  function startEditTitle() {
    setTitleDraft(tripInfo?.title ?? 'Bienvenidos a Japón');
    setIsEditingTitle(true);
    setTimeout(() => titleInputRef.current?.select(), 50);
  }

  async function commitTitle() {
    const trimmed = titleDraft.trim();
    if (!trimmed) { cancelEditTitle(); return; }
    setTripInfo((prev) => prev ? { ...prev, title: trimmed } : prev);
    setIsEditingTitle(false);
    await supabase.from('trip_info').update({ title: trimmed }).not('id', 'is', null);
  }

  function cancelEditTitle() {
    setIsEditingTitle(false);
    setTitleDraft('');
  }

  function handleTitleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') commitTitle();
    if (e.key === 'Escape') cancelEditTitle();
  }

  const displayTitle = tripInfo?.title ?? 'Bienvenidos a Japón';

  // suppress unused warning — weatherData used via onData callback
  void weatherData;

  return (
    <div className="space-y-6 pb-8 w-full max-w-full overflow-x-hidden">
      {/* ── HERO BANNER ── */}
      <div
        className="relative rounded-3xl overflow-hidden"
        style={{
          background: 'rgba(255,255,255,0.75)',
          backdropFilter: 'blur(25px)',
          WebkitBackdropFilter: 'blur(25px)',
          border: '1px solid rgba(255,255,255,0.58)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.12), 0 1px 0 rgba(255,255,255,0.85) inset',
        }}
        onMouseEnter={() => setBannerHovered(true)}
        onMouseLeave={() => setBannerHovered(false)}
      >
        <div className="absolute inset-0 seigaiha-pattern opacity-40 pointer-events-none" aria-hidden />
        <div
          className="absolute -top-20 -left-20 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(14,116,144,0.07) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div
          className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(190,24,93,0.07) 0%, transparent 70%)' }}
          aria-hidden
        />

        <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-10">
          <div className="flex items-center gap-2 mb-4">
            <Plane size={13} style={{ color: '#0e7490' }} />
            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#0e7490' }}>
              Viaje a Japón · Dic 2026
            </span>
          </div>

          {/* Editable title */}
          <div className="relative flex items-center justify-center gap-2 mb-1">
            <AnimatePresence mode="wait">
              {isEditingTitle ? (
                <motion.div
                  key="editing"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={titleInputRef}
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onKeyDown={handleTitleKeyDown}
                    autoFocus
                    className="text-2xl font-extrabold text-center rounded-xl px-3 py-1 outline-none"
                    style={{
                      background: 'rgba(255,255,255,0.85)',
                      border: '1.5px solid rgba(14,116,144,0.40)',
                      color: '#0f172a',
                      minWidth: '200px',
                      maxWidth: '340px',
                      boxShadow: '0 2px 12px rgba(14,116,144,0.12)',
                    }}
                  />
                  <button
                    onClick={commitTitle}
                    className="flex items-center justify-center w-8 h-8 rounded-lg"
                    style={{ background: 'rgba(5,150,105,0.12)', color: '#059669' }}
                    title="Guardar"
                  >
                    <Check size={14} strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={cancelEditTitle}
                    className="flex items-center justify-center w-8 h-8 rounded-lg"
                    style={{ background: 'rgba(100,116,139,0.10)', color: '#64748b' }}
                    title="Cancelar"
                  >
                    <X size={14} strokeWidth={2.5} />
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="display"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="flex items-center gap-2"
                >
                  <h1
                    className="text-3xl font-extrabold"
                    style={{
                      background: 'linear-gradient(90deg, #0e7490 0%, #be185d 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                    }}
                  >
                    {displayTitle}
                  </h1>
                  {isAdmin && (
                  <motion.button
                    onClick={startEditTitle}
                    title="Editar título"
                    animate={{ opacity: bannerHovered ? 1 : 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center justify-center w-7 h-7 rounded-lg flex-shrink-0"
                    style={{
                      background: 'rgba(255,255,255,0.80)',
                      border: '1px solid rgba(14,116,144,0.22)',
                      color: '#64748b',
                      pointerEvents: bannerHovered ? 'auto' : 'none',
                    }}
                  >
                    <Pencil size={12} strokeWidth={2} />
                  </motion.button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dynamic date row */}
          {(tripDuration || tripRangeLabel) && (
            <div className="flex items-center gap-4 mt-2">
              {tripDuration && (
                <>
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} style={{ color: '#334155' }} />
                    <span className="text-xs font-medium" style={{ color: '#334155' }}>
                      {tripDuration} días de viaje
                    </span>
                  </div>
                  <span style={{ color: '#64748b' }}>·</span>
                  <span className="text-xs font-medium" style={{ color: '#334155' }}>3 ciudades</span>
                </>
              )}
              {tripRangeLabel && (
                <>
                  <span style={{ color: '#64748b' }}>·</span>
                  <span className="text-xs font-medium" style={{ color: '#334155' }}>{tripRangeLabel}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── 3-COL STATUS GRID ── */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-full">
        {/* Next Step / Reservations fallback */}
        <button
          onClick={() => {
            if (nextStep) {
              onSectionChange?.('itinerario', nextStep.city, nextStep.date);
            } else {
              onSectionChange?.('calendario');
            }
          }}
          className="group rounded-2xl p-3 flex flex-col justify-between text-left transition-all duration-200"
          style={{ ...GLASS_CARD, minHeight: 100 }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = nextStep ? 'rgba(14,116,144,0.40)' : 'rgba(190,24,93,0.40)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.90)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.52)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.75)';
          }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1">
              {nextStep ? (
                <Compass size={11} style={{ color: '#0e7490' }} strokeWidth={1.75} />
              ) : (
                <CalendarCheck size={11} style={{ color: '#be185d' }} strokeWidth={1.75} />
              )}
              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>
                Próximo paso
              </span>
            </div>
            <ChevronRight size={10} style={{ color: '#a0aec0' }} className="group-hover:text-cyan-600 transition-colors" />
          </div>
          {nextStep ? (
            <>
              <p className="text-xs font-bold leading-tight line-clamp-2" style={{ color: '#0f172a' }}>
                {nextStep.title}
              </p>
              <p className="text-[9px] font-medium mt-1" style={{ color: '#94a3b8' }}>
                {nextStep.label}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold leading-tight" style={{ color: '#0f172a' }}>
                Sin actividades
              </p>
              <p className="text-[9px] font-medium mt-1" style={{ color: '#94a3b8' }}>
                Añade días al itinerario
              </p>
            </>
          )}
        </button>

        {/* Countdown */}
        <div
          className="rounded-2xl p-3 flex flex-col justify-between"
          style={{ ...GLASS_CARD, minHeight: 100 }}
        >
          <div className="flex items-center gap-1 mb-1.5">
            <Timer size={11} style={{ color: '#0e7490' }} strokeWidth={1.75} />
            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>
              Días para el viaje
            </span>
          </div>
          {daysLeft !== null ? (
            <>
              <p
                className="font-black leading-none"
                style={{
                  fontSize: 'clamp(1.5rem, 6vw, 2.25rem)',
                  background: 'linear-gradient(135deg, #0e7490 0%, #be185d 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  letterSpacing: '-0.04em',
                }}
              >
                {daysLeft === 0 ? '¡Ya!' : daysLeft}
              </p>
              <p className="text-[9px] font-medium mt-1" style={{ color: '#94a3b8' }}>
                {daysLeft === 0 ? '¡Hoy comienza!' : daysLeft === 1 ? 'mañana despega' : 'días restantes'}
              </p>
            </>
          ) : (
            <div
              className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin mt-2"
              style={{ borderColor: 'rgba(14,116,144,0.20)', borderTopColor: '#0e7490' }}
            />
          )}
        </div>

        {/* Tasks */}
        <button
          onClick={() => onSectionChange?.('todos')}
          className="group rounded-2xl p-3 flex flex-col text-left transition-all duration-200"
          style={{ ...GLASS_CARD, minHeight: 100 }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(14,116,144,0.40)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.90)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.52)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.75)';
          }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1">
              <CheckCircle2 size={11} style={{ color: '#0e7490' }} strokeWidth={1.75} />
              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>
                Tareas pendientes
              </span>
            </div>
            <ChevronRight size={10} style={{ color: '#a0aec0' }} className="group-hover:text-cyan-600 transition-colors" />
          </div>

          <div className="flex items-end gap-1.5 mb-1">
            <p
              className="font-black leading-none"
              style={{
                fontSize: 'clamp(1.3rem, 5vw, 1.8rem)',
                color: overallProgress === 100 ? '#059669' : '#0e7490',
                letterSpacing: '-0.04em',
              }}
            >
              {pending}
            </p>
            <span className="text-[9px] font-semibold pb-0.5" style={{ color: '#94a3b8' }}>
              sin terminar
            </span>
          </div>
          <div className="relative w-full h-1 rounded-full overflow-hidden mb-1" style={{ background: 'rgba(0,0,0,0.07)' }}>
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
              style={{
                width: `${overallProgress}%`,
                background: overallProgress === 100
                  ? 'linear-gradient(90deg,#059669,#0e7490)'
                  : 'linear-gradient(90deg,#0e7490 0%,#be185d 100%)',
              }}
            />
          </div>
          <p className="text-[8px] font-medium" style={{ color: '#94a3b8' }}>
            {overallProgress}% completado
          </p>
        </button>
      </div>

      {/* ── INTERACTIVE MAP ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#a0aec0' }}>
            Ruta · Japón Diciembre 2026
          </span>
          <div className="flex-1 h-px" style={{ background: 'rgba(0,0,0,0.07)' }} />
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg"
            style={{
              background: 'rgba(255,255,255,0.72)',
              border: '1px solid rgba(255,255,255,0.52)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse shrink-0" />
            <span className="text-[10px] font-medium" style={{ color: '#334155' }}>
              3 ciudades · pulsa para ver detalle
            </span>
          </div>
        </div>

        <div
          className="relative rounded-2xl overflow-hidden"
          style={{
            ...GLASS_CARD,
            boxShadow: '0 8px 40px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.9)',
          }}
        >
          <div className="px-4 pt-4 pb-0 sm:px-6 sm:pt-5">
            <JapanMap onCityClick={setSelectedCity} selectedCityId={selectedCity?.id} />
          </div>
        </div>
      </div>

      {/* ── CITY CARDS (redesigned) ── */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#a0aec0' }}>
            Destinos del viaje
          </span>
          <div className="flex-1 h-px" style={{ background: 'rgba(0,0,0,0.07)' }} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CITIES.map((city, i) => {
            const theme = CITY_THEMES[city.id] ?? CITY_THEMES['Osaka'];
            const stats = cityStats[city.id];
            const cityImage = CITY_IMAGES[city.id];

            return (
              <motion.div
                key={city.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 + i * 0.12, type: 'spring', stiffness: 240, damping: 22 }}
                className="group flex flex-col rounded-2xl overflow-hidden cursor-pointer"
                style={{
                  background: 'rgba(255,255,255,0.88)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: `1px solid rgba(255,255,255,0.6)`,
                  boxShadow: '0 4px 24px rgba(0,0,0,0.08), 0 1px 0 rgba(255,255,255,0.85) inset',
                  transition: 'box-shadow 0.3s ease, transform 0.3s ease',
                }}
                onClick={() => onSectionChange?.('itinerario', city.id)}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow = `0 16px 48px ${theme.shadowHover}, 0 2px 0 rgba(255,255,255,0.90) inset`;
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(-6px)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 24px rgba(0,0,0,0.08), 0 1px 0 rgba(255,255,255,0.85) inset';
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                }}
              >
                {/* Image header */}
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={cityImage}
                    alt={city.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />

                  {/* Date badge */}
                  <div className="absolute top-3 left-3">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
                      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
                    >
                      <CalendarCheck size={12} />
                      {cityDateRanges[city.id] ?? city.dates}
                    </span>
                  </div>

                  {/* City accent bar */}
                  <div
                    className="absolute bottom-0 left-0 right-0 h-1"
                    style={{ background: `linear-gradient(90deg, ${theme.accentSolid}, ${theme.orbColor})` }}
                  />

                  {/* City name on image */}
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                    <div>
                      <span className="text-3xl leading-none select-none mr-2 drop-shadow-lg">{city.icon}</span>
                      <h3 className="inline text-xl font-extrabold text-white drop-shadow-lg tracking-tight">
                        {city.name}
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Card body */}
                <div className="flex flex-col flex-1 p-5">
                  {/* Description */}
                  <p className="text-xs font-medium mb-4" style={{ color: '#64748b', lineHeight: '1.5' }}>
                    {CITY_DESCRIPTIONS[city.id]}
                  </p>

                  {/* Stat counters */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    <div
                      className="flex flex-col items-center py-2.5 rounded-xl"
                      style={{ background: `${theme.accentSolid}08` }}
                    >
                      <span className="text-lg font-black" style={{ color: theme.accentSolid }}>
                        {stats?.dayCount ?? '-'}
                      </span>
                      <span className="text-[10px] font-semibold" style={{ color: '#94a3b8' }}>
                        {(stats?.dayCount ?? 0) === 1 ? 'dia' : 'dias'}
                      </span>
                    </div>
                    <div
                      className="flex flex-col items-center py-2.5 rounded-xl"
                      style={{ background: `${theme.accentSolid}08` }}
                    >
                      <span className="text-lg font-black" style={{ color: theme.accentSolid }}>
                        {stats?.activityCount ?? '-'}
                      </span>
                      <span className="text-[10px] font-semibold" style={{ color: '#94a3b8' }}>
                        actividades
                      </span>
                    </div>
                    <div
                      className="flex flex-col items-center py-2.5 rounded-xl"
                      style={{ background: `${theme.accentSolid}08` }}
                    >
                      <Building2 size={16} style={{ color: theme.accentSolid }} className="mb-0.5" />
                      <span className="text-[10px] font-semibold text-center leading-tight truncate w-full px-1" style={{ color: '#94a3b8' }}>
                        {stats?.hotelName ? stats.hotelName.split(' ').slice(0, 2).join(' ') : 'Sin hotel'}
                      </span>
                    </div>
                  </div>

                  {/* Weather */}
                  <div className="mb-4">
                    <WeatherWidgetCompact
                      lat={city.lat}
                      lon={city.lon}
                      cityId={city.id}
                      textColor={city.textColor}
                      onData={handleWeatherData(city.id)}
                    />
                  </div>

                  {/* Action button */}
                  <button
                    className="w-full mt-auto flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all duration-200"
                    style={{
                      background: `${theme.accentSolid}0C`,
                      color: theme.accentSolid,
                      border: `1.5px solid ${theme.accentSolid}25`,
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background = theme.accentSolid;
                      (e.currentTarget as HTMLElement).style.color = '#ffffff';
                      (e.currentTarget as HTMLElement).style.borderColor = theme.accentSolid;
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background = `${theme.accentSolid}0C`;
                      (e.currentTarget as HTMLElement).style.color = theme.accentSolid;
                      (e.currentTarget as HTMLElement).style.borderColor = `${theme.accentSolid}25`;
                    }}
                  >
                    <Sparkles size={14} />
                    Explorar {city.name}
                    <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <CityDetailPanel city={selectedCity} onClose={() => setSelectedCity(null)} />

      {/* ── FINANCIAL MODULE ── */}
      {activeTrip?.currencyConverterEnabled && activeTrip?.targetCurrency && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#a0aec0' }}>
              Divisa · EUR/{activeTrip.targetCurrency}
            </span>
            <div className="flex-1 h-px" style={{ background: 'rgba(0,0,0,0.07)' }} />
          </div>
          <FinancialWidget defaultFrom="EUR" defaultTo={activeTrip.targetCurrency} />
        </div>
      )}
    </div>
  );
}
