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

export async function fetchIncidentTimeline(id) {
  const { data } = await api.get(`/api/incidents/${id}/timeline`);
  return data;
}

export async function submitCitizenClarification(id, reply) {
  const { data } = await api.post(`/api/incidents/${id}/clarify`, { reply });
  return data;
}

export async function cancelMyIncident(id) {
  const { data } = await api.patch(`/api/incidents/${id}/cancel`);
  return data;
}

export async function fetchAdminIncidents(params) {
  const { data } = await api.get("/api/admin/incidents", { params });
  return data;
}

export async function fetchAdminDashboard() {
  const { data } = await api.get("/api/admin/dashboard");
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

export async function closeResolvedIncident(id, closureNotes) {
  const { data } = await api.post(`/api/admin/incidents/${id}/close`, {
    closure_notes: closureNotes || null,
  });
  return data;
}

export async function reanalyzeIncident(id) {
  const { data } = await api.post(`/api/ai/analyze/${id}`);
  return data;
}

export async function fetchAdminAIAnalyses() {
  const { data } = await api.get("/api/admin/ai-analyses");
  return data;
}

export async function fetchAdminDuplicates(params) {
  const { data } = await api.get("/api/admin/duplicates", { params });
  return data;
}

export async function resolveDuplicateFlag(dupId, payload) {
  const { data } = await api.post(`/api/admin/duplicates/${dupId}/resolve`, payload);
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
  const { data } = await api.get("/api/admin/responders");
  return data;
}

export async function fetchMyResponderProfile() {
  const { data } = await api.get("/api/responders");
  return data;
}

export async function updateMyAvailability(availability_status) {
  const { data } = await api.patch("/api/responders/me/availability", {
    availability_status,
  });
  return data;
}

export async function verifyResponder(id, is_verified = true, note = null) {
  const { data } = await api.patch(`/api/admin/responders/${id}/verify`, {
    is_verified,
    note,
  });
  return data;
}

export async function toggleResponderActive(id, is_active) {
  const { data } = await api.patch(`/api/admin/responders/${id}/active`, {
    is_active,
  });
  return data;
}

export async function fetchAssignments() {
  const { data } = await api.get("/api/assignments");
  return data;
}

export async function fetchResponderAssignments() {
  const { data } = await api.get("/api/responder/assignments");
  return data;
}

export async function createAssignment(payload) {
  const { data } = await api.post("/api/admin/assignments", payload);
  return data;
}

export async function reassignAssignment(assignmentId, payload) {
  const { data } = await api.post(`/api/admin/assignments/${assignmentId}/reassign`, payload);
  return data;
}

export async function updateAssignmentStatus(id, payload) {
  const { data } = await api.patch(`/api/responder/assignments/${id}/status`, payload);
  return data;
}

export async function resetDemoEnvironment() {
  const { data } = await api.post("/api/admin/demo/reset");
  return data;
}

export async function submitContactForm(payload) {
  const { data } = await api.post("/api/contact", payload);
  return data;
}
