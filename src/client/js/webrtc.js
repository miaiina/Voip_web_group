let localStream = null;
let peerConnection = null;
let currentCallUserId = null;
let currentCallUsername = null;

const iceServers = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

// Callbacks WebRTC
const webrtcCallbacks = {
  onCallStarted: null,
  onCallEnded: null,
  onCallError: null,
};

// Initialiser un appel sortant
async function initiateCall(targetUserId, targetUsername) {
  try {
    console.log(" Initiation appel vers:", targetUsername);

    currentCallUserId = targetUserId;
    currentCallUsername = targetUsername;

    // Demander l'accès au micro
    console.log(" Demande accès micro...");
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
    console.log(" Micro activé");

    // Créer la connexion peer
    peerConnection = new RTCPeerConnection(iceServers);

    // Ajouter les tracks audio locaux
    localStream.getTracks().forEach((track) => {
      peerConnection.addTrack(track, localStream);
    });

    // Recevoir les tracks distants
    peerConnection.ontrack = (event) => {
      console.log("Flux audio distant reçu");
      const remoteAudio = document.getElementById("remote-audio");
      if (remoteAudio) {
        remoteAudio.srcObject = event.streams[0];
      }
    };

    // Gérer les ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("Envoi ICE candidate");
        emitIceCandidate(targetUserId, event.candidate);
      }
    };

    // Surveiller l'état de la connexion
    peerConnection.onconnectionstatechange = () => {
      console.log("État connexion:", peerConnection.connectionState);
      if (
        peerConnection.connectionState === "disconnected" ||
        peerConnection.connectionState === "failed"
      ) {
        terminateCall();
      }
    };

    // Créer l'offre
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    // Envoyer l'offre via Socket.IO
    console.log(" Envoi offre d'appel");
    emitCallUser(targetUserId, offer);

    // Notifier l'UI
    if (webrtcCallbacks.onCallStarted) {
      webrtcCallbacks.onCallStarted(targetUsername, "outgoing");
    }

    return true;
  } catch (error) {
    console.error("Erreur initiation appel:", error);
    if (webrtcCallbacks.onCallError) {
      webrtcCallbacks.onCallError(error.message);
    }
    cleanupCall();
    return false;
  }
}

// Accepter un appel entrant
async function acceptIncomingCall(fromUserId, fromUsername, offer) {
  try {
    console.log(" Acceptation appel de:", fromUsername);

    currentCallUserId = fromUserId;
    currentCallUsername = fromUsername;

    // Demander l'accès au micro
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
    console.log("Micro activé");

    // Créer la connexion peer
    peerConnection = new RTCPeerConnection(iceServers);

    // Ajouter les tracks audio locaux
    localStream.getTracks().forEach((track) => {
      peerConnection.addTrack(track, localStream);
    });

    // Recevoir les tracks distants
    peerConnection.ontrack = (event) => {
      console.log(" Flux audio distant reçu");
      const remoteAudio = document.getElementById("remote-audio");
      if (remoteAudio) {
        remoteAudio.srcObject = event.streams[0];
      }
    };

    // Gérer les ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        emitIceCandidate(fromUserId, event.candidate);
      }
    };

    // Surveiller l'état de la connexion
    peerConnection.onconnectionstatechange = () => {
      console.log(" État connexion:", peerConnection.connectionState);
      if (
        peerConnection.connectionState === "disconnected" ||
        peerConnection.connectionState === "failed"
      ) {
        terminateCall();
      }
    };

    // Définir l'offre distante
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

    // Créer la réponse
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    // Envoyer la réponse via Socket.IO
    console.log(" Envoi réponse d'appel");
    emitAnswerCall(fromUserId, answer);

    // Notifier l'UI
    if (webrtcCallbacks.onCallStarted) {
      webrtcCallbacks.onCallStarted(fromUsername, "incoming");
    }

    return true;
  } catch (error) {
    console.error(" Erreur acceptation appel:", error);
    if (webrtcCallbacks.onCallError) {
      webrtcCallbacks.onCallError(error.message);
    }
    cleanupCall();
    return false;
  }
}

// Gérer la réponse d'appel
async function handleCallAnswer(answer) {
  try {
    console.log(" Réponse d'appel reçue");
    await peerConnection.setRemoteDescription(
      new RTCSessionDescription(answer)
    );

    // Mise à jour du statut
    if (webrtcCallbacks.onCallStarted) {
      webrtcCallbacks.onCallStarted(currentCallUsername, "connected");
    }
  } catch (error) {
    console.error(" Erreur traitement réponse:", error);
  }
}

// Ajouter un ICE candidate
async function handleIceCandidate(candidate) {
  try {
    if (peerConnection && peerConnection.remoteDescription) {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    }
  } catch (error) {
    console.error(" Erreur ajout ICE candidate:", error);
  }
}

// Terminer l'appel
function terminateCall() {
  console.log(" Terminaison appel");

  // Envoyer la notification de fin d'appel
  if (currentCallUserId) {
    emitEndCall(currentCallUserId);
  }

  cleanupCall();

  // Notifier l'UI
  if (webrtcCallbacks.onCallEnded) {
    webrtcCallbacks.onCallEnded();
  }
}

// Nettoyer les ressources WebRTC
function cleanupCall() {
  console.log(" Nettoyage WebRTC");

  // Fermer la connexion peer
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }

  // Arrêter le stream local
  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
    localStream = null;
  }

  // Réinitialiser les variables
  currentCallUserId = null;
  currentCallUsername = null;

  // Nettoyer l'audio distant
  const remoteAudio = document.getElementById("remote-audio");
  if (remoteAudio) {
    remoteAudio.srcObject = null;
  }
}

// Définir les callbacks
function setWebRTCCallbacks(callbacks) {
  Object.assign(webrtcCallbacks, callbacks);
}

// Vérifier si un appel est en cours
function isCallActive() {
  return peerConnection !== null;
}
