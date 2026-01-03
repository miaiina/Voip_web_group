let socket = null;
let onlineUsersMap = new Map();

const socketCallbacks = {
  onUsersUpdate: null,
  onMessageReceived: null,
  onPrivateMessageReceived: null,
  onIncomingCall: null,
  onCallAnswered: null,
  onIceCandidate: null,
  onCallEnded: null,
  onConnected: null,
  onDisconnected: null,
};

function connectSocket(token) {
  if (socket && socket.connected) {
    console.log(" Socket déjà connecté");
    return;
  }

  console.log("🔌 Connexion Socket.IO...");

  socket = io(API_URL, {
    auth: { token },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  // Événements de connexion
  socket.on("connect", () => {
    console.log("Socket.IO connecté:", socket.id);
    if (socketCallbacks.onConnected) {
      socketCallbacks.onConnected();
    }
  });

  socket.on("disconnect", () => {
    console.log(" Socket.IO déconnecté");
    if (socketCallbacks.onDisconnected) {
      socketCallbacks.onDisconnected();
    }
  });

  socket.on("connect_error", (error) => {
    console.error(" Erreur Socket.IO:", error.message);
    if (
      error.message.includes("Token") ||
      error.message.includes("authentification")
    ) {
      alert("Session expirée, veuillez vous reconnecter");
      logout();
      window.location.href = "login.html";
    }
  });

  // liste des utilisateurs en ligne
  socket.on("online_users", (users) => {
    // console.log("Utilisateurs en ligne:", users);
    onlineUsersMap.clear();
    users.forEach((user) => {
      onlineUsersMap.set(user.id, user);
    });
    if (socketCallbacks.onUsersUpdate) {
      socketCallbacks.onUsersUpdate(Array.from(onlineUsersMap.values()));
    }
  });

  // nouvel utilisateur en ligne
  socket.on("user_online", (user) => {
    console.log("Utilisateur connecté:", user);
    onlineUsersMap.set(user.id, user);
    if (socketCallbacks.onUsersUpdate) {
      socketCallbacks.onUsersUpdate(Array.from(onlineUsersMap.values()));
    }
  });

  // Utilisateur hors ligne
  socket.on("user_offline", (data) => {
    console.log(" Utilisateur déconnecté:", data.id);
    onlineUsersMap.delete(data.id);
    if (socketCallbacks.onUsersUpdate) {
      socketCallbacks.onUsersUpdate(Array.from(onlineUsersMap.values()));
    }
  });

  // Reception de message de groupe
  socket.on("receive_message", (data) => {
    // console.log(" Message global reçu:", data);
    if (socketCallbacks.onMessageReceived) {
      socketCallbacks.onMessageReceived(data);
    }
  });
  //reception des message prive
  socket.on("receive_private_message", (data) => {
    console.log(" Message privé reçu:", data);
    if (socketCallbacks.onPrivateMessageReceived) {
      socketCallbacks.onPrivateMessageReceived(data);
    }
  });

  //webrtc
  //  Appel entrant
  socket.on("incoming_call", (data) => {
    console.log(" Appel entrant de:", data.fromUsername);
    if (socketCallbacks.onIncomingCall) {
      socketCallbacks.onIncomingCall(data);
    }
  });

  // Appel accepté
  socket.on("call_answered", (data) => {
    console.log("Appel accepté");
    if (socketCallbacks.onCallAnswered) {
      socketCallbacks.onCallAnswered(data);
    }
  });

  //  ICE Candidate
  socket.on("ice_candidate", (data) => {
    if (socketCallbacks.onIceCandidate) {
      socketCallbacks.onIceCandidate(data);
    }
  });

  // Appel terminé
  socket.on("call_ended", (data) => {
    console.log(" Appel terminé par l'autre utilisateur");
    if (socketCallbacks.onCallEnded) {
      socketCallbacks.onCallEnded(data);
    }
  });

  // Erreur d'appel
  socket.on("call_error", (data) => {
    console.error(" Erreur d'appel:", data.error);
    alert("Erreur d'appel: " + data.error);
  });
}

// Déconnexion Socket.IO
function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

function emitMessage(message) {
  if (!socket || !socket.connected) {
    console.error(" Socket non connecté");
    return false;
  }
  socket.emit("send_global_message", { message });
  return true;
}

// Envoyer un message privé
function emitPrivateMessage(receiverId, message) {
  if (!socket || !socket.connected) {
    console.error("Socket non connecté");
    return false;
  }

  socket.emit("send_private_message", {
    to: receiverId,
    message: message,
  });
  return true;
}

// Appeler un utilisateur
function emitCallUser(targetUserId, offer) {
  if (!socket || !socket.connected) {
    console.error("Socket non connecté");
    return false;
  }
  socket.emit("call_user", { targetUserId, offer });
  return true;
}

// Répondre à un appel
function emitAnswerCall(targetUserId, answer) {
  if (!socket || !socket.connected) {
    console.error("Socket non connecté");
    return false;
  }
  socket.emit("answer_call", { targetUserId, answer });
  return true;
}

// Envoyer ICE candidate
function emitIceCandidate(targetUserId, candidate) {
  if (!socket || !socket.connected) {
    console.error("Socket non connecté");
    return false;
  }
  socket.emit("ice_candidate", { targetUserId, candidate });
  return true;
}

// Terminer un appel
function emitEndCall(targetUserId) {
  if (!socket || !socket.connected) {
    console.error("Socket non connecté");
    return false;
  }
  socket.emit("end_call", { targetUserId });
  return true;
}

// Définir les callbacks
function setSocketCallbacks(callbacks) {
  Object.assign(socketCallbacks, callbacks);
}

function isSocketConnected() {
  return socket && socket.connected;
}

window.emitPrivateMessage = emitPrivateMessage;
