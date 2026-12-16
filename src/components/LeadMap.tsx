"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { Lead } from "@/db/schema";

const COLOR: Record<string, string> = { alta: "#e0a800", media: "#1f6f8b", baixa: "#5b6b7f" };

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
function Fit({ points, selected }: { points: [number, number][]; selected: [number, number] | null }) {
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
    else if (points.length) map.fitBounds(points, { padding: [30, 30], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pointsKey, selectedKey, visible]);
  return null;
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
  const withPos = useMemo(() => leads.filter((l) => l.lat !== null && l.lng !== null), [leads]);
  const points = useMemo(() => withPos.map((l) => [l.lat!, l.lng!] as [number, number]), [withPos]);
  const sel = withPos.find((l) => l.id === selectedId);
  return (
    <MapContainer center={[-12.97, -38.5]} zoom={12} className="h-full w-full" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      <KeepSized />
      <Fit points={points} selected={sel ? [sel.lat!, sel.lng!] : null} />
      {withPos.map((l) => (
        <CircleMarker
          key={l.id}
          center={[l.lat!, l.lng!]}
          radius={l.id === selectedId ? 11 : 8}
          pathOptions={{ color: "#13294b", weight: 2, fillColor: COLOR[l.band] ?? "#5b6b7f", fillOpacity: 0.95 }}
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
  );
}
