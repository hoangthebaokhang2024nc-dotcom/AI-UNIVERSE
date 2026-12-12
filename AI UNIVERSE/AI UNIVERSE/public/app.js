"use strict";

/* =====================================================
   1. DOM ELEMENTS
===================================================== */

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const chatArea = document.getElementById("chatArea");

const newChatButton = document.getElementById("newChat");
const historyList = document.getElementById("historyList");

const currentMode = document.getElementById("currentMode");
const modeButtons = document.querySelectorAll(".side-item[data-mode]");

const attachButton = document.getElementById("attachButton");
const fileInput = document.getElementById("fileInput");
const selectedFile = document.getElementById("selectedFile");

const settingsButton = document.getElementById("settingsButton");
const suggestionButtons = document.querySelectorAll(".suggestion");


/* =====================================================
   2. CONFIGURATION
===================================================== */

const API_URL = "/api";

let currentModeValue = "auto";

let currentConversationId = null;

let conversations = [];

let isSending = false;


/* =====================================================
   3. MODE NAMES
===================================================== */

const modeNames = {

    auto: "✧ AI tự động",

    reasoning: "∑ Toán học & Suy luận",

    writing: "✎ Văn học & Sáng tạo",

    coding: "⌘ Lập trình",

    research: "⌕ Nghiên cứu",

    document: "▤ Tài liệu",

    media: "◈ Sáng tạo đa phương tiện"

};


/* =====================================================
   4. LOCAL CONVERSATION INDEX
===================================================== */

function loadConversations() {

    try {

        const saved = localStorage.getItem(
            "ai_universe_conversations"
        );

        conversations = saved
            ? JSON.parse(saved)
            : [];

        if (!Array.isArray(conversations)) {
            conversations = [];
        }

    } catch (error) {

        conversations = [];

    }

}


function saveConversations() {

    localStorage.setItem(
        "ai_universe_conversations",
        JSON.stringify(conversations)
    );

}


/* =====================================================
   5. MODE SWITCHING
===================================================== */

modeButtons.forEach(button => {

    button.addEventListener("click", () => {

        modeButtons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        currentModeValue = button.dataset.mode;

        currentMode.textContent =
            modeNames[currentModeValue] || "AI tự động";

        messageInput.focus();

    });

});


/* =====================================================
   6. MESSAGE DISPLAY
===================================================== */

function addMessage(role, content) {

    const messageElement = document.createElement("div");

    messageElement.className =
        role === "user"
            ? "message user-message"
            : "message ai-message";

    const avatar = document.createElement("div");

    avatar.className = "message-avatar";

    avatar.textContent =
        role === "user" ? "Bạn" : "✦";

    const contentElement = document.createElement("div");

    contentElement.className = "message-content";

    const textElement = document.createElement("div");

    textElement.className = "message-text";

    textElement.textContent = content;

    contentElement.appendChild(textElement);

    messageElement.appendChild(avatar);

    messageElement.appendChild(contentElement);

    messages.appendChild(messageElement);

    chatArea.scrollTop = chatArea.scrollHeight;

    return messageElement;

}


/* =====================================================
   7. THINKING INDICATOR
===================================================== */

function showThinking() {

    const element = addMessage(
        "ai",
        "AI UNIVERSE đang phân tích yêu cầu..."
    );

    element.classList.add("thinking-message");

    return element;

}


/* =====================================================
   8. CREATE CONVERSATION
===================================================== */

async function createConversation() {

    const response = await fetch(
        `${API_URL}/conversations`,
        {
            method: "POST"
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {

        throw new Error(
            result.error || "Không thể tạo cuộc trò chuyện."
        );

    }

    currentConversationId = result.conversationId;

    return currentConversationId;

}


/* =====================================================
   9. UPDATE CONVERSATION INDEX
===================================================== */

function updateConversation(title) {

    if (!currentConversationId) return;

    const existing = conversations.find(
        item => item.id === currentConversationId
    );

    if (existing) {

        existing.title = title;

        existing.updatedAt = new Date().toISOString();

    } else {

        conversations.unshift({

            id: currentConversationId,

            title: title,

            updatedAt: new Date().toISOString()

        });

    }

    conversations.sort((a, b) => {

        return new Date(b.updatedAt) -
            new Date(a.updatedAt);

    });

    conversations = conversations.slice(0, 50);

    saveConversations();

    renderHistory();

}


/* =====================================================
   10. RENDER HISTORY
===================================================== */

function renderHistory() {

    historyList.innerHTML = "";

    if (conversations.length === 0) {

        historyList.innerHTML =
            '<p class="empty-history">Chưa có cuộc trò chuyện</p>';

        return;

    }

    conversations.forEach(item => {

        const wrapper = document.createElement("div");

        wrapper.className = "history-row";

        const button = document.createElement("button");

        button.className = "history-item";

        button.textContent = item.title;

        if (item.id === currentConversationId) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => {

            openConversation(item.id);

        });

        const deleteButton = document.createElement("button");

        deleteButton.className = "history-delete";

        deleteButton.textContent = "×";

        deleteButton.title = "Xóa cuộc trò chuyện";

        deleteButton.addEventListener("click", event => {

            event.stopPropagation();

            deleteConversation(item.id);

        });

        wrapper.appendChild(button);

        wrapper.appendChild(deleteButton);

        historyList.appendChild(wrapper);

    });

}


/* =====================================================
   11. OPEN OLD CONVERSATION
===================================================== */

async function openConversation(conversationId) {

    try {

        const response = await fetch(
            `${API_URL}/conversations/${encodeURIComponent(conversationId)}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.error || "Không thể mở cuộc trò chuyện."
            );

        }

        currentConversationId = conversationId;

        messages.innerHTML = "";

        const history = result.conversation.messages || [];

        welcome.hidden = history.length > 0;

        history.forEach(item => {

            addMessage(item.role, item.content);

        });

        renderHistory();

    } catch (error) {

        alert(
            "Không thể mở cuộc trò chuyện.\n" +
            "Có thể bộ nhớ máy chủ đã được khởi động lại."
        );

        console.error(error);

    }

}


/* =====================================================
   12. DELETE CONVERSATION
===================================================== */

async function deleteConversation(conversationId) {

    const confirmed = confirm(
        "Bạn có chắc muốn xóa cuộc trò chuyện này?"
    );

    if (!confirmed) return;

    try {

        await fetch(
            `${API_URL}/conversations/${encodeURIComponent(conversationId)}`,
            {
                method: "DELETE"
            }
        );

        conversations = conversations.filter(
            item => item.id !== conversationId
        );

        saveConversations();

        if (currentConversationId === conversationId) {

            currentConversationId = null;

            messages.innerHTML = "";

            welcome.hidden = false;

        }

        renderHistory();

    } catch (error) {

        alert("Không thể xóa cuộc trò chuyện.");

    }

}


/* =====================================================
   13. SEND MESSAGE
===================================================== */

async function sendMessage() {

    if (isSending) return;

    const message = messageInput.value.trim();

    if (!message) return;

    isSending = true;

    welcome.hidden = true;

    addMessage("user", message);

    messageInput.value = "";

    messageInput.style.height = "auto";

    sendButton.disabled = true;

    const thinkingElement = showThinking();

    try {

        // Tạo cuộc trò chuyện nếu chưa có
        if (!currentConversationId) {

            await createConversation();

        }

        // Gửi yêu cầu đến bộ não
        const response = await fetch(
            `${API_URL}/chat`,
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    message: message,

                    mode: currentModeValue,

                    conversationId: currentConversationId

                })

            }
        );

        const result = await response.json();

        thinkingElement.remove();

        if (!response.ok || !result.success) {

            throw new Error(
                result.error || "Không thể xử lý yêu cầu."
            );

        }

        const data = result.data;

        addMessage("ai", data.response);

        currentConversationId = data.conversationId;

        updateConversation(
            message.length > 35
                ? message.substring(0, 35) + "..."
                : message
        );

    } catch (error) {

        thinkingElement.remove();

        addMessage(
            "ai",
            "Không thể kết nối với bộ não trung tâm.\n\n" +
            error.message
        );

        console.error("AI UNIVERSE:", error);

    } finally {

        isSending = false;

        sendButton.disabled = false;

        messageInput.focus();

    }

}


/* =====================================================
   14. SEND BUTTON
===================================================== */

sendButton.addEventListener("click", sendMessage);


messageInput.addEventListener("keydown", event => {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

});


/* =====================================================
   15. AUTO RESIZE INPUT
===================================================== */

messageInput.addEventListener("input", () => {

    messageInput.style.height = "auto";

    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 180) + "px";

});


/* =====================================================
   16. SUGGESTIONS
===================================================== */

suggestionButtons.forEach(button => {

    button.addEventListener("click", () => {

        messageInput.value = button.dataset.prompt;

        sendMessage();

    });

});


/* =====================================================
   17. NEW CHAT
===================================================== */

newChatButton.addEventListener("click", () => {

    currentConversationId = null;

    messages.innerHTML = "";

    welcome.hidden = false;

    messageInput.value = "";

    renderHistory();

    messageInput.focus();

});


/* =====================================================
   18. FILE ATTACHMENT
===================================================== */

attachButton.addEventListener("click", () => {

    fileInput.click();

});


fileInput.addEventListener("change", () => {

    const file = fileInput.files[0];

    if (!file) return;

    selectedFile.textContent = file.name;

});


/* =====================================================
   19. SETTINGS
===================================================== */

settingsButton.addEventListener("click", () => {

    alert(
        "AI UNIVERSE\n\n" +
        "Phiên bản: 1.2.0\n" +
        "Kiến trúc: Unified Intelligence\n" +
        "Memory System: Connected\n" +
        "AI Model: Not connected"
    );

});


/* =====================================================
   20. INITIALIZATION
===================================================== */

loadConversations();

renderHistory();

console.log("--------------------------------");

console.log("       AI UNIVERSE");

console.log("--------------------------------");

console.log("Frontend: READY");

console.log("Conversation System: READY");

console.log("Memory Connection: READY");

console.log("Central Brain: WAITING");

console.log("--------------------------------");