import { MapContainer, TileLayer, CircleMarker, Popup, useMapEvents, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';
import { tr } from '../i18n';
import { GENSAN, PIN_COLORS, code } from '../lib';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

// Leaflet measures its box once. When the box changes size later, it has to measure again or part of the map stays grey.
function KeepSize() {
  const map = useMap();
  useEffect(() => {
    const again = () => map.invalidateSize({ animate: false });
    again();
    const watch = new ResizeObserver(again);
    watch.observe(map.getContainer());
    return () => watch.disconnect();
  }, [map]);
  return null;
}

// fill: the page decides the height, and the map follows it
export function IncidentMap({ reports, onPick, height, fill }) {
  const pts = reports.filter((r) => r.lat != null && r.lng != null);
  const center = pts.length ? [pts[0].lat, pts[0].lng] : GENSAN;
  return (
    <div className={fill ? 'map fill' : 'map'} style={height ? { height } : null}>
      <MapContainer center={center} zoom={13} style={{ height: '100%' }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {fill && <KeepSize />}
        {pts.map((r) => (
          <CircleMarker key={r.id} center={[r.lat, r.lng]} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: PIN_COLORS[r.status], fillOpacity: 1 }} eventHandlers={onPick ? { click: () => onPick(r) } : undefined}>
            {!onPick && <Popup><b>{code(r.id)}</b><br />{tr(r.animal_type)} · {tr(r.condition)}<br />{tr(r.status)}</Popup>}
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

function Clicker({ onChange }) { useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) }); return null; }

function MoveTo({ value, center }) {
  const map = useMap();
  useEffect(() => { if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16), { animate: false }); }, [value, map]);
  useEffect(() => { if (center) map.setView([center.lat, center.lng], 15, { animate: false }); }, [center, map]);
  return null;
}

// value is the pin; center only moves the view (used when just the barangay was found)
export function PointPicker({ value, center, onChange }) {
  return (
    <div className="map pick">
      <MapContainer zoomAnimation={false} center={value ? [value.lat, value.lng] : GENSAN} zoom={14} style={{ height: '100%' }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Clicker onChange={onChange} /><MoveTo value={value} center={center} />
        {value && <Marker position={[value.lat, value.lng]} draggable eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onChange({ lat: p.lat, lng: p.lng }); } }} />}
      </MapContainer>
    </div>
  );
}
