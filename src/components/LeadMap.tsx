"use client";

import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import type { Lead } from "@/db/schema";

const COLOR: Record<string, string> = {
  alta: "#e0a800",
  media: "#1f6f8b",
  baixa: "#5b6b7f",
};

/** O Leaflet calcula o tamanho só ao nascer; se o mapa nasce escondido (aba Lista no celular),
 * ele fica sem imagens. Aqui ele recalcula sempre que o tamanho do contêiner muda. */
function KeepSized() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/** Reenquadra o mapa quando o conjunto de leads ou o lead escolhido muda de verdade,
 * e também quando o mapa aparece pela primeira vez na tela. */
function Fit({
  points,
  selected,
}: {
  points: [number, number][];
  selected: [number, number] | null;
}) {
  const map = useMap();
  const [visible, setVisible] = useState(() => map.getSize().x > 0);
  useEffect(() => {
    const onResize = () => setVisible(map.getSize().x > 0);
    map.on("resize", onResize);
    return () => {
      map.off("resize", onResize);
    };
  }, [map]);
  const pointsKey = points.map((p) => p.join(",")).join("|");
  const selectedKey = selected?.join(",") ?? "";
  useEffect(() => {
    if (!visible) return;
    if (selected) map.setView(selected, 16);
    else if (points.length)
      map.fitBounds(points, { padding: [30, 30], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pointsKey, selectedKey, visible]);
  return null;
}

const TILE_SOURCES = [
  {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
];

/** Imagens do mapa com plano B: se o primeiro servidor falhar várias vezes sem carregar nada, troca para o segundo. */
function Tiles({ onAllFailed }: { onAllFailed: () => void }) {
  const [source, setSource] = useState(0);
  const [stats, setStats] = useState({ ok: 0, err: 0 });
  useEffect(() => {
    if (stats.ok > 0 || stats.err < 4) return;
    if (source < TILE_SOURCES.length - 1) {
      setSource(source + 1);
      setStats({ ok: 0, err: 0 });
    } else onAllFailed();
  }, [stats, source, onAllFailed]);
  const t = TILE_SOURCES[source];
  return (
    <TileLayer
      key={t.url}
      url={t.url}
      attribution={t.attribution}
      eventHandlers={{
        tileload: () => setStats((s) => (s.ok ? s : { ...s, ok: 1 })),
        tileerror: () => setStats((s) => ({ ...s, err: s.err + 1 })),
      }}
    />
  );
}

export default function LeadMap({
  leads,
  selectedId,
  onSelect,
}: {
  leads: Lead[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const withPos = useMemo(
    () => leads.filter((l) => l.lat !== null && l.lng !== null),
    [leads],
  );
  const points = useMemo(
    () => withPos.map((l) => [l.lat!, l.lng!] as [number, number]),
    [withPos],
  );
  const sel = withPos.find((l) => l.id === selectedId);
  const [tilesFailed, setTilesFailed] = useState(false);
  const onAllFailed = useCallback(() => setTilesFailed(true), []);
  return (
    <div className="relative h-full w-full">
      {tilesFailed && (
        <p
          role="alert"
          className="absolute top-3 right-3 left-16 z-[1000] rounded-xl bg-white px-4 py-3 text-sm font-bold text-alerta shadow"
        >
          As imagens do mapa não carregaram. Os pinos continuam certos; confira
          sua internet e recarregue a página.
        </p>
      )}
      <MapContainer
        center={[-12.97, -38.5]}
        zoom={12}
        className="h-full w-full"
        scrollWheelZoom
      >
        <Tiles onAllFailed={onAllFailed} />
        <KeepSized />
        <Fit points={points} selected={sel ? [sel.lat!, sel.lng!] : null} />
        {withPos.map((l) => (
          <CircleMarker
            key={l.id}
            center={[l.lat!, l.lng!]}
            radius={l.id === selectedId ? 11 : 8}
            pathOptions={{
              color: "#13294b",
              weight: 2,
              fillColor: COLOR[l.band] ?? "#5b6b7f",
              fillOpacity: 0.95,
            }}
            eventHandlers={{ click: () => onSelect(l.id) }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {l.name}
            </Tooltip>
            <Popup>
              <strong>{l.name}</strong>
              <br />
              {[l.neighborhood, l.city].filter(Boolean).join(", ")}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
