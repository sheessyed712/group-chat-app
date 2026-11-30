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

// 1. Connect to Socket.IO server at localhost:3000
const socket = io(SOCKET_URL, {
  auth: { token }
});

socket.on("connect", () => {
  console.log("Connected to Socket.IO server:", socket.id);
});

socket.on("connect_error", (err) => {
  console.error("Socket.IO connection error:", err.message);
});

// 2. Receive live messages pushed from the server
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

// Fetch stored messages on initial load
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

// 3. Emit message via Socket.IO (and persist via REST API)
messageForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  try {
    // Save to DB via API (which also triggers io.emit("new_message") on the backend)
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

// Disconnect socket cleanly on logout
logoutBtn.addEventListener("click", () => {
  socket.disconnect();
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
});

loadMessages();