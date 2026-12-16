import { MapContainer, TileLayer, CircleMarker, Popup, useMapEvents, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { GENSAN, PIN_COLORS, code } from '../lib';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export function IncidentMap({ reports, onPick, height }) {
  const pts = reports.filter((r) => r.lat != null && r.lng != null);
  const center = pts.length ? [pts[0].lat, pts[0].lng] : GENSAN;
  return (
    <div className="map" style={height ? { height } : null}>
      <MapContainer center={center} zoom={13} style={{ height: '100%' }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {pts.map((r) => (
          <CircleMarker key={r.id} center={[r.lat, r.lng]} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: PIN_COLORS[r.status], fillOpacity: 1 }} eventHandlers={onPick ? { click: () => onPick(r) } : undefined}>
            <Popup><b>{code(r.id)}</b><br />{r.animal_type} · {r.condition}<br />{r.status}</Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

function Clicker({ onChange }) { useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) }); return null; }

export function PointPicker({ value, onChange }) {
  const c = value ? [value.lat, value.lng] : GENSAN;
  return (
    <div className="map pick">
      <MapContainer center={c} zoom={14} style={{ height: '100%' }} key={value ? 'p' : 'n'}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Clicker onChange={onChange} />
        {value && <Marker position={[value.lat, value.lng]} />}
      </MapContainer>
    </div>
  );
}
