
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export async function checkBackendHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`);

    if (!response.ok) {
      throw new Error("Backend request failed");
    }

    return await response.json();
  } catch (error) {
    console.error("LOGSYRA API Error:", error);
    throw error;
  }
}
export async function getEvents() {
  const response = await fetch(`${API_BASE_URL}/api/events`);

  if (!response.ok) {
    throw new Error("Failed to fetch events");
  }

  return await response.json();
}
export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "File upload failed");
  }

  return data;
}
export async function getStats() {
  const response = await fetch(`${API_BASE_URL}/api/stats`);

  if (!response.ok) {
    throw new Error("Failed to fetch dashboard statistics");
  }

  return await response.json();
}
export async function getIntegrityResults() {
  const response = await fetch(`${API_BASE_URL}/api/integrity`);

  if (!response.ok) {
    throw new Error("Failed to verify log integrity");
  }

  return await response.json();
}
export async function getUploadHistory() {
  const response = await fetch(`${API_BASE_URL}/api/history`);

  if (!response.ok) {
    throw new Error("Failed to fetch upload history");
  }

  return await response.json();
}