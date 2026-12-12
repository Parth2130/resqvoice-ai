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
