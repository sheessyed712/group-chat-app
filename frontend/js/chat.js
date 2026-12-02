const API_BASE = "http://localhost:3000/api";
const SOCKET_URL = "http://localhost:3000";

const messagesContainer = document.getElementById("messages-container");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const currentUserNameEl = document.getElementById("current-user-name");
const currentUserEmailEl = document.getElementById("current-user-email");
const currentUserAvatarEl = document.getElementById("current-user-avatar");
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

// Check authentication
const token = localStorage.getItem("token");
const storedUser = JSON.parse(localStorage.getItem("user"));

if (!token || !storedUser) {
  window.location.href = "login.html";
}

currentUserNameEl.textContent = storedUser.name;
currentUserEmailEl.textContent = storedUser.email;
currentUserAvatarEl.textContent = storedUser.name.charAt(0).toUpperCase();

// Track active private room ID (null = General Group Chat)
let currentRoomId = null;

// Connect to Socket.IO
const socket = io(SOCKET_URL, {
  auth: { token }
});

socket.on("connect", () => {
  console.log("Connected to Socket.IO:", socket.id);
});

// Listen for incoming messages from the server
socket.on("new_message", (msg) => {
  // Only render messages belonging to the currently active room or general chat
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
  return {
    headers: {
      Authorization: token
    }
  };
}

function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function formatTime(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function appendMessage({ text, sender, type, time }) {
  const msgDiv = document.createElement("div");
  msgDiv.className = `message ${type}`;

  if (type === "received" && sender) {
    const senderSpan = document.createElement("span");
    senderSpan.className = "sender-name";
    senderSpan.textContent = sender;
    msgDiv.appendChild(senderSpan);
  }

  const textP = document.createElement("p");
  textP.className = "message-text";
  textP.textContent = text;

  const timeSpan = document.createElement("span");
  timeSpan.className = "timestamp";
  timeSpan.textContent = time;

  msgDiv.appendChild(textP);
  msgDiv.appendChild(timeSpan);

  messagesContainer.appendChild(msgDiv);
  scrollToBottom();
}

// Generate a deterministic, unique room ID from two user emails
function createUniqueRoomId(email1, email2) {
  const sortedEmails = [email1.trim().toLowerCase(), email2.trim().toLowerCase()].sort();
  return `${sortedEmails[0]}_${sortedEmails[1]}`;
}

function setActiveChatItem(element) {
  document.querySelectorAll(".group-item").forEach((el) => el.classList.remove("active"));
  element.classList.add("active");
}

// Dynamically leave previous room and join new room
function joinPrivateRoom(targetEmail, displayName) {
  const newRoomId = createUniqueRoomId(storedUser.email, targetEmail);

  // Leave old room if currently in one
  if (currentRoomId && currentRoomId !== newRoomId) {
    socket.emit("leave_room", currentRoomId);
  }

  currentRoomId = newRoomId;

  // Join the new private room on the server
  socket.emit("join_room", currentRoomId);

  // Update chat header
  activeChatNameEl.textContent = displayName || targetEmail;
  activeChatAvatarEl.textContent = (displayName || targetEmail).charAt(0).toUpperCase();
  activeChatSubtitleEl.textContent = `Room: ${currentRoomId}`;

  // Clear message container for the private conversation
  messagesContainer.innerHTML = `<div class="date-divider"><span>Private chat with ${displayName || targetEmail}</span></div>`;

  // Add or highlight item in sidebar
  let existingItem = document.querySelector(`[data-room-id="${currentRoomId}"]`);
  if (!existingItem) {
    existingItem = document.createElement("li");
    existingItem.className = "group-item";
    existingItem.dataset.roomId = currentRoomId;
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

// Handle email search box submission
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
    // Verify the searched email exists in the database
    const response = await axios.get(`${API_BASE}/auth/users`, getAuthHeaders());
    const users = response.data.users || [];
    const matchedUser = users.find((u) => u.email.toLowerCase() === targetEmail);

    if (!matchedUser) {
      searchErrorEl.textContent = "No registered user found with that email.";
      return;
    }

    joinPrivateRoom(matchedUser.email, matchedUser.name);
    searchEmailInput.value = "";
  } catch (error) {
    console.error("User lookup failed:", error);
    searchErrorEl.textContent = "Error searching user. Please try again.";
  }
});

// Switch back to General Group Chat (leaves any active private room)
generalChatItem.addEventListener("click", () => {
  if (currentRoomId) {
    socket.emit("leave_room", currentRoomId);
    currentRoomId = null;
  }

  setActiveChatItem(generalChatItem);
  activeChatNameEl.textContent = "General Chat";
  activeChatAvatarEl.textContent = "#";
  activeChatSubtitleEl.textContent = "Public group room";
  loadGroupMessages();
});

// Load General Chat messages from database
async function loadGroupMessages() {
  try {
    const response = await axios.get(`${API_BASE}/chat/messages`, getAuthHeaders());
    const messages = response.data.messages || [];

    messagesContainer.innerHTML = `<div class="date-divider"><span>Today</span></div>`;

    messages.forEach((msg) => {
      const isMine = msg.userId === storedUser.id;
      appendMessage({
        text: msg.message,
        sender: msg.senderName,
        type: isMine ? "sent" : "received",
        time: formatTime(msg.createdAt)
      });
    });

    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      const prefix = lastMsg.userId === storedUser.id ? "You" : lastMsg.senderName;
      sidebarPreviewEl.textContent = `${prefix}: ${lastMsg.message}`;
    }
  } catch (error) {
    console.error("Error loading messages:", error);
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "login.html";
    }
  }
}

// Send message to either the joined private room or General Chat
messageForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  if (currentRoomId) {
    // Emit message to specific private room ID
    socket.emit("new_message", {
      roomId: currentRoomId,
      message: text
    });
    messageInput.value = "";
    messageInput.focus();
  } else {
    // Save to General Chat database
    try {
      await axios.post(
        `${API_BASE}/chat/messages`,
        { message: text },
        getAuthHeaders()
      );
      messageInput.value = "";
      messageInput.focus();
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  }
});

// Logout handler
logoutBtn.addEventListener("click", () => {
  if (currentRoomId) {
    socket.emit("leave_room", currentRoomId);
  }
  socket.disconnect();
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
});

// Initial load
loadGroupMessages();