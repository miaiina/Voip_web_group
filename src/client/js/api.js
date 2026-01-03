let authToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
let currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || "null");

async function apiRequest(endpoint, options = {}) {
  const config = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  if (authToken && !options.skipAuth) {
    config.headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Erreur HTTP ${response.status}`);
  }
  return data;
}

async function register(username, email, phone, password) {
  const data = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, email, phone, password }),
    skipAuth: true,
  });
  // Sauvegarder le token et l'utilisateur
  authToken = data.token;
  currentUser = data.user;
  localStorage.setItem(STORAGE_KEYS.TOKEN, authToken);
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));

  return data;
}

async function login(identifier, password) {
  const data = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
    skipAuth: true,
  });

  // Sauvegarder le token et l'utilisateur
  authToken = data.token;
  currentUser = data.user;
  localStorage.setItem(STORAGE_KEYS.TOKEN, authToken);
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));

  return data;
}

async function getCurrentUser() {
  return await apiRequest("/api/users/me");
}

async function getOnlineUsers() {
  return await apiRequest("/api/users/online");
}

function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
}
function isAuthenticated() {
  return !!authToken;
}
function getToken() {
  return authToken;
}
// Récupérer l'utilisateur actuel
function getStoredUser() {
  return currentUser;
}

async function getMessages(receiverId = null) {
  const url = receiverId
    ? `/api/messages?receiverId=${receiverId}`
    : `/api/messages`;
  return await apiRequest(url);
}
