import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plane, Clock, Timer, CheckCircle2, ChevronRight, Compass, MapPin } from 'lucide-react';
import { useTrips } from '../../lib/TripContext';
import TripCitiesMap from '../TripCitiesMap';
import FinancialWidget from '../FinancialWidget';

interface GenericResumenProps {
  onSectionChange?: (section: string) => void;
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

function fmtMonthYear(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtDateShort(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function dayCount(start: string, end: string) {
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

const GLASS_CARD: React.CSSProperties = {
  background: 'rgba(255,255,255,0.75)',
  backdropFilter: 'blur(25px)',
  WebkitBackdropFilter: 'blur(25px)',
  border: '1px solid rgba(255,255,255,0.52)',
  boxShadow: '0 4px 20px rgba(0,0,0,0.10)',
};


export default function GenericResumen({ onSectionChange }: GenericResumenProps) {
  const { activeTrip, activities } = useTrips();

  if (!activeTrip) return null;

  const daysLeft = useCountdown(activeTrip.startDate);
  const totalDays = dayCount(activeTrip.startDate, activeTrip.endDate);
  const tripActivities = activities.filter((a) => a.tripId === activeTrip.id);
  const dateRange = `${fmtDateShort(activeTrip.startDate)} – ${fmtDateShort(activeTrip.endDate)}`;
  const monthYear = fmtMonthYear(activeTrip.startDate);


  const nextActivity = tripActivities.length > 0
    ? tripActivities.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]
    : null;

  return (
    <div className="space-y-6 pb-8">
      {/* HERO BANNER */}
      <div
        className="relative rounded-3xl overflow-hidden"
        style={{
          background: 'rgba(255,255,255,0.75)',
          backdropFilter: 'blur(25px)',
          WebkitBackdropFilter: 'blur(25px)',
          border: '1px solid rgba(255,255,255,0.58)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.12), 0 1px 0 rgba(255,255,255,0.85) inset',
        }}
      >
        <div className="absolute inset-0 seigaiha-pattern opacity-40 pointer-events-none" aria-hidden />
        <div
          className="absolute -top-20 -left-20 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(14,116,144,0.07) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div
          className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(14,116,144,0.07) 0%, transparent 70%)' }}
          aria-hidden
        />

        <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-10">
          <div className="flex items-center gap-2 mb-4">
            <Plane size={13} style={{ color: '#0e7490' }} />
            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#0e7490' }}>
              Viaje a {activeTrip.destination} · {monthYear}
            </span>
          </div>

          <h1
            className="text-3xl font-extrabold mb-2"
            style={{
              background: activeTrip.theme.accentGradient,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Bienvenidos a {activeTrip.title}
          </h1>

          <div className="flex items-center gap-4 flex-wrap justify-center">
            <div className="flex items-center gap-1.5">
              <Clock size={12} style={{ color: '#334155' }} />
              <span className="text-xs font-medium" style={{ color: '#334155' }}>
                {totalDays} días de viaje
              </span>
            </div>
            <span style={{ color: '#64748b' }}>·</span>
            <span className="text-xs font-medium" style={{ color: '#334155' }}>
              {activeTrip.cities.length} {activeTrip.cities.length === 1 ? 'ciudad' : 'ciudades'}
            </span>
            <span style={{ color: '#64748b' }}>·</span>
            <span className="text-xs font-medium" style={{ color: '#334155' }}>{dateRange}</span>
          </div>
        </div>
      </div>

      {/* 3-COL STATUS GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* Countdown */}
        <div className="rounded-2xl p-4 flex flex-col justify-between" style={{ ...GLASS_CARD, minHeight: 110 }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Timer size={13} style={{ color: '#0e7490' }} strokeWidth={1.75} />
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>
              Días para el viaje
            </span>
          </div>
          {daysLeft !== null ? (
            <>
              <p
                className="font-black leading-none"
                style={{
                  fontSize: 'clamp(2rem, 8vw, 2.75rem)',
                  background: activeTrip.theme.accentGradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  letterSpacing: '-0.04em',
                }}
              >
                {daysLeft === 0 ? '¡Ya!' : daysLeft}
              </p>
              <p className="text-[10px] font-medium mt-1" style={{ color: '#94a3b8' }}>
                {daysLeft === 0 ? '¡Hoy comienza!' : daysLeft === 1 ? 'mañana despega' : 'días restantes'}
              </p>
            </>
          ) : (
            <div
              className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin mt-2"
              style={{ borderColor: 'rgba(14,116,144,0.20)', borderTopColor: '#0e7490' }}
            />
          )}
        </div>

        {/* Tasks */}
        <button
          onClick={() => onSectionChange?.('todos')}
          className="group rounded-2xl p-4 flex flex-col text-left transition-all duration-200"
          style={{ ...GLASS_CARD, minHeight: 110 }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(14,116,144,0.40)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.90)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.52)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.75)';
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={13} style={{ color: '#0e7490' }} strokeWidth={1.75} />
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>
                Tareas pendientes
              </span>
            </div>
            <ChevronRight size={11} style={{ color: '#a0aec0' }} className="group-hover:text-cyan-600 transition-colors" />
          </div>
          <p
            className="font-black leading-none"
            style={{
              fontSize: 'clamp(1.6rem, 6vw, 2.2rem)',
              color: '#0e7490',
              letterSpacing: '-0.04em',
            }}
          >
            {tripActivities.length}
          </p>
          <p className="text-[10px] font-medium mt-1" style={{ color: '#94a3b8' }}>
            actividades planificadas
          </p>
        </button>

        {/* Next Step */}
        <button
          onClick={() => onSectionChange?.('itinerario')}
          className="col-span-2 sm:col-span-1 group rounded-2xl p-4 flex flex-col justify-between text-left transition-all duration-200"
          style={{ ...GLASS_CARD, minHeight: 110 }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(14,116,144,0.40)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.90)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.52)';
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.75)';
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Compass size={13} style={{ color: '#0e7490' }} strokeWidth={1.75} />
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>
                Próximo paso
              </span>
            </div>
            <ChevronRight size={11} style={{ color: '#a0aec0' }} className="group-hover:text-cyan-600 transition-colors" />
          </div>
          <p
            className="font-black leading-snug"
            style={{ fontSize: 'clamp(1rem, 4vw, 1.4rem)', color: '#0e7490', letterSpacing: '-0.03em' }}
          >
            {nextActivity ? nextActivity.location || nextActivity.note || 'Actividad' : 'Sin actividades'}
          </p>
          <p className="text-[10px] font-medium mt-1" style={{ color: '#94a3b8' }}>
            {nextActivity
              ? `${fmtDateShort(nextActivity.date)}${nextActivity.time ? ` a las ${nextActivity.time}` : ''}`
              : 'Añade actividades al itinerario'}
          </p>
        </button>
      </div>

      {/* INTERACTIVE MAP */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#a0aec0' }}>
            Ruta · {activeTrip.destination} {monthYear}
          </span>
          <div className="flex-1 h-px" style={{ background: 'rgba(0,0,0,0.07)' }} />
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.72)', border: '1px solid rgba(255,255,255,0.52)', backdropFilter: 'blur(12px)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse shrink-0" />
            <span className="text-[10px] font-medium" style={{ color: '#334155' }}>
              {activeTrip.cities.length} {activeTrip.cities.length === 1 ? 'ciudad' : 'ciudades'}
            </span>
          </div>
        </div>

        <div
          className="relative rounded-2xl overflow-hidden"
          style={{ ...GLASS_CARD, boxShadow: '0 8px 40px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.9)' }}
        >
          <TripCitiesMap cities={activeTrip.cities} destination={activeTrip.destination} />
        </div>
      </div>

      {/* CITY CARDS */}
      {activeTrip.cities.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {activeTrip.cities.map((city, i) => (
            <motion.button
              key={city}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + i * 0.10, type: 'spring', stiffness: 260, damping: 22 }}
              onClick={() => onSectionChange?.('itinerario')}
              whileHover={{ y: -5, scale: 1.025 }}
              whileTap={{ scale: 0.97 }}
              className="group relative rounded-3xl text-left overflow-hidden cursor-pointer"
              style={{
                background: 'linear-gradient(145deg, rgba(186,230,253,0.55) 0%, rgba(255,255,255,0.72) 100%)',
                border: '1.5px solid rgba(14,116,144,0.25)',
                backdropFilter: 'blur(28px)',
                WebkitBackdropFilter: 'blur(28px)',
                boxShadow: '0 4px 24px rgba(14,116,144,0.10), 0 1px 0 rgba(255,255,255,0.70) inset',
              }}
            >
              <div
                className="absolute -top-8 -right-8 w-32 h-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(14,116,144,0.15) 0%, transparent 70%)' }}
              />
              <div className="relative z-10 p-5">
                <div className="flex items-center gap-2.5 mb-2">
                  <MapPin size={18} style={{ color: '#0e7490' }} />
                  <p className="text-lg font-extrabold tracking-tight" style={{ color: '#0f172a', letterSpacing: '-0.02em' }}>
                    {city}
                  </p>
                </div>
                <div className="w-full h-px mb-2" style={{ background: 'rgba(14,116,144,0.12)' }} />
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(14,116,144,0.08)', color: '#0e7490' }}>
                  {activeTrip.destination}
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      )}

      {/* FINANCIAL MODULE */}
      {activeTrip.currencyConverterEnabled && activeTrip.targetCurrency && (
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
