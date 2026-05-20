const messagesEl = document.getElementById("messages");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const newChatBtn = document.getElementById("newChatBtn");

const conversation = [];
let isSending = false;

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function createMessageElement(role, content, isPending = false) {
  const el = document.createElement("article");
  el.className = `msg ${role}${isPending ? " pending" : ""}`;
  el.textContent = content;
  return el;
}

function appendMessage(role, content, isPending = false) {
  const el = createMessageElement(role, content, isPending);
  messagesEl.appendChild(el);
  scrollToBottom();
  return el;
}

function setSendingState(state) {
  isSending = state;
  sendBtn.disabled = state;
  messageInput.disabled = state;
}

function autoresizeTextarea() {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 180)}px`;
}

function resetChat() {
  conversation.length = 0;
  messagesEl.innerHTML = "";
  appendMessage("assistant", "Hi — I’m your Claude-style assistant demo. Ask me anything.");
  messageInput.value = "";
  autoresizeTextarea();
  messageInput.focus();
}

async function getAssistantReply() {
  const apiMessages = [
    {
      role: "system",
      content: "You are a helpful, clear, concise assistant."
    },
    ...conversation
  ];

  const response = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai",
      messages: apiMessages,
      temperature: 0.7,
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;

  if (!content || typeof content !== "string") {
    throw new Error("No text response from API");
  }

  return content.trim();
}

async function handleSubmit(event) {
  event.preventDefault();

  if (isSending) return;

  const text = messageInput.value.trim();
  if (!text) return;

  conversation.push({ role: "user", content: text });
  appendMessage("user", text);

  messageInput.value = "";
  autoresizeTextarea();
  setSendingState(true);

  const pendingEl = appendMessage("assistant", "Thinking", true);

  try {
    const reply = await getAssistantReply();
    conversation.push({ role: "assistant", content: reply });
    pendingEl.classList.remove("pending");
    pendingEl.textContent = reply;
  } catch (error) {
    pendingEl.classList.remove("pending");
    pendingEl.textContent = `Error: ${error.message}. Please try again.`;
  } finally {
    setSendingState(false);
    messageInput.focus();
    scrollToBottom();
  }
}

messageInput.addEventListener("input", autoresizeTextarea);
messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});
chatForm.addEventListener("submit", handleSubmit);
newChatBtn.addEventListener("click", resetChat);

resetChat();
