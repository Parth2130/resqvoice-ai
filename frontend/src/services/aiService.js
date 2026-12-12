import api from "./api";

export async function getSystemHealth() {
  const { data } = await api.get("/api/health");
  return data;
}

export async function getAIStatus() {
  const { data } = await api.get("/api/ai/status");
  return data;
}

export async function sendSafetyAssistantMessage(payload) {
  const { data } = await api.post("/api/ai/chat", payload);
  return data;
}
