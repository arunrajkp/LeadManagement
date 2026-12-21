import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize2 } from 'lucide-react';
import { CurrencyCode } from '../types';
import { LocationMetric } from '../utils/analytics';
import { formatCurrency } from '../utils/format';
import {
  LatLng,
  getKnownCoordinates,
  resolveLocationCoordinates,
} from '../utils/geo';

interface LocationMapProps {
  locations: LocationMetric[];
  currency: CurrencyCode;
  isDark: boolean;
  activeLocation?: string | null;
  onSelectLocation?: (location: string) => void;
  heightClass?: string;
}

export const LocationMap: React.FC<LocationMapProps> = ({
  locations,
  currency,
  isDark,
  activeLocation,
  onSelectLocation,
  heightClass = 'h-[360px]',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.CircleMarker>>(new Map());

  const [resolvedCoords, setResolvedCoords] = useState<Record<string, LatLng>>({});
  const [metricMode, setMetricMode] = useState<'leads' | 'revenue'>('leads');

  // Resolve any custom locations not in the built-in city dictionary
  useEffect(() => {
    let cancelled = false;
    const missing = locations.filter(
      (l) =>
        l.location !== 'Unspecified' &&
        !getKnownCoordinates(l.location) &&
        !resolvedCoords[l.location]
    );
    if (missing.length === 0) return;

    Promise.all(
      missing.map(async (item) => {
        const coords = await resolveLocationCoordinates(item.location);
        return { name: item.location, coords };
      })
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, LatLng> = {};
      for (const r of results) {
        if (r.coords) updates[r.name] = r.coords;
      }
      if (Object.keys(updates).length > 0) {
        setResolvedCoords((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [locations]);

  const mappedLocations = useMemo(() => {
    return locations
      .map((item) => {
        const coords = getKnownCoordinates(item.location) || resolvedCoords[item.location] || null;
        return coords ? { ...item, coords } : null;
      })
      .filter((x): x is LocationMetric & { coords: LatLng } => x !== null);
  }, [locations, resolvedCoords]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [21.0, 78.9],
      zoom: 5,
      minZoom: 2,
      maxZoom: 12,
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: true,
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    // Slight delay so container dimensions are finalized inside flex/grid layouts
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Swap basemap tiles cleanly when Light / Dark mode toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const url = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

    const tile = L.tileLayer(url, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = tile;
  }, [isDark]);

  // Render proportional glowing circle markers
  useEffect(() => {
    const map = mapRef.current;
    const group = markersLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markerMapRef.current.clear();

    if (mappedLocations.length === 0) return;

    const maxMetric = Math.max(
      1,
      ...mappedLocations.map((l) => (metricMode === 'leads' ? l.count : l.closedSalesValue))
    );

    const bounds: L.LatLngExpression[] = [];

    mappedLocations.forEach((loc) => {
      const value = metricMode === 'leads' ? loc.count : loc.closedSalesValue;
      const ratio = Math.sqrt(Math.max(0.08, value / maxMetric));
      const radius = 10 + ratio * 22;

      const isSelected = activeLocation === loc.location;
      const color =
        loc.conversionRate >= 65
          ? '#10B981' // Emerald high conversion
          : loc.conversionRate >= 35
            ? '#6366F1' // Indigo solid conversion
            : '#F59E0B'; // Amber growing pipeline

      // Outer subtle glow ring
      L.circleMarker([loc.coords.lat, loc.coords.lng], {
        radius: radius + 7,
        color,
        weight: 0,
        fillColor: color,
        fillOpacity: isSelected ? 0.35 : 0.16,
        interactive: false,
      }).addTo(group);

      // Main interactive bubble marker
      const marker = L.circleMarker([loc.coords.lat, loc.coords.lng], {
        radius,
        color: isSelected ? (isDark ? '#FFFFFF' : '#0F172A') : '#FFFFFF',
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: 0.88,
      }).addTo(group);

      const salesStr = formatCurrency(loc.closedSalesValue, currency, true);
      const pipeStr = formatCurrency(loc.pipelineValue, currency, true);

      const popupHtml = `
        <div style="font-family: 'Plus Jakarta Sans', Inter, sans-serif; min-width: 190px; padding: 2px;">
          <div style="font-weight: 800; font-size: 14px; color: #0F172A; margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <span>${loc.location}</span>
            <span style="font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: ${color}20; color: ${color};">${loc.conversionRate}%</span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 11px; color: #475569;">
            <div style="background: #F8FAFC; padding: 5px 8px; border-radius: 8px;">
              <div style="color: #64748B; font-size: 10px;">Leads</div>
              <div style="font-weight: 800; font-size: 13px; color: #0F172A;">${loc.count}</div>
            </div>
            <div style="background: #ECFDF5; padding: 5px 8px; border-radius: 8px;">
              <div style="color: #059669; font-size: 10px;">Closed Won</div>
              <div style="font-weight: 800; font-size: 13px; color: #047857;">${loc.closedWon}</div>
            </div>
          </div>
          <div style="margin-top: 8px; padding-top: 7px; border-top: 1px solid #E2E8F0; font-size: 11px; display: flex; justify-content: space-between;">
            <span style="color: #64748B;">Pipeline: <strong style="color: #0F172A;">${pipeStr}</strong></span>
            <span style="color: #059669;">Won: <strong>${salesStr}</strong></span>
          </div>
        </div>
      `;

      marker.bindTooltip(`${loc.location}: ${loc.count} leads · ${salesStr}`, {
        direction: 'top',
        offset: [0, -radius * 0.7],
        className: 'leadpulse-map-tooltip',
      });
      marker.bindPopup(popupHtml, { closeButton: false, className: 'leadpulse-map-popup' });
      marker.on('click', () => {
        onSelectLocation?.(loc.location);
      });

      markerMapRef.current.set(loc.location, marker);
      bounds.push([loc.coords.lat, loc.coords.lng]);
    });

    if (bounds.length > 0 && !activeLocation) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [44, 44], maxZoom: 7 });
    }
  }, [mappedLocations, metricMode, currency, isDark, activeLocation]);

  // Smoothly fly to selected location
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeLocation) return;
    const found = mappedLocations.find((l) => l.location === activeLocation);
    if (!found) return;
    map.flyTo([found.coords.lat, found.coords.lng], Math.max(map.getZoom(), 6), {
      duration: 0.7,
    });
    const marker = markerMapRef.current.get(activeLocation);
    setTimeout(() => marker?.openPopup(), 450);
  }, [activeLocation, mappedLocations]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    onSelectLocation?.('');
    if (mappedLocations.length > 0) {
      const bounds = L.latLngBounds(mappedLocations.map((l) => [l.coords.lat, l.coords.lng]));
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 7 });
    } else {
      map.setView([21.0, 78.9], 5);
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-700/80 ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Top-right floating map controls */}
      <div className="absolute right-3 top-3 z-[400] flex items-center gap-1.5">
        <div className="flex rounded-xl border border-slate-200/90 bg-white/95 p-0.5 shadow-md backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
          <button
            type="button"
            onClick={() => setMetricMode('leads')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              metricMode === 'leads'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Leads
          </button>
          <button
            type="button"
            onClick={() => setMetricMode('revenue')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              metricMode === 'revenue'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Revenue
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetView}
          className="flex h-7 w-7 items-center justify-center rounded-xl border border-slate-200/90 bg-white/95 text-slate-600 shadow-md backdrop-blur transition hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300"
          title="Fit all locations"
          aria-label="Reset map view"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom-left conversion legend */}
      <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/90 bg-white/92 px-3 py-1.5 text-[10px] font-semibold text-slate-600 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> ≥65% conv.
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-indigo-500" /> 35–64%
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> &lt;35%
        </span>
      </div>
    </div>
  );
};
