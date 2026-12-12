import api from "./api";

export async function fetchPublicMapIncidents(params) {
  const { data } = await api.get("/api/incidents/public-map", { params });
  return data;
}

export async function fetchResources(params) {
  const { data } = await api.get("/api/resources", { params });
  return data;
}

export async function createResource(payload) {
  const { data } = await api.post("/api/resources", payload);
  return data;
}

export async function updateResource(id, payload) {
  const { data } = await api.put(`/api/resources/${id}`, payload);
  return data;
}

export async function updateResourceAvailability(id, payload) {
  const { data } = await api.patch(`/api/resources/${id}/availability`, payload);
  return data;
}

export async function deleteResource(id) {
  const { data } = await api.delete(`/api/resources/${id}`);
  return data;
}
