
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// Check backend health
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

// Get processed events
export async function getEvents() {
  const response = await fetch(`${API_BASE_URL}/api/events`);

  if (!response.ok) {
    throw new Error("Failed to fetch events");
  }

  return await response.json();
}

// Upload log file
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

// Get dashboard statistics
export async function getStats() {
  const response = await fetch(`${API_BASE_URL}/api/stats`);

  if (!response.ok) {
    throw new Error("Failed to fetch dashboard statistics");
  }

  return await response.json();
}

// Get integrity verification results
export async function getIntegrityResults() {
  const response = await fetch(`${API_BASE_URL}/api/integrity`);

  if (!response.ok) {
    throw new Error("Failed to verify log integrity");
  }

  return await response.json();
}

// Get upload history
export async function getUploadHistory() {
  const response = await fetch(`${API_BASE_URL}/api/history`);

  if (!response.ok) {
    throw new Error("Failed to fetch upload history");
  }

  return await response.json();
}

// Reset demo database
export async function resetDemoDatabase() {
  const response = await fetch(
    `${API_BASE_URL}/api/history/reset-demo-database`,
    {
      method: "POST",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to reset demo database");
  }

  return data;
}
