import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet.markercluster";

const PRIORITY_COLORS = {
  Critical: "#E92335",
  High: "#F59E0B",
  Medium: "#5278E8",
  Low: "#20A477",
};

function createMarkerIcon(color, isSos) {
  return L.divIcon({
    className: "rqv-custom-marker",
    html: `<div style="
      width:${isSos ? 20 : 16}px;
      height:${isSos ? 20 : 16}px;
      border-radius:9999px;
      background:${color};
      border:3px solid #FFFFFF;
      box-shadow:0 2px 8px rgba(23,32,51,0.35);
    "></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

export default function DisasterLeafletMap({
  incidents = [],
  resources = [],
  userLocation = null,
  center = [18.5204, 73.8567],
  zoom = 12,
  heightClass = "h-[460px]",
  resetTrigger = 0,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const clusterRef = useRef(null);
  const resourceLayerRef = useRef(null);
  const userLayerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const cluster = L.markerClusterGroup();
    map.addLayer(cluster);

    const resourceLayer = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    clusterRef.current = cluster;
    resourceLayerRef.current = resourceLayer;
    userLayerRef.current = userLayer;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setView(center, zoom);
  }, [resetTrigger]);

  useEffect(() => {
    if (!clusterRef.current) return;
    clusterRef.current.clearLayers();

    incidents.forEach((inc) => {
      if (inc.latitude == null || inc.longitude == null) return;
      const priority = inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity || "Medium";
      const color = PRIORITY_COLORS[priority] || "#5278E8";
      const marker = L.marker([inc.latitude, inc.longitude], {
        icon: createMarkerIcon(color, inc.is_sos),
      });

      const demoBadge = inc.is_demo
        ? `<span style="display:inline-block;padding:2px 6px;border-radius:999px;background:#EFF6FF;color:#5278E8;font-size:10px;font-weight:700;margin-left:6px;">DEMO DATA</span>`
        : "";

      marker.bindPopup(`
        <div style="min-width:210px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:#172033;margin-bottom:4px;">
            ${inc.incident_code}${demoBadge}
          </div>
          <div style="font-size:12px;font-weight:600;color:#5278E8;">${inc.category}</div>
          <div style="font-size:11px;color:#475569;margin-top:4px;">
            Priority: <strong style="color:${color};">${priority}</strong> &bull; Status: <strong>${inc.status}</strong>
          </div>
          ${inc.address_text ? `<div style="font-size:11px;color:#475569;margin-top:4px;">${inc.address_text}</div>` : ""}
        </div>
      `);
      clusterRef.current.addLayer(marker);
    });
  }, [incidents]);

  useEffect(() => {
    if (!resourceLayerRef.current) return;
    resourceLayerRef.current.clearLayers();

    resources.forEach((res) => {
      if (res.latitude == null || res.longitude == null) return;
      const marker = L.circleMarker([res.latitude, res.longitude], {
        radius: 7,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#20A477",
        fillOpacity: 0.95,
      });
      marker.bindPopup(`
        <div style="min-width:200px;font-family:Inter,sans-serif;">
          <div style="font-size:10px;font-weight:700;color:#20A477;text-transform:uppercase;">${res.category}</div>
          <div style="font-weight:700;font-size:13px;color:#172033;margin-top:2px;">${res.name}</div>
          <div style="font-size:11px;color:#475569;margin-top:4px;">${res.address}</div>
          <div style="font-size:11px;color:#5278E8;font-weight:600;margin-top:4px;">${res.contact_phone}</div>
        </div>
      `);
      resourceLayerRef.current.addLayer(marker);
    });
  }, [resources]);

  useEffect(() => {
    if (!userLayerRef.current || !mapRef.current) return;
    userLayerRef.current.clearLayers();

    if (userLocation?.lat != null && userLocation?.lng != null) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9,
        color: "#FFFFFF",
        weight: 3,
        fillColor: "#5278E8",
        fillOpacity: 1,
      })
        .bindPopup("<strong>Your Location</strong>")
        .addTo(userLayerRef.current);
      mapRef.current.setView([userLocation.lat, userLocation.lng], 13);
    }
  }, [userLocation]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl border border-[#E5EAF2] overflow-hidden`}
    />
  );
}
