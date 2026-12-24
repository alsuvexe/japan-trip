import { useCallback, useMemo, useState } from 'react';
import { ComposableMap, Geographies, Geography, Marker, Line, ZoomableGroup } from 'react-simple-maps';
import { Plus, Minus, Home } from 'lucide-react';

const GEO_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson';

const ACCENTS = ['#0e7490', '#be185d', '#0369a1', '#b45309', '#4d7c0f', '#7c3aed'];

const CITY_COORDS: Record<string, [number, number]> = {
  londres: [51.5074, -0.1278],
  paris: [48.8566, 2.3522],
  roma: [41.9028, 12.4964],
  barcelona: [41.3874, 2.1686],
  madrid: [40.4168, -3.7038],
  amsterdam: [52.3676, 4.9041],
  berlin: [52.52, 13.405],
  viena: [48.2082, 16.3738],
  lisboa: [38.7223, -9.1393],
  praga: [50.0755, 14.4378],
  edimburgo: [55.9533, -3.1883],
  dublin: [53.3498, -6.2603],
  bruselas: [50.8503, 4.3517],
  copenhague: [55.6761, 12.5683],
  estocolmo: [59.3293, 18.0686],
  oslo: [59.9139, 10.7522],
  helsinki: [60.1699, 24.9384],
  budapest: [47.4979, 19.0402],
  venecia: [45.4408, 12.3155],
  florencia: [43.7696, 11.2558],
  napoles: [40.8518, 14.2681],
  milan: [45.4642, 9.19],
  munich: [48.1351, 11.582],
  frankfurt: [50.1109, 8.6821],
  hamburgo: [53.5511, 9.9937],
  zurich: [47.3769, 8.5417],
  ginebra: [46.2044, 6.1432],
  salzburgo: [47.8095, 13.055],
  sevilla: [37.3891, -5.9845],
  granada: [37.1773, -3.5986],
  valencia: [39.4699, -0.3763],
  bilbao: [43.263, -2.935],
  malaga: [36.7213, -4.4213],
  palma: [39.5696, 2.6502],
  porto: [41.1579, -8.6291],
  lyon: [45.764, 4.8357],
  marsella: [43.2965, 5.3698],
  tokio: [35.6762, 139.6503],
  osaka: [34.6937, 135.5023],
  kioto: [35.0116, 135.7681],
  'nueva york': [40.7128, -74.006],
  boston: [42.3601, -71.0589],
  chicago: [41.8781, -87.6298],
  'san francisco': [37.7749, -122.4194],
  miami: [25.7617, -80.1918],
  cancun: [21.1619, -86.8515],
  'ciudad de mexico': [19.4326, -99.1332],
  bangkok: [13.7563, 100.5018],
  seul: [37.5665, 126.978],
  pekin: [39.9042, 116.4074],
  dubai: [25.2048, 55.2708],
  estambul: [41.0082, 28.9784],
  atenas: [37.9838, 23.7275],
};

const COUNTRY_COORDS: Record<string, [number, number]> = {
  japon: [138.5, 36.5],
  espana: [40.2, -3.7],
  uk: [53.5, -1.8],
  'reino unido': [53.5, -1.8],
  francia: [46.8, 2.5],
  italia: [42.8, 12.5],
  alemania: [51.1, 10.4],
  portugal: [39.6, -8.2],
  grecia: [39.0, 22.0],
  austria: [47.6, 14.1],
  suiza: [46.8, 8.2],
  holanda: [52.2, 5.3],
  belgica: [50.6, 4.6],
  noruega: [61.5, 8.5],
  suecia: [60.1, 15.0],
  dinamarca: [56.0, 10.0],
  islandia: [64.9, -18.6],
  croacia: [45.5, 15.5],
  hungria: [47.2, 19.4],
  'republica checa': [49.8, 15.5],
  polonia: [52.0, 19.4],
  irlanda: [53.2, -8.0],
  escocia: [56.8, -4.2],
  mexico: [23.5, -102.0],
  eeuu: [39.5, -98.0],
  usa: [39.5, -98.0],
  peru: [-9.2, -75.0],
  argentina: [-38.4, -63.6],
  colombia: [4.6, -74.3],
  chile: [-35.5, -71.0],
  brasil: [-14.2, -51.9],
  marruecos: [31.8, -7.1],
  tailandia: [15.9, 100.99],
  vietnam: [14.1, 108.3],
  corea: [36.5, 127.9],
  turquia: [39.0, 35.2],
  india: [21.0, 78.0],
  china: [35.9, 104.2],
  australia: [-25.3, 133.8],
  'nueva zelanda': [-41.0, 174.0],
  canada: [56.1, -106.3],
  cuba: [21.5, -79.5],
  egipto: [26.8, 30.8],
};

const COUNTRY_EN: Record<string, string> = {
  japon: 'Japan',
  espana: 'Spain',
  uk: 'United Kingdom',
  'reino unido': 'United Kingdom',
  escocia: 'United Kingdom',
  francia: 'France',
  italia: 'Italy',
  alemania: 'Germany',
  portugal: 'Portugal',
  grecia: 'Greece',
  austria: 'Austria',
  suiza: 'Switzerland',
  holanda: 'Netherlands',
  belgica: 'Belgium',
  noruega: 'Norway',
  suecia: 'Sweden',
  dinamarca: 'Denmark',
  islandia: 'Iceland',
  croacia: 'Croatia',
  hungria: 'Hungary',
  'republica checa': 'Czechia',
  polonia: 'Poland',
  irlanda: 'Ireland',
  mexico: 'Mexico',
  eeuu: 'United States of America',
  usa: 'United States of America',
  peru: 'Peru',
  argentina: 'Argentina',
  colombia: 'Colombia',
  chile: 'Chile',
  brasil: 'Brazil',
  marruecos: 'Morocco',
  tailandia: 'Thailand',
  vietnam: 'Vietnam',
  corea: 'South Korea',
  turquia: 'Turkey',
  india: 'India',
  china: 'China',
  australia: 'Australia',
  'nueva zelanda': 'New Zealand',
  canada: 'Canada',
  cuba: 'Cuba',
  egipto: 'Egypt',
};

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function resolveCityCoords(city: string, destination: string): [number, number] {
  const key = norm(city.trim());
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  const partial = Object.entries(CITY_COORDS).find(([name]) => key.includes(name) || name.includes(key));
  if (partial) return partial[1];
  const destKey = norm(destination);
  const country = Object.entries(COUNTRY_COORDS).find(([name]) => destKey.includes(name));
  return country ? country[1] : [10, 20];
}

interface TripCitiesMapProps {
  cities: string[];
  destination: string;
}

interface MapPoint {
  name: string;
  lon: number;
  lat: number;
}

function CityMarker({ point, accent, zoom }: { point: MapPoint; accent: string; zoom: number }) {
  const s = 1 / zoom;
  const nameSize = 12 * s;
  const padH = 6 * s;
  const padL = 9 * s;
  const padR = 11 * s;
  const nameW = point.name.length * nameSize * 0.6;
  const cardW = padL + nameW + padR;
  const cardH = nameSize + padH * 2;
  const cardRadius = cardH / 2;

  return (
    <Marker coordinates={[point.lon, point.lat]}>
      <circle r={12 * s} fill={accent} opacity={0.14} />
      <circle r={5 * s} fill={accent} stroke="rgba(255,255,255,0.95)" strokeWidth={1.6 * s} />
      <rect
        x={8 * s}
        y={-(cardH / 2)}
        width={cardW}
        height={cardH}
        rx={cardRadius}
        ry={cardRadius}
        fill="rgba(255,255,255,0.88)"
        stroke={accent}
        strokeWidth={0.9 * s}
        strokeOpacity={0.6}
      />
      <text
        x={8 * s + padL}
        y={0}
        fontSize={nameSize}
        fill="#1e293b"
        fontWeight="700"
        textAnchor="start"
        dominantBaseline="central"
      >
        {point.name}
      </text>
    </Marker>
  );
}

export default function TripCitiesMap({ cities, destination }: TripCitiesMapProps) {
  const points = useMemo<MapPoint[]>(
    () =>
      cities.map((name) => {
        const [lat, lon] = resolveCityCoords(name, destination);
        return { name, lon, lat };
      }),
    [cities, destination],
  );

  const initial = useMemo(() => {
    if (points.length === 0) return { center: [10, 25] as [number, number], scale: 220 };
    if (points.length === 1) {
      return { center: [points[0].lon, points[0].lat] as [number, number], scale: 900 };
    }
    const lats = points.map((p) => p.lat);
    const lons = points.map((p) => p.lon);
    const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lons) - Math.min(...lons), 2);
    const scale = Math.max(200, Math.min(750, 900 / span));
    return {
      center: [(Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2] as [number, number],
      scale,
    };
  }, [points]);

  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<[number, number]>(initial.center);

  const handleMoveEnd = useCallback(({ zoom: z, coordinates }: { zoom: number; coordinates: [number, number] }) => {
    setZoom(z);
    setCenter(coordinates);
  }, []);

  const zoomIn = useCallback(() => setZoom((z) => Math.min(z * 1.5, 8)), []);
  const zoomOut = useCallback(() => setZoom((z) => Math.max(z / 1.5, 1)), []);
  const reset = useCallback(() => {
    setZoom(1);
    setCenter(initial.center);
  }, [initial.center]);

  const destEn = COUNTRY_EN[norm(destination)];

  const zoomBtn: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
    color: '#475569',
  };

  return (
    <div className="relative w-full select-none">
      <div
        className="absolute top-3 right-3 z-10 flex flex-col rounded-xl overflow-hidden"
        style={{
          background: 'rgba(255,255,255,0.88)',
          border: '1px solid rgba(255,255,255,0.65)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
        }}
      >
        {[
          { icon: <Plus size={13} strokeWidth={2.5} />, handler: zoomIn, title: 'Acercar' },
          { icon: <Minus size={13} strokeWidth={2.5} />, handler: zoomOut, title: 'Alejar' },
          { icon: <Home size={12} strokeWidth={2} />, handler: reset, title: 'Restablecer vista' },
        ].map(({ icon, handler, title }, i) => (
          <button key={i} title={title} onClick={handler} style={zoomBtn}>
            {icon}
          </button>
        ))}
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #a8cfe0 0%, #8bb8d4 30%, #7aaec8 60%, #8bbfd6 100%)',
          boxShadow: 'inset 0 0 60px rgba(255,255,255,0.15)',
        }}
      >
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ center: initial.center, scale: initial.scale }}
          width={900}
          height={560}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <ZoomableGroup
            zoom={zoom}
            center={center}
            onMoveEnd={handleMoveEnd}
            minZoom={1}
            maxZoom={8}
            style={{ cursor: 'grab' }}
          >
            <Geographies geography={GEO_URL}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const props = geo.properties as Record<string, string | undefined>;
                  const name = props.ADMIN || props.NAME || props.name || '';
                  const isDest = !!destEn && name === destEn;
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      style={{
                        default: {
                          fill: isDest ? '#f0e8d8' : 'rgba(240,232,216,0.38)',
                          stroke: isDest ? 'rgba(180,150,100,0.50)' : 'rgba(120,140,160,0.25)',
                          strokeWidth: isDest ? 0.5 : 0.3,
                          outline: 'none',
                        },
                        hover: {
                          fill: isDest ? '#e8dcc8' : 'rgba(240,232,216,0.5)',
                          outline: 'none',
                        },
                        pressed: { outline: 'none' },
                      }}
                    />
                  );
                })
              }
            </Geographies>

            {points.length > 1 &&
              points.slice(0, -1).map((p, i) => {
                const next = points[i + 1];
                return (
                  <Line
                    key={`route-${i}`}
                    from={[p.lon, p.lat]}
                    to={[next.lon, next.lat]}
                    stroke="#4b6b83"
                    strokeWidth={1.4 / zoom}
                    strokeLinecap="round"
                    strokeDasharray={`${5 / zoom},${3.5 / zoom}`}
                    style={{ opacity: 0.7 }}
                  />
                );
              })}

            {points.map((p, i) => (
              <CityMarker key={p.name + i} point={p} accent={ACCENTS[i % ACCENTS.length]} zoom={zoom} />
            ))}
          </ZoomableGroup>
        </ComposableMap>
      </div>

      <div className="absolute bottom-3 right-3 pointer-events-none">
        <div
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
          style={{
            background: 'rgba(255,255,255,0.82)',
            border: '1px solid rgba(255,255,255,0.65)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          }}
        >
          <span className="text-[9px] font-mono tracking-widest uppercase" style={{ color: '#475569' }}>
            {destination}
          </span>
        </div>
      </div>
    </div>
  );
}
