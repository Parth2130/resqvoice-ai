import api from "./api";

export async function submitEmergencyIncident(formData) {
  const { data } = await api.post("/api/incidents", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function triggerSOSDistress(payload) {
  const { data } = await api.post("/api/incidents/sos", payload);
  return data;
}

export async function fetchMyIncidents() {
  const { data } = await api.get("/api/incidents/my");
  return data;
}

export async function trackIncidentByCode(code) {
  const { data } = await api.get(`/api/incidents/track/${encodeURIComponent(code)}`);
  return data;
}

export async function fetchAdminIncidents(params) {
  const { data } = await api.get("/api/incidents", { params });
  return data;
}

export async function fetchIncidentById(id) {
  const { data } = await api.get(`/api/incidents/${id}`);
  return data;
}

export async function reviewIncident(id, payload) {
  const { data } = await api.patch(`/api/incidents/${id}/review`, payload);
  return data;
}

export async function reanalyzeIncident(id) {
  const { data } = await api.post(`/api/incidents/${id}/reanalyze`);
  return data;
}

export async function fetchAnalyticsSummary() {
  const { data } = await api.get("/api/analytics/summary");
  return data;
}

export async function fetchAuditLogs(params) {
  const { data } = await api.get("/api/analytics/audit-logs", { params });
  return data;
}

export async function fetchResponders() {
  const { data } = await api.get("/api/responders");
  return data;
}

export async function updateMyAvailability(availability_status) {
  const { data } = await api.patch("/api/responders/me/availability", {
    availability_status,
  });
  return data;
}

export async function verifyResponder(id) {
  const { data } = await api.patch(`/api/responders/${id}/verify`);
  return data;
}

export async function fetchAssignments() {
  const { data } = await api.get("/api/assignments");
  return data;
}

export async function createAssignment(payload) {
  const { data } = await api.post("/api/assignments", payload);
  return data;
}

export async function updateAssignmentStatus(id, payload) {
  const { data } = await api.patch(`/api/assignments/${id}/status`, payload);
  return data;
}
