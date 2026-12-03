const API_BASE = "http://localhost:3000/api";
const SOCKET_URL = "http://localhost:3000";

const messagesContainer = document.getElementById("messages-container");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const currentUserNameEl = document.getElementById("current-user-name");
const currentUserEmailEl = document.getElementById("current-user-email");
const currentUserAvatarEl = document.getElementById("current-user-avatar");
const createGroupForm = document.getElementById("create-group-form");
const groupNameInput = document.getElementById("group-name-input");
const groupMembersInput = document.getElementById("group-members-input");
const searchUserForm = document.getElementById("search-user-form");
const searchEmailInput = document.getElementById("search-email-input");
const searchErrorEl = document.getElementById("search-error");
const chatListEl = document.getElementById("chat-list");
const generalChatItem = document.getElementById("general-chat-item");
const sidebarPreviewEl = document.getElementById("sidebar-preview");
const activeChatNameEl = document.getElementById("active-chat-name");
const activeChatAvatarEl = document.getElementById("active-chat-avatar");
const activeChatSubtitleEl = document.getElementById("active-chat-subtitle");
const logoutBtn = document.getElementById("logout-btn");

const token = localStorage.getItem("token");
const storedUser = JSON.parse(localStorage.getItem("user"));

if (!token || !storedUser) {
  window.location.href = "login.html";
}

const attachBtn = document.getElementById("attach-btn");
const mediaInput = document.getElementById("media-input");

attachBtn.addEventListener("click", () => mediaInput.click());
mediaInput.addEventListener("change", () => {
  if (mediaInput.files.length > 0) {
    messageInput.placeholder = `Selected: ${mediaInput.files[0].name}`;
  }
});

currentUserNameEl.textContent = storedUser.name;
currentUserEmailEl.textContent = storedUser.email;
currentUserAvatarEl.textContent = storedUser.name.charAt(0).toUpperCase();

let currentRoomId = null;
let currentGroupId = null;

const socket = io(SOCKET_URL, {
  auth: { token }
});

socket.on("connect", () => {
  console.log("Connected to Socket.IO:", socket.id);
  // Rejoin active room automatically on reconnect
  if (currentRoomId) {
    socket.emit("join_room", currentRoomId);
  }
});

// Refresh group list when a new group is created
socket.on("group_created", () => {
  loadUserGroups();
});

// Receive live messages for General Chat, Group Chat, or Private Chat
socket.on("new_message", (msg) => {
  if (msg.roomId && msg.roomId !== currentRoomId) return;
  if (!msg.roomId && currentRoomId !== null) return;

  const isMine = msg.userId === storedUser.id;
  appendMessage({
    text: msg.message,
    sender: msg.senderName,
    type: isMine ? "sent" : "received",
    time: formatTime(msg.createdAt)
  });

  if (!msg.roomId) {
    const prefix = isMine ? "You" : msg.senderName;
    sidebarPreviewEl.textContent = `${prefix}: ${msg.message}`;
  }
});

function getAuthHeaders() {
  return { headers: { Authorization: token } };
}

function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function formatTime(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function appendMessage({ text, mediaUrl, mediaType, sender, type, time }) {
  const msgDiv = document.createElement("div");
  msgDiv.className = `message ${type}`;

  if (type === "received" && sender) {
    const senderSpan = document.createElement("span");
    senderSpan.className = "sender-name";
    senderSpan.textContent = sender;
    msgDiv.appendChild(senderSpan);
  }

  if (mediaUrl) {
    if (mediaType && mediaType.startsWith("image/")) {
      const img = document.createElement("img");
      img.src = mediaUrl;
      img.alt = text || "Shared image";
      img.className = "chat-media-img";
      msgDiv.appendChild(img);
    } else if (mediaType && mediaType.startsWith("video/")) {
      const video = document.createElement("video");
      video.src = mediaUrl;
      video.controls = true;
      video.className = "chat-media-video";
      msgDiv.appendChild(video);
    } else {
      const link = document.createElement("a");
      link.href = mediaUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "chat-media-file";
      link.textContent = `📄 ${text || "Download File"}`;
      msgDiv.appendChild(link);
    }
  }

  if (text && (!mediaUrl || !mediaType || mediaType.startsWith("image/") || mediaType.startsWith("video/"))) {
    const textP = document.createElement("p");
    textP.className = "message-text";
    textP.textContent = text;
    msgDiv.appendChild(textP);
  }

  const timeSpan = document.createElement("span");
  timeSpan.className = "timestamp";
  timeSpan.textContent = time;
  msgDiv.appendChild(timeSpan);

  messagesContainer.appendChild(msgDiv);
  scrollToBottom();
}


function setActiveChatItem(element) {
  document.querySelectorAll(".group-item").forEach((el) => el.classList.remove("active"));
  if (element) element.classList.add("active");
}

function switchRoom(newRoomId, groupId = null) {
  if (currentRoomId && currentRoomId !== newRoomId) {
    socket.emit("leave_room", currentRoomId);
  }
  currentRoomId = newRoomId;
  currentGroupId = groupId;

  if (currentRoomId) {
    socket.emit("join_room", currentRoomId, (ack) => {
      if (ack?.status !== "ok") console.error("Failed to join room:", ack);
    });
  }
}

// Open a Group Chat & load its saved history
async function openGroupChat(group, listItemEl) {
  const roomId = `group_${group.id}`;
  switchRoom(roomId, group.id);
  setActiveChatItem(listItemEl);

  activeChatNameEl.textContent = group.name;
  activeChatAvatarEl.textContent = group.name.charAt(0).toUpperCase();
  activeChatSubtitleEl.textContent = "Group Chat";

  try {
    const res = await axios.get(`${API_BASE}/groups/${group.id}/messages`, getAuthHeaders());
    const messages = res.data.messages || [];

    messagesContainer.innerHTML = `<div class="date-divider"><span>${group.name}</span></div>`;
    messages.forEach((msg) => {
      appendMessage({
        text: msg.message,
        sender: msg.senderName,
        type: msg.userId === storedUser.id ? "sent" : "received",
        time: formatTime(msg.createdAt)
      });
    });
  } catch (error) {
    console.error("Failed to load group messages:", error);
  }
}

// Fetch user's groups and render them in the sidebar
async function loadUserGroups() {
  try {
    const res = await axios.get(`${API_BASE}/groups`, getAuthHeaders());
    const groups = res.data.groups || [];

    document.querySelectorAll("[data-group-id]").forEach((el) => el.remove());

    groups.forEach((group) => {
      const li = document.createElement("li");
      li.className = "group-item";
      li.dataset.groupId = group.id;
      if (currentGroupId === group.id) li.classList.add("active");

      li.innerHTML = `
        <div class="group-avatar">${group.name.charAt(0).toUpperCase()}</div>
        <div class="group-info">
          <span class="group-name">${group.name}</span>
          <span class="group-preview">Group room</span>
        </div>
      `;
      li.addEventListener("click", () => openGroupChat(group, li));
      chatListEl.appendChild(li);
    });
  } catch (error) {
    console.error("Error loading groups:", error);
  }
}

// Create Group Form Handler
createGroupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = groupNameInput.value.trim();
  const rawEmails = groupMembersInput.value.trim();
  if (!name) return;

  const memberEmails = rawEmails
    ? rawEmails.split(",").map((email) => email.trim()).filter(Boolean)
    : [];

  try {
    await axios.post(
      `${API_BASE}/groups`,
      { name, memberEmails },
      getAuthHeaders()
    );
    groupNameInput.value = "";
    groupMembersInput.value = "";
    await loadUserGroups();
  } catch (error) {
    console.error("Create group error:", error);
    alert(error.response?.data?.message || "Failed to create group.");
  }
});

// Deterministic 1-to-1 Room ID
function createUniqueRoomId(email1, email2) {
  const sorted = [email1.trim().toLowerCase(), email2.trim().toLowerCase()].sort();
  return `${sorted[0]}_${sorted[1]}`;
}

function joinPrivateRoom(targetEmail, displayName) {
  const newRoomId = createUniqueRoomId(storedUser.email, targetEmail);
  switchRoom(newRoomId, null);

  activeChatNameEl.textContent = displayName || targetEmail;
  activeChatAvatarEl.textContent = (displayName || targetEmail).charAt(0).toUpperCase();
  activeChatSubtitleEl.textContent = `Private Room`;
  messagesContainer.innerHTML = `<div class="date-divider"><span>Private chat with ${displayName || targetEmail}</span></div>`;

  let existingItem = document.querySelector(`[data-room-id="${newRoomId}"]`);
  if (!existingItem) {
    existingItem = document.createElement("li");
    existingItem.className = "group-item";
    existingItem.dataset.roomId = newRoomId;
    existingItem.innerHTML = `
      <div class="group-avatar">${(displayName || targetEmail).charAt(0).toUpperCase()}</div>
      <div class="group-info">
        <span class="group-name">${displayName || targetEmail}</span>
        <span class="group-preview">${targetEmail}</span>
      </div>
    `;
    existingItem.addEventListener("click", () => {
      joinPrivateRoom(targetEmail, displayName);
      setActiveChatItem(existingItem);
    });
    chatListEl.appendChild(existingItem);
  }
  setActiveChatItem(existingItem);
}

// 1-to-1 Email Search Form
searchUserForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  searchErrorEl.textContent = "";

  const targetEmail = searchEmailInput.value.trim().toLowerCase();
  if (!targetEmail) return;

  if (targetEmail === storedUser.email.toLowerCase()) {
    searchErrorEl.textContent = "You cannot start a private chat with yourself.";
    return;
  }

  try {
    const response = await axios.get(`${API_BASE}/auth/verify-email`, {
      params: { email: targetEmail },
      ...getAuthHeaders()
    });
    const verifiedUser = response.data.user;
    joinPrivateRoom(verifiedUser.email, verifiedUser.name);
    searchEmailInput.value = "";
  } catch (error) {
    searchErrorEl.textContent =
      error.response?.data?.message || "No registered user found with that email.";
  }
});

// General Chat Tab
generalChatItem.addEventListener("click", () => {
  switchRoom(null, null);
  setActiveChatItem(generalChatItem);
  activeChatNameEl.textContent = "General Chat";
  activeChatAvatarEl.textContent = "#";
  activeChatSubtitleEl.textContent = "Public group room";
  loadGeneralMessages();
});

async function loadGeneralMessages() {
  try {
    const response = await axios.get(`${API_BASE}/chat/messages`, getAuthHeaders());
    const messages = response.data.messages || [];

    messagesContainer.innerHTML = `<div class="date-divider"><span>Today</span></div>`;
    messages.forEach((msg) => {
      appendMessage({
        text: msg.message,
        sender: msg.senderName,
        type: msg.userId === storedUser.id ? "sent" : "received",
        time: formatTime(msg.createdAt)
      });
    });

    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      const prefix = lastMsg.userId === storedUser.id ? "You" : lastMsg.senderName;
      sidebarPreviewEl.textContent = `${prefix}: ${lastMsg.message}`;
    }
  } catch (error) {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "login.html";
    }
  }
}

// Unified Send Message Handler
messageForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  const selectedFile = mediaInput.files[0];

  if (!text && !selectedFile) return;

  // 1. Handle Media File Upload to S3
  if (selectedFile) {
    const formData = new FormData();
    formData.append("media", selectedFile);
    if (text) formData.append("caption", text);
    if (currentRoomId) formData.append("roomId", currentRoomId);
    if (currentGroupId) formData.append("groupId", currentGroupId);

    try {
      await axios.post(`${API_BASE}/chat/upload`, formData, {
        headers: {
          Authorization: token,
          "Content-Type": "multipart/form-data"
        }
      });

      mediaInput.value = "";
      messageInput.value = "";
      messageInput.placeholder = "Type a message...";
    } catch (error) {
      console.error("Media upload failed:", error);
      alert(error.response?.data?.message || "Failed to upload media.");
    }
    return;
  }

  // 2. Existing Text-Only Message Logic
  if (currentRoomId) {
    socket.emit(
      "send_room_message",
      { roomId: currentRoomId, groupId: currentGroupId, message: text },
      (ack) => {
        if (ack?.status === "ok") {
          messageInput.value = "";
          messageInput.focus();
        }
      }
    );
  } else {
    try {
      await axios.post(`${API_BASE}/chat/messages`, { message: text }, getAuthHeaders());
      messageInput.value = "";
      messageInput.focus();
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  }
});

logoutBtn.addEventListener("click", () => {
  if (currentRoomId) socket.emit("leave_room", currentRoomId);
  socket.disconnect();
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
});


const aiSuggestionsBar = document.getElementById("ai-suggestions-bar");
let typingDebounceTimer = null;

function clearAiSuggestions() {
  aiSuggestionsBar.innerHTML = "";
}

// Render predictive word/phrase pills (appends to current input text)
function renderPredictiveChips(suggestions) {
  clearAiSuggestions();
  suggestions.forEach((phrase) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ai-chip";
    btn.textContent = `+ ${phrase}`;
    btn.addEventListener("click", () => {
      const current = messageInput.value.trimEnd();
      messageInput.value = current ? `${current} ${phrase} ` : `${phrase} `;
      messageInput.focus();
      clearAiSuggestions();
    });
    aiSuggestionsBar.appendChild(btn);
  });
}

// Render smart-reply quick-select buttons (sends immediately on click)
function renderSmartReplyChips(replies) {
  clearAiSuggestions();
  replies.forEach((replyText) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ai-chip smart-reply";
    btn.textContent = replyText;
    btn.addEventListener("click", () => {
      messageInput.value = replyText;
      clearAiSuggestions();
      messageForm.dispatchEvent(new Event("submit"));
    });
    aiSuggestionsBar.appendChild(btn);
  });
}


messageInput.addEventListener("input", () => {
  clearTimeout(typingDebounceTimer);
  const text = messageInput.value;

  if (text.trim().length < 3) {
    clearAiSuggestions();
    return;
  }

  typingDebounceTimer = setTimeout(async () => {
    try {
      const res = await axios.post(
        `${API_BASE}/ai/predict`,
        { text },
        getAuthHeaders()
      );
      if (messageInput.value === text && res.data.suggestions?.length > 0) {
        renderPredictiveChips(res.data.suggestions);
      }
    } catch (err) {
      console.error("Predict error:", err);
    }
  }, 500);
});


// Fetch AI smart replies when receiving a text message from someone else
if (!isMine && msg.message && !msg.mediaUrl) {
  axios
    .post(
      `${API_BASE}/ai/smart-replies`,
      { incomingMessage: msg.message },
      getAuthHeaders()
    )
    .then((res) => {
      if (res.data.replies?.length > 0) {
        renderSmartReplyChips(res.data.replies);
      }
    })
    .catch((err) => console.error("Smart reply error:", err));
}




// Initial load
loadGeneralMessages();
loadUserGroups();