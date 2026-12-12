import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet.markercluster";

const PRIORITY_COLORS = {
  Critical: "#E63946",
  High: "#FF9F43",
  Medium: "#EAB308",
  Low: "#239B77",
  Unassessed: "#718096",
};

function createMarkerIcon(color, isSos) {
  return L.divIcon({
    className: "rqv-custom-marker",
    html: `<div style="
      width:${isSos ? 22 : 16}px;
      height:${isSos ? 22 : 16}px;
      border-radius:9999px;
      background:${color};
      border:3px solid #FFFFFF;
      box-shadow:0 2px 8px rgba(18,59,102,0.38);
    "></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function DisasterLeafletMap({
  incidents = [],
  resources = [],
  userLocation = null,
  pickedLocation = null,
  selectable = false,
  onMapClick = null,
  onIncidentClick = null,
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
  const pickedLayerRef = useRef(null);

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
    const pickedLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    clusterRef.current = cluster;
    resourceLayerRef.current = resourceLayer;
    userLayerRef.current = userLayer;
    pickedLayerRef.current = pickedLayer;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectable || !onMapClick) return;
    const handler = (e) => {
      onMapClick({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };
    map.on("click", handler);
    return () => {
      map.off("click", handler);
    };
  }, [selectable, onMapClick]);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setView(center, zoom);
  }, [resetTrigger]);

  useEffect(() => {
    if (!clusterRef.current) return;
    clusterRef.current.clearLayers();

    incidents.forEach((inc) => {
      const lat = inc.latitude ?? inc.location?.latitude;
      const lng = inc.longitude ?? inc.location?.longitude;
      if (lat == null || lng == null) return;
      const priority = inc.approved_priority || inc.ai_recommended_priority || inc.reporter_severity || "Medium";
      const color = PRIORITY_COLORS[priority] || "#1E73BE";
      const marker = L.marker([lat, lng], {
        icon: createMarkerIcon(color, inc.is_sos),
      });

      const demoBadge = inc.is_demo
        ? `<span style="display:inline-block;padding:2px 6px;border-radius:999px;background:#EBF4FC;color:#1E73BE;font-size:10px;font-weight:700;margin-left:6px;">DEMO SYNTHETIC</span>`
        : "";

      const addr = inc.address_text ?? inc.location?.address_text;
      marker.bindPopup(`
        <div style="min-width:215px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:#123B66;margin-bottom:4px;">
            ${inc.incident_code}${demoBadge}
          </div>
          <div style="font-size:12px;font-weight:600;color:#1E73BE;">${inc.category}</div>
          <div style="font-size:11px;color:#263445;margin-top:4px;">
            Priority: <strong style="color:${color};">${priority}</strong> &bull; Status: <strong>${inc.status}</strong>
          </div>
          ${addr ? `<div style="font-size:11px;color:#718096;margin-top:4px;">${addr}</div>` : ""}
        </div>
      `);

      if (onIncidentClick) {
        marker.on("click", () => onIncidentClick(inc));
      }
      clusterRef.current.addLayer(marker);
    });
  }, [incidents, onIncidentClick]);

  useEffect(() => {
    if (!resourceLayerRef.current) return;
    resourceLayerRef.current.clearLayers();

    resources.forEach((res) => {
      if (res.latitude == null || res.longitude == null) return;
      const marker = L.circleMarker([res.latitude, res.longitude], {
        radius: 7,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#239B77",
        fillOpacity: 0.95,
      });
      marker.bindPopup(`
        <div style="min-width:205px;font-family:Inter,sans-serif;">
          <div style="font-size:10px;font-weight:700;color:#239B77;text-transform:uppercase;">${res.category}</div>
          <div style="font-weight:700;font-size:13px;color:#123B66;margin-top:2px;">${res.name}</div>
          <div style="font-size:11px;color:#718096;margin-top:4px;">${res.address}</div>
          <div style="font-size:11px;color:#1E73BE;font-weight:600;margin-top:4px;">${res.contact_phone}</div>
          <div style="font-size:10px;color:#263445;margin-top:3px;">Availability: <strong>${res.availability_status || "Unknown"}</strong></div>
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
        fillColor: "#1E73BE",
        fillOpacity: 1,
      })
        .bindPopup("<strong>Your GPS Location</strong>")
        .addTo(userLayerRef.current);
      mapRef.current.setView([userLocation.lat, userLocation.lng], 13);
    }
  }, [userLocation]);

  useEffect(() => {
    if (!pickedLayerRef.current || !mapRef.current) return;
    pickedLayerRef.current.clearLayers();
    if (pickedLocation?.lat != null && pickedLocation?.lng != null) {
      L.circleMarker([pickedLocation.lat, pickedLocation.lng], {
        radius: 9,
        color: "#FFFFFF",
        weight: 3,
        fillColor: "#E63946",
        fillOpacity: 1,
      })
        .bindPopup("<strong>Selected Incident Location</strong>")
        .addTo(pickedLayerRef.current);
    }
  }, [pickedLocation]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl border border-[#E2E8F0] overflow-hidden ${
        selectable ? "cursor-crosshair" : ""
      }`}
    />
  );
}
