let currentUserData = null;
let currentChat = null;
let callTimer = null;
let callStartTime = null;

document.addEventListener("DOMContentLoaded", async () => {
  console.log(" Initialisation du chat...");

  if (!isAuthenticated()) {
    window.location.href = "login.html";
    return;
  }

  try {
    const userData = await getCurrentUser();
    currentUserData = userData.user;

    document.getElementById("current-user-name").textContent =
      currentUserData.username;

    connectSocket(getToken());

    // Configurer les callbacks Socket.IO
    setSocketCallbacks({
      onUsersUpdate: handleUsersUpdate,
      onMessageReceived: handleMessageReceived,
      onPrivateMessageReceived: handlePrivateMessageReceived,
      onIncomingCall: handleIncomingCall,
      onCallAnswered: handleCallAnswered,
      onIceCandidate: handleIceCandidate,
      onCallEnded: handleCallEnded,
      onConnected: handleSocketConnected,
      onDisconnected: handleSocketDisconnected,
    });

    // Configurer les callbacks WebRTC
    setWebRTCCallbacks({
      onCallStarted: handleCallStarted,
      onCallEnded: handleCallEndedUI,
      onCallError: handleCallError,
    });

    // Configurer les événements UI
    setupUIEvents();

    await loadGlobalChat();
  } catch (error) {
    console.error("Erreur initialisation:", error);
    alert("Erreur de connexion, veuillez vous reconnecter");
    logout();
    window.location.href = "login.html";
  }
});

// Configuration des événements UI
function setupUIEvents() {
  document.getElementById("logout-btn").addEventListener("click", handleLogout);

  // Envoi de message
  document
    .getElementById("message-form")
    .addEventListener("submit", handleSendMessage);

  // Fin d'appel
  document.getElementById("end-call-btn").addEventListener("click", () => {
    terminateCall();
  });
  //bouton chat de groupe
  const globalChatBtn = document.getElementById("global-chat-btn");
  if (globalChatBtn) {
    globalChatBtn.addEventListener("click", loadGlobalChat);
  }

  const toggleBtn = document.getElementById("toggle-sidebar");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      document.querySelector(".sidebar").classList.toggle("open");
    });
  }
}

function handleSocketConnected() {
  console.log(" Socket connecté");
  document.querySelector(".status-indicator").textContent = "En ligne";
}

function handleSocketDisconnected() {
  console.log("Socket déconnecté");
  document.querySelector(".status-indicator").textContent = "Hors ligne";
}

function handleUsersUpdate(users) {
  const usersList = document.getElementById("users-list");
  const onlineCount = document.getElementById("online-count");

  // Filtrer l'utilisateur actuel
  const otherUsers = users.filter((user) => user.id !== currentUserData.id);

  onlineCount.textContent = otherUsers.length;

  if (otherUsers.length === 0) {
    usersList.innerHTML =
      '<p class="loading">Aucun autre utilisateur en ligne</p>';
    return;
  }

  usersList.innerHTML = otherUsers
    .map(
      (user) => `
      <div class="user-item">
        <div class="user-item-info">
          <div class="user-item-avatar">👤</div>
          <strong>${escapeHtml(user.username)}</strong>
        </div>
        <div class="user-actions">
          <button class="btn-message" onclick="openPrivateChat(${
            user.id
          }, '${escapeHtml(user.username)}')">
            💬
          </button>
          <button class="btn-call" onclick="startCall(${user.id}, '${escapeHtml(
        user.username
      )}')">
            📞
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

function handleMessageReceived(data) {
  if (currentChat === null) {
    displayMessage(data);
  }
}

function handlePrivateMessageReceived(data) {
  if (
    currentChat &&
    (currentChat.userId === data.userId ||
      currentChat.userId === data.receiverId)
  ) {
    displayMessage(data);
  }
}

function displayMessage(data) {
  const messagesContainer = document.getElementById("messages-container");

  // Supprimer le message de bienvenue
  const welcomeMsg = messagesContainer.querySelector(".welcome-message");
  if (welcomeMsg) {
    welcomeMsg.remove();
  }

  // Vérifier si c'est notre propre message
  const isOwnMessage = data.userId === currentUserData.id;

  // Créer l'élément message
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${isOwnMessage ? "own" : ""}`;

  const time = new Date(data.timestamp).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  messageDiv.innerHTML = `
    <div class="message-header">
      <span class="message-author">${escapeHtml(data.username)}</span>
      <span class="message-time">${time}</span>
    </div>
    <div class="message-content">${escapeHtml(data.message)}</div>
  `;

  messagesContainer.appendChild(messageDiv);

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

//chargement des message
async function loadGlobalChat() {
  currentChat = null;
  document.getElementById("chat-title").textContent = "💬 Message de groupe";
  document.getElementById("messages-container").innerHTML = "";

  try {
    const data = await getMessages();
    if (data && data.messages) {
      data.messages.forEach((msg) => {
        displayMessage({
          userId: msg.sender_id,
          username: msg.sender_name,
          message: msg.message,
          timestamp: msg.created_at,
        });
      });
    }
  } catch (error) {
    console.error("Erreur chargement messages:", error);
  }
}

async function openPrivateChat(userId, username) {
  currentChat = { userId, username };
  document.getElementById("chat-title").textContent = `💬  ${username}`;
  document.getElementById("messages-container").innerHTML = "";

  try {
    const data = await getMessages(userId);
    if (data && data.messages) {
      data.messages.forEach((msg) => {
        displayMessage({
          userId: msg.sender_id,
          username: msg.sender_name,
          message: msg.message,
          timestamp: msg.created_at,
        });
      });
    }
  } catch (error) {
    console.error("Erreur chargement messages privés:", error);
  }
}

// messagerie

function handleSendMessage(e) {
  e.preventDefault();

  const input = document.getElementById("message-input");
  const message = input.value.trim();

  if (!message) return;

  if (!isSocketConnected()) {
    alert("Vous n'êtes pas connecté au serveur");
    return;
  }

  let success;
  if (currentChat === null) {
    // Message global
    success = emitMessage(message);
  } else {
    // Message privé
    success = emitPrivateMessage(currentChat.userId, message);
  }

  if (success) {
    input.value = "";
  } else {
    alert("Erreur d'envoi du message");
  }
}

// appel

function startCall(userId, username) {
  if (isCallActive()) {
    alert("Vous êtes déjà en communication");
    return;
  }

  initiateCall(userId, username);
}

function handleIncomingCall(data) {
  if (isCallActive()) {
    console.log("Appel ignoré, déjà en communication");
    return;
  }

  const accept = confirm(
    `📞 Appel entrant de ${data.fromUsername}. Accepter ?`
  );

  if (accept) {
    acceptIncomingCall(data.from, data.fromUsername, data.offer);
  }
}

function handleCallAnswered(data) {
  handleCallAnswer(data.answer);
}

function handleCallStarted(username, type) {
  const callPanel = document.getElementById("call-panel");
  const callUserName = document.getElementById("call-user-name");
  const callStatus = document.getElementById("call-status");

  callUserName.textContent = username;

  if (type === "outgoing") {
    callStatus.textContent = "Appel en cours...";
  } else if (type === "incoming") {
    callStatus.textContent = "Appel accepté";
    startCallTimer();
  } else if (type === "connected") {
    callStatus.textContent = "✅ En communication";
    startCallTimer();
  }

  callPanel.classList.add("active");
}

function handleCallEndedUI() {
  const callPanel = document.getElementById("call-panel");
  callPanel.classList.remove("active");
  stopCallTimer();
}

function handleCallEnded() {
  cleanupCall();
  handleCallEndedUI();
  alert("📞 Appel terminé par l'autre utilisateur");
}

function handleCallError(error) {
  alert("Erreur d'appel: " + error);
  cleanupCall();
  handleCallEndedUI();
}

// timer d'appel

function startCallTimer() {
  callStartTime = Date.now();
  updateCallTimer();
  callTimer = setInterval(updateCallTimer, 1000);
}

function updateCallTimer() {
  const timerDiv = document.getElementById("call-timer");
  if (!timerDiv || !callStartTime) return;

  const elapsed = Math.floor((Date.now() - callStartTime) / 1000);
  const minutes = Math.floor(elapsed / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (elapsed % 60).toString().padStart(2, "0");

  timerDiv.textContent = `${minutes}:${seconds}`;
}

function stopCallTimer() {
  if (callTimer) {
    clearInterval(callTimer);
    callTimer = null;
  }
  callStartTime = null;
  const timerDiv = document.getElementById("call-timer");
  if (timerDiv) {
    timerDiv.textContent = "00:00";
  }
}

function handleLogout() {
  if (confirm("Voulez-vous vraiment vous déconnecter ?")) {
    // Terminer l'appel si en cours
    if (isCallActive()) {
      terminateCall();
    }

    // Déconnecter Socket.IO
    disconnectSocket();

    // Déconnexion
    logout();

    // Redirection
    window.location.href = "login.html";
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

window.startCall = startCall;
window.openPrivateChat = openPrivateChat;
