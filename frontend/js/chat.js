const API_URL = "http://localhost:3000/api/chat";
const SOCKET_URL = "http://localhost:3000";

const messagesContainer = document.getElementById("messages-container");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const currentUserNameEl = document.getElementById("current-user-name");
const currentUserAvatarEl = document.getElementById("current-user-avatar");
const sidebarPreviewEl = document.getElementById("sidebar-preview");
const logoutBtn = document.getElementById("logout-btn");

// Verify user is logged in
const token = localStorage.getItem("token");
const storedUser = JSON.parse(localStorage.getItem("user"));

if (!token || !storedUser) {
  window.location.href = "login.html";
}

const userName = storedUser?.name || "You";
currentUserNameEl.textContent = userName;
currentUserAvatarEl.textContent = userName.charAt(0).toUpperCase();

// Initialize WebSocket connection via Socket.IO
const socket = io(SOCKET_URL, {
  auth: { token }
});

socket.on("connect", () => {
  console.log("Connected to WebSocket server:", socket.id);
});

socket.on("connect_error", (err) => {
  console.error("WebSocket connection error:", err.message);
});

// Listen for real-time messages from any user
socket.on("new_message", (msg) => {
  const isMine = msg.userId === storedUser.id;

  appendMessage({
    text: msg.message,
    sender: msg.senderName,
    type: isMine ? "sent" : "received",
    time: formatTime(msg.createdAt)
  });

  const prefix = isMine ? "You" : msg.senderName;
  sidebarPreviewEl.textContent = `${prefix}: ${msg.message}`;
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

// Fetch existing chat history on page load
async function loadMessages() {
  try {
    const response = await axios.get(`${API_URL}/messages`, getAuthHeaders());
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

// Send message to backend API (Socket.IO broadcasts it back to update the UI)
messageForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  try {
    await axios.post(
      `${API_URL}/messages`,
      { message: text },
      getAuthHeaders()
    );

    messageInput.value = "";
    messageInput.focus();
  } catch (error) {
    console.error("Failed to send message:", error);
    alert(error.response?.data?.message || "Failed to send message.");
  }
});

// Logout handler
logoutBtn.addEventListener("click", () => {
  socket.disconnect();
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
});

// Load initial history
loadMessages();