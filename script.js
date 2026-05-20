// ---------- Claude style chatbot with API key prompt on send ----------
  // Storage keys
  const STORAGE = {
    USER: 'claude_user_profile',
    API_KEY: 'claude_openai_key',
    CHATS: 'claude_chats_array',
    ACTIVE_CHAT: 'claude_active_chat_id'
  };

  // State
  let currentUser = null;            // {name, email, avatarLetter}
  let openaiApiKey = localStorage.getItem(STORAGE.API_KEY) || null;
  let chats = [];
  let activeChatId = null;

  // DOM elements
  const messagesDiv = document.getElementById('messagesContainer');
  const historyListEl = document.getElementById('historyList');
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendMessageBtn');
  const newChatBtn = document.getElementById('newChatSidebar');
  const sidebarUserName = document.getElementById('sidebarUserName');
  const sidebarUserEmail = document.getElementById('sidebarUserEmail');
  const userIconDisplay = document.getElementById('userIconDisplay');
  const logoutSidebarBtn = document.getElementById('globalLogoutBtn');
  const apiStatusBadge = document.getElementById('apiStatusBadge');

  // Helper
  function generateId() {
    return Date.now() + '-' + Math.random().toString(36).substring(2, 10);
  }

  function saveState() {
    if (currentUser) localStorage.setItem(STORAGE.USER, JSON.stringify(currentUser));
    if (openaiApiKey) localStorage.setItem(STORAGE.API_KEY, openaiApiKey);
    else localStorage.removeItem(STORAGE.API_KEY);
    localStorage.setItem(STORAGE.CHATS, JSON.stringify(chats));
    if (activeChatId) localStorage.setItem(STORAGE.ACTIVE_CHAT, activeChatId);
    updateApiBadgeUI();
  }

  function loadState() {
    const storedUser = localStorage.getItem(STORAGE.USER);
    const storedChats = localStorage.getItem(STORAGE.CHATS);
    const storedActive = localStorage.getItem(STORAGE.ACTIVE_CHAT);
    if (storedUser) currentUser = JSON.parse(storedUser);
    if (storedChats) chats = JSON.parse(storedChats);
    if (storedActive && chats.find(c => c.id === storedActive)) activeChatId = storedActive;
    else if (chats.length > 0) activeChatId = chats[0].id;
    else activeChatId = null;
    if (!currentUser) {
      // first time visitor: show lightweight login modal but we keep gentle
      currentUser = { name: "Explorer", email: "local@claude", avatarLetter: "E" };
      localStorage.setItem(STORAGE.USER, JSON.stringify(currentUser));
    }
    updateSidebarUser();
  }

  function updateSidebarUser() {
    if (currentUser) {
      sidebarUserName.innerText = currentUser.name;
      sidebarUserEmail.innerText = currentUser.email;
      userIconDisplay.innerText = currentUser.avatarLetter || currentUser.name.charAt(0).toUpperCase();
    } else {
      sidebarUserName.innerText = "Guest";
      sidebarUserEmail.innerText = "Not logged";
      userIconDisplay.innerText = "?";
    }
  }

  function updateApiBadgeUI() {
    if (openaiApiKey && openaiApiKey.startsWith('sk-')) {
      apiStatusBadge.innerHTML = '✓ API key active';
      apiStatusBadge.style.background = '#e6f4ea';
      apiStatusBadge.style.color = '#2e6b3e';
    } else {
      apiStatusBadge.innerHTML = '🔑 Set OpenAI key';
      apiStatusBadge.style.background = '#f2e9e2';
      apiStatusBadge.style.color = '#b85c3a';
    }
  }

  function createNewChat() {
    const newId = generateId();
    const newChat = {
      id: newId,
      title: "New conversation",
      createdAt: new Date().toISOString(),
      messages: []
    };
    chats.unshift(newChat);
    activeChatId = newId;
    saveState();
    renderHistory();
    renderMessages();
    return newChat;
  }

  function switchChat(chatId) {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;
    activeChatId = chatId;
    saveState();
    renderHistory();
    renderMessages();
  }

  function renderMessages() {
    if (!messagesDiv) return;
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) {
      messagesDiv.innerHTML = `<div class="message-row assistant-message"><div class="message-wrapper"><div class="avatar assistant-avatar">✧</div><div class="message-bubble">Start a conversation or select a chat.</div></div></div>`;
      return;
    }
    if (chat.messages.length === 0) {
      messagesDiv.innerHTML = `<div class="message-row assistant-message"><div class="message-wrapper"><div class="avatar assistant-avatar">✧</div><div class="message-bubble">Hello ${currentUser?.name || 'friend'}! I'm Claude Copy. Ask me anything — I'll use OpenAI to respond. First, make sure your API key is set (click the badge).</div></div></div>`;
      return;
    }
    let html = '';
    for (let msg of chat.messages) {
      if (msg.role === 'user') {
        html += `<div class="message-row user-message"><div class="message-wrapper"><div class="message-bubble">${escapeHtml(msg.content)}</div><div class="avatar user-avatar-small">${currentUser?.avatarLetter || 'U'}</div></div></div>`;
      } else {
        html += `<div class="message-row assistant-message"><div class="message-wrapper"><div class="avatar assistant-avatar">✧</div><div class="message-bubble">${escapeHtml(msg.content)}</div></div></div>`;
      }
    }
    messagesDiv.innerHTML = html;
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
      if (m === '&') return '&amp;';
      if (m === '<') return '&lt;';
      if (m === '>') return '&gt;';
      return m;
    });
  }

  function renderHistory() {
    if (!historyListEl) return;
    if (chats.length === 0) {
      historyListEl.innerHTML = '<li style="padding:0.6rem; color:#999;">No chats yet</li>';
      return;
    }
    historyListEl.innerHTML = chats.map(chat => `<li class="history-item" data-chat-id="${chat.id}">${escapeHtml(chat.title.length > 30 ? chat.title.slice(0,27)+'...' : chat.title)}</li>`).join('');
    document.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', (e) => {
        const cid = el.getAttribute('data-chat-id');
        if (cid) switchChat(cid);
      });
    });
  }

  function updateChatTitle(chatId, firstMsg) {
    const chat = chats.find(c => c.id === chatId);
    if (chat && chat.title === 'New conversation' && firstMsg) {
      let newTitle = firstMsg.slice(0, 40);
      if (newTitle.length < 3) newTitle = "Chat";
      chat.title = newTitle;
      saveState();
      renderHistory();
    }
  }

  // ---- API modal trigger ----
  function promptApiKey(callbackAfterSet) {
    const modalDiv = document.createElement('div');
    modalDiv.className = 'modal-overlay';
    modalDiv.innerHTML = `
      <div class="api-modal">
        <h3>Enter OpenAI API key</h3>
        <p>Your key is stored locally in your browser. It's never sent anywhere except directly to OpenAI.</p>
        <input type="password" id="apiKeyModalInput" placeholder="sk-..." autocomplete="off">
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button id="modalCancelBtn" class="cancel-btn">Cancel</button>
          <button id="modalSaveBtn">Save & continue</button>
        </div>
        <div id="modalError" class="error-hint"></div>
      </div>
    `;
    document.body.appendChild(modalDiv);
    const inputField = modalDiv.querySelector('#apiKeyModalInput');
    const saveBtn = modalDiv.querySelector('#modalSaveBtn');
    const cancelBtn = modalDiv.querySelector('#modalCancelBtn');
    const errorDiv = modalDiv.querySelector('#modalError');

    const closeModal = () => modalDiv.remove();

    saveBtn.onclick = () => {
      const newKey = inputField.value.trim();
      if (!newKey.startsWith('sk-')) {
        errorDiv.innerText = 'Invalid API key format. Must start with "sk-"';
        return;
      }
      openaiApiKey = newKey;
      localStorage.setItem(STORAGE.API_KEY, openaiApiKey);
      updateApiBadgeUI();
      closeModal();
      if (callbackAfterSet) callbackAfterSet();
    };
    cancelBtn.onclick = closeModal;
    inputField.addEventListener('keypress', (e) => { if(e.key === 'Enter') saveBtn.click(); });
  }

  // show typing 
  let typingEl = null;
  function showTyping() {
    removeTyping();
    typingEl = document.createElement('div');
    typingEl.className = 'message-row assistant-message';
    typingEl.innerHTML = `<div class="message-wrapper"><div class="avatar assistant-avatar">✧</div><div class="typing-indicator"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>`;
    messagesDiv.appendChild(typingEl);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }
  function removeTyping() {
    if (typingEl && typingEl.parentNode) typingEl.remove();
    typingEl = null;
  }

  // call OpenAI 
  async function callOpenAI(messagesHistory, userContent) {
    const apiMessages = [...messagesHistory, { role: "user", content: userContent }];
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: apiMessages,
        temperature: 0.7,
        max_tokens: 800
      })
    });
    if (!response.ok) {
      let errMsg = `API error ${response.status}`;
      if (response.status === 401) errMsg = 'Invalid API key. Please check your OpenAI key.';
      else if (response.status === 429) errMsg = 'Rate limit or quota exceeded.';
      const errorData = await response.text().catch(()=>'');
      throw new Error(`${errMsg} ${errorData}`);
    }
    const data = await response.json();
    return data.choices[0].message.content;
  }

  // send message core
  async function handleSendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;
    if (!openaiApiKey) {
      // request API key before sending
      promptApiKey(async () => {
        // after key set, retry sending same message
        await executeSend(text);
      });
      return;
    }
    await executeSend(text);
  }

  async function executeSend(userMessage) {
    let chat = chats.find(c => c.id === activeChatId);
    if (!chat) {
      chat = createNewChat();
    }
    // Add user message
    chat.messages.push({ role: 'user', content: userMessage, timestamp: Date.now() });
    saveState();
    updateChatTitle(chat.id, userMessage);
    renderMessages();
    messageInput.value = '';
    messageInput.style.height = 'auto';

    // Prepare messages for OpenAI
    const messageHistory = chat.messages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content }));
    // remove the last (user message) already included in callOpenAI? Actually callOpenAI expects history before + user. We'll pass history without the last user message because it was added.
    const conversationSoFar = chat.messages.slice(0, -1).map(m => ({ role: m.role, content: m.content }));
    try {
      showTyping();
      const assistantReply = await callOpenAI(conversationSoFar, userMessage);
      removeTyping();
      chat.messages.push({ role: 'assistant', content: assistantReply, timestamp: Date.now() });
      saveState();
      renderMessages();
    } catch (err) {
      removeTyping();
      console.error(err);
      const friendlyError = err.message.includes('API key') ? `❌ OpenAI key error: ${err.message}` : `⚠️ Request failed: ${err.message}`;
      chat.messages.push({ role: 'assistant', content: friendlyError + ' Please set a valid API key using the badge.', timestamp: Date.now() });
      saveState();
      renderMessages();
    }
  }

  // reset / logout clears user & api
  function logoutAndReset() {
    currentUser = { name: "Explorer", email: "local@claude", avatarLetter: "E" };
    openaiApiKey = null;
    localStorage.removeItem(STORAGE.API_KEY);
    localStorage.setItem(STORAGE.USER, JSON.stringify(currentUser));
    chats = [];
    activeChatId = null;
    saveState();
    createNewChat(); // fresh chat
    updateSidebarUser();
    updateApiBadgeUI();
    renderHistory();
    renderMessages();
  }

  // events
  sendBtn.addEventListener('click', handleSendMessage);
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });
  newChatBtn.addEventListener('click', () => {
    createNewChat();
    renderMessages();
    renderHistory();
    messageInput.focus();
  });
  logoutSidebarBtn.addEventListener('click', () => {
    logoutAndReset();
  });
  apiStatusBadge.addEventListener('click', () => {
    promptApiKey(() => {
      updateApiBadgeUI();
      if (messagesDiv && activeChatId) renderMessages(); // just refresh if needed
    });
  });
  messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(100, this.scrollHeight) + 'px';
  });

  // initial load
  loadState();
  if (!chats.length) createNewChat();
  if (!activeChatId && chats.length) activeChatId = chats[0].id;
  saveState();
  renderHistory();
  renderMessages();
  updateSidebarUser();
  updateApiBadgeUI();