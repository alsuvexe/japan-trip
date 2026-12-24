import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, MapPin, ImageIcon, ArrowRightLeft } from 'lucide-react';
import { useTrips, type Trip } from '../lib/TripContext';

const CURRENCY_OPTIONS: { code: string; label: string }[] = [
  { code: 'JPY', label: 'JPY — Yen japonés' },
  { code: 'GBP', label: 'GBP — Libra esterlina' },
  { code: 'USD', label: 'USD — Dólar estadounidense' },
  { code: 'CHF', label: 'CHF — Franco suizo' },
  { code: 'CAD', label: 'CAD — Dólar canadiense' },
  { code: 'AUD', label: 'AUD — Dólar australiano' },
  { code: 'MXN', label: 'MXN — Peso mexicano' },
  { code: 'BRL', label: 'BRL — Real brasileño' },
  { code: 'THB', label: 'THB — Baht tailandés' },
  { code: 'KRW', label: 'KRW — Won surcoreano' },
  { code: 'TRY', label: 'TRY — Lira turca' },
  { code: 'PLN', label: 'PLN — Złoty polaco' },
  { code: 'SEK', label: 'SEK — Corona sueca' },
  { code: 'NOK', label: 'NOK — Corona noruega' },
  { code: 'DKK', label: 'DKK — Corona danesa' },
  { code: 'CZK', label: 'CZK — Corona checa' },
  { code: 'HUF', label: 'HUF — Forinto húngaro' },
  { code: 'MAD', label: 'MAD — Dírham marroquí' },
];

interface NewTripModalProps {
  open: boolean;
  onClose: () => void;
  editTrip?: Trip | null;
}

export default function NewTripModal({ open, onClose, editTrip = null }: NewTripModalProps) {
  const { addTrip, updateTrip } = useTrips();
  const isEdit = !!editTrip;

  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cities, setCities] = useState<string[]>([]);
  const [cityInput, setCityInput] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [backgroundImage, setBackgroundImage] = useState('');
  const [status, setStatus] = useState<Trip['status']>('upcoming');
  const [converterEnabled, setConverterEnabled] = useState(false);
  const [targetCurrency, setTargetCurrency] = useState('JPY');

  useEffect(() => {
    if (!open) return;
    if (editTrip) {
      setTitle(editTrip.title);
      setDestination(editTrip.destination);
      setStartDate(editTrip.startDate);
      setEndDate(editTrip.endDate);
      setCities(editTrip.cities);
      setCoverImage(editTrip.coverImage || '');
      setBackgroundImage(editTrip.backgroundImage || '');
      setStatus(editTrip.status);
      setConverterEnabled(!!editTrip.currencyConverterEnabled);
      setTargetCurrency(editTrip.targetCurrency || 'JPY');
    } else {
      setTitle('');
      setDestination('');
      setStartDate('');
      setEndDate('');
      setCities([]);
      setCoverImage('');
      setBackgroundImage('');
      setStatus('upcoming');
      setConverterEnabled(false);
      setTargetCurrency('JPY');
    }
    setCityInput('');
  }, [open, editTrip]);

  const addCity = () => {
    const trimmed = cityInput.trim();
    if (trimmed && !cities.includes(trimmed)) {
      setCities([...cities, trimmed]);
    }
    setCityInput('');
  };

  const removeCity = (city: string) => {
    setCities(cities.filter((c) => c !== city));
  };

  const handleCityKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCity();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !destination.trim() || !startDate || !endDate) return;

    const data = {
      title: title.trim(),
      destination: destination.trim(),
      startDate,
      endDate,
      cities,
      coverImage: coverImage.trim(),
      backgroundImage: backgroundImage.trim(),
      status,
      currencyConverterEnabled: converterEnabled,
      targetCurrency: converterEnabled ? targetCurrency : null,
    };

    if (isEdit) {
      updateTrip(editTrip.id, data);
    } else {
      addTrip(data);
    }

    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[100]"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.div
            className="fixed inset-0 z-[101] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="w-full max-w-lg rounded-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
              style={{
                background: 'rgba(255,255,255,0.96)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid rgba(255,255,255,0.6)',
                boxShadow: '0 24px 80px rgba(0,0,0,0.2), 0 8px 24px rgba(0,0,0,0.1)',
              }}
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              transition={{ type: 'spring', damping: 28, stiffness: 340 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
                <h2 className="text-lg font-bold" style={{ color: '#0f172a' }}>
                  {isEdit ? 'Configurar viaje' : 'Nuevo Viaje'}
                </h2>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors"
                  style={{ color: '#64748b' }}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                    Nombre del viaje
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej: Ruta por Italia"
                    className="japan-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                    País / Destino principal
                  </label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Ej: Italia"
                    className="japan-input"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                      Fecha inicio
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="japan-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                      Fecha fin
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="japan-input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                    Ciudades
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      onKeyDown={handleCityKeyDown}
                      placeholder="Escribe y pulsa Enter"
                      className="japan-input flex-1"
                    />
                    <button
                      type="button"
                      onClick={addCity}
                      className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
                      style={{ background: '#f1f5f9', color: '#475569' }}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                  {cities.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {cities.map((city) => (
                        <span
                          key={city}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
                          style={{ background: 'rgba(14,116,144,0.08)', color: '#0e7490' }}
                        >
                          <MapPin size={12} />
                          {city}
                          <button
                            type="button"
                            onClick={() => removeCity(city)}
                            className="ml-0.5 hover:text-red-500 transition-colors"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon size={12} />
                      URL de Imagen de Portada (Opcional)
                    </span>
                  </label>
                  <input
                    type="url"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="japan-input"
                  />
                  <p className="text-[11px] mt-1" style={{ color: '#94a3b8' }}>
                    Si lo dejas vacío se usará un fondo automático basado en el destino.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon size={12} />
                      URL de Imagen de Fondo (Opcional)
                    </span>
                  </label>
                  <input
                    type="url"
                    value={backgroundImage}
                    onChange={(e) => setBackgroundImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="japan-input"
                  />
                  <p className="text-[11px] mt-1" style={{ color: '#94a3b8' }}>
                    Fondo al entrar al viaje. Si se deja vacía se usará la portada o el fondo por defecto.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-2" style={{ color: '#475569' }}>
                    Estado
                  </label>
                  <div className="flex rounded-xl overflow-hidden border" style={{ borderColor: '#e2e8f0' }}>
                    <button
                      type="button"
                      onClick={() => setStatus('upcoming')}
                      className="flex-1 px-4 py-2.5 text-sm font-semibold transition-all"
                      style={{
                        background: status === 'upcoming' ? '#0f172a' : 'transparent',
                        color: status === 'upcoming' ? '#ffffff' : '#64748b',
                      }}
                    >
                      Próximo
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('completed')}
                      className="flex-1 px-4 py-2.5 text-sm font-semibold transition-all"
                      style={{
                        background: status === 'completed' ? '#0f172a' : 'transparent',
                        color: status === 'completed' ? '#ffffff' : '#64748b',
                      }}
                    >
                      Completado
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: '#e2e8f0', background: 'rgba(14,116,144,0.03)' }}>
                  <button
                    type="button"
                    onClick={() => setConverterEnabled(!converterEnabled)}
                    className="w-full flex items-center justify-between gap-3"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-left" style={{ color: '#334155' }}>
                      <ArrowRightLeft size={14} style={{ color: '#0e7490' }} />
                      ¿Necesita conversor de moneda?
                    </span>
                    <span
                      className="relative w-10 h-6 rounded-full transition-colors shrink-0"
                      style={{ background: converterEnabled ? '#0e7490' : '#cbd5e1' }}
                    >
                      <span
                        className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                        style={{ transform: converterEnabled ? 'translateX(1rem)' : 'translateX(0)' }}
                      />
                    </span>
                  </button>

                  {converterEnabled && (
                    <div>
                      <label className="block text-xs font-semibold mb-1.5" style={{ color: '#475569' }}>
                        Moneda destino
                      </label>
                      <select
                        value={targetCurrency}
                        onChange={(e) => setTargetCurrency(e.target.value)}
                        className="japan-input"
                      >
                        {CURRENCY_OPTIONS.map((c) => (
                          <option key={c.code} value={c.code}>{c.label}</option>
                        ))}
                      </select>
                      <p className="text-[11px] mt-1" style={{ color: '#94a3b8' }}>
                        El conversor EUR ↔ moneda aparecerá en el Resumen del viaje.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                    style={{ background: '#f1f5f9', color: '#475569' }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all hover:shadow-md"
                    style={{ background: '#0f172a', color: '#ffffff' }}
                  >
                    {isEdit ? 'Guardar cambios' : 'Crear Viaje'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
