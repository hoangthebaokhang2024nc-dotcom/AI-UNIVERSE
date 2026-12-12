"use strict";

/* =====================================================
   AI UNIVERSE
   MEMORY ENGINE MAX
   Version 3.0.0
===================================================== */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = Object.freeze({

    version: "3.0.0",

    maxConversations: 100,

    maxMessagesPerConversation: 50,

    maxMessageLength: 12000,

    maxHistoryLimit: 50,

    maxSearchResults: 50,

    maxImportConversations: 100,

    maxMetadataKeys: 30,

    maxTitleLength: 300,

    maxSearchQueryLength: 2000,

    storageDirectory: path.join(__dirname, "data"),

    storageFile:
        process.env.MEMORY_FILE_PATH ||
        path.join(__dirname, "data", "memory.json")

});


/* =====================================================
   2. MEMORY DATABASE
===================================================== */

const conversationStore = new Map();

let storageAvailable = true;
let lastStorageError = null;


/* =====================================================
   3. UTILITIES
===================================================== */

function generateId() {

    return (
        "MEM-" +
        Date.now().toString(36) +
        "-" +
        crypto.randomBytes(8).toString("hex")
    );

}


function cloneData(data) {

    if (data === null || data === undefined) {
        return data;
    }

    return JSON.parse(JSON.stringify(data));

}


function normalizeText(value) {

    return String(value || "")
        .normalize("NFC")
        .toLowerCase()
        .trim();

}


function validateConversationId(id) {

    return (
        typeof id === "string" &&
        id.trim().length > 0
    );

}


function validateRole(role) {

    return [
        "user",
        "assistant",
        "system"
    ].includes(role);

}


function cleanMetadata(metadata) {

    if (
        !metadata ||
        typeof metadata !== "object" ||
        Array.isArray(metadata)
    ) {
        return {};
    }

    const result = {};

    const keys = Object.keys(metadata)
        .slice(0, CONFIG.maxMetadataKeys);

    for (const key of keys) {

        if (
            typeof key !== "string" ||
            key.length > 100
        ) {
            continue;
        }

        const value = metadata[key];

        if (
            value === null ||
            typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
        ) {

            if (
                typeof value === "number" &&
                !Number.isFinite(value)
            ) {
                continue;
            }

            result[key] = value;

        }

    }

    return result;

}


function cleanTimestamp(value, fallback) {

    if (typeof value !== "string") {
        return fallback;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return fallback;
    }

    return date.toISOString();

}


function createMessage(message) {

    if (
        !message ||
        typeof message !== "object" ||
        !validateRole(message.role) ||
        typeof message.content !== "string"
    ) {
        return null;
    }

    const content = message.content
        .normalize("NFC")
        .trim()
        .slice(0, CONFIG.maxMessageLength);

    if (!content) {
        return null;
    }

    const now = new Date().toISOString();

    return {

        id:
            typeof message.id === "string" &&
            message.id.length <= 150
                ? message.id
                : generateId(),

        role: message.role,

        content,

        metadata: cleanMetadata(message.metadata),

        timestamp: cleanTimestamp(
            message.timestamp,
            now
        )

    };

}


function createConversationRecord(item, preserveId = false) {

    if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
    ) {
        return null;
    }

    if (!Array.isArray(item.messages)) {
        return null;
    }

    const now = new Date().toISOString();

    const messages = item.messages
        .slice(-CONFIG.maxMessagesPerConversation)
        .map(createMessage)
        .filter(Boolean);

    const id =
        preserveId &&
        typeof item.id === "string" &&
        item.id.trim()
            ? item.id.trim()
            : generateId();

    return {

        id,

        title:
            typeof item.title === "string"
                ? item.title
                    .normalize("NFC")
                    .trim()
                    .slice(0, CONFIG.maxTitleLength)
                : "Cuộc trò chuyện đã nhập",

        messages,

        metadata: cleanMetadata(item.metadata),

        createdAt: cleanTimestamp(
            item.createdAt,
            now
        ),

        updatedAt: cleanTimestamp(
            item.updatedAt,
            now
        ),

        messageCount: messages.length

    };

}


/* =====================================================
   4. PERSISTENT STORAGE
===================================================== */

function saveStorage() {

    try {

        const directory = path.dirname(
            CONFIG.storageFile
        );

        fs.mkdirSync(directory, {
            recursive: true
        });

        const data = {

            system: "AI UNIVERSE MEMORY ENGINE",

            version: CONFIG.version,

            savedAt: new Date().toISOString(),

            conversations: Array.from(
                conversationStore.values()
            )

        };

        const temporaryFile =
            CONFIG.storageFile +
            "." +
            crypto.randomBytes(4).toString("hex") +
            ".tmp";

        fs.writeFileSync(
            temporaryFile,
            JSON.stringify(data, null, 2),
            "utf8"
        );

        fs.renameSync(
            temporaryFile,
            CONFIG.storageFile
        );

        storageAvailable = true;
        lastStorageError = null;

        return true;

    }

    catch (error) {

        storageAvailable = false;
        lastStorageError = error.message;

        return false;

    }

}


function loadStorage() {

    try {

        if (!fs.existsSync(CONFIG.storageFile)) {

            saveStorage();

            return true;

        }

        const raw = fs.readFileSync(
            CONFIG.storageFile,
            "utf8"
        );

        const data = JSON.parse(raw);

        if (
            !data ||
            !Array.isArray(data.conversations)
        ) {

            throw new Error(
                "Cấu trúc dữ liệu bộ nhớ không hợp lệ."
            );

        }

        conversationStore.clear();

        for (const item of data.conversations) {

            const conversation = createConversationRecord(
                item,
                true
            );

            if (!conversation) {
                continue;
            }

            if (conversationStore.size >= CONFIG.maxConversations) {
                break;
            }

            conversationStore.set(
                conversation.id,
                conversation
            );

        }

        storageAvailable = true;
        lastStorageError = null;

        return true;

    }

    catch (error) {

        storageAvailable = false;
        lastStorageError = error.message;

        return false;

    }

}


/* =====================================================
   5. CREATE CONVERSATION
===================================================== */

function createConversation(metadata = {}) {

    const now = new Date().toISOString();

    const conversation = {

        id: generateId(),

        title: "Cuộc trò chuyện mới",

        messages: [],

        metadata: cleanMetadata(metadata),

        createdAt: now,

        updatedAt: now,

        messageCount: 0

    };

    conversationStore.set(
        conversation.id,
        conversation
    );

    cleanupOldConversations();

    saveStorage();

    return conversation.id;

}


/* =====================================================
   6. GET CONVERSATION
===================================================== */

function getConversation(conversationId) {

    if (!validateConversationId(conversationId)) {
        return null;
    }

    const conversation = conversationStore.get(
        conversationId
    );

    return conversation
        ? cloneData(conversation)
        : null;

}


/* =====================================================
   7. UPDATE CONVERSATION
===================================================== */

function updateConversation(conversationId, updates = {}) {

    if (!validateConversationId(conversationId)) {

        throw new Error(
            "ID cuộc trò chuyện không hợp lệ."
        );

    }

    const conversation = conversationStore.get(
        conversationId
    );

    if (!conversation) {

        throw new Error(
            "Không tìm thấy cuộc trò chuyện."
        );

    }

    if (
        !updates ||
        typeof updates !== "object" ||
        Array.isArray(updates)
    ) {

        throw new Error(
            "Dữ liệu cập nhật không hợp lệ."
        );

    }

    if (typeof updates.title === "string") {

        conversation.title = updates.title
            .normalize("NFC")
            .trim()
            .slice(0, CONFIG.maxTitleLength);

    }

    if (
        updates.metadata &&
        typeof updates.metadata === "object" &&
        !Array.isArray(updates.metadata)
    ) {

        conversation.metadata = {

            ...conversation.metadata,

            ...cleanMetadata(updates.metadata)

        };

    }

    conversation.updatedAt = new Date().toISOString();

    saveStorage();

    return cloneData(conversation);

}


/* =====================================================
   8. ADD MESSAGE
===================================================== */

function addMessage(
    conversationId,
    role,
    content,
    metadata = {}
) {

    if (!validateConversationId(conversationId)) {

        throw new Error(
            "ID cuộc trò chuyện không hợp lệ."
        );

    }

    const conversation = conversationStore.get(
        conversationId
    );

    if (!conversation) {

        throw new Error(
            "Không tìm thấy cuộc trò chuyện."
        );

    }

    if (!validateRole(role)) {

        throw new Error(
            "Vai trò tin nhắn không hợp lệ."
        );

    }

    if (
        typeof content !== "string" ||
        !content.trim()
    ) {

        throw new Error(
            "Nội dung tin nhắn không hợp lệ."
        );

    }

    const cleanContent = content
        .normalize("NFC")
        .trim()
        .slice(0, CONFIG.maxMessageLength);

    const message = {

        id: generateId(),

        role,

        content: cleanContent,

        metadata: cleanMetadata(metadata),

        timestamp: new Date().toISOString()

    };

    conversation.messages.push(message);

    if (
        conversation.messages.length >
        CONFIG.maxMessagesPerConversation
    ) {

        conversation.messages =
            conversation.messages.slice(
                -CONFIG.maxMessagesPerConversation
            );

    }

    conversation.messageCount =
        conversation.messages.length;

    if (
        conversation.messages.length === 1 &&
        role === "user"
    ) {

        conversation.title = cleanContent
            .slice(0, 80);

    }

    conversation.updatedAt = new Date().toISOString();

    saveStorage();

    return cloneData(message);

}


/* =====================================================
   9. GET HISTORY
===================================================== */

function getHistory(conversationId, limit = 20) {

    const conversation = conversationStore.get(
        conversationId
    );

    if (!conversation) {
        return [];
    }

    const safeLimit = Math.min(

        Math.max(
            Number(limit) || 20,
            1
        ),

        CONFIG.maxHistoryLimit

    );

    return conversation.messages
        .slice(-safeLimit)
        .map(cloneData);

}


/* =====================================================
   10. GET ALL CONVERSATIONS
===================================================== */

function getAllConversations(options = {}) {

    const limit = Math.min(

        Math.max(
            Number(options.limit) || 20,
            1
        ),

        CONFIG.maxConversations

    );

    const offset = Math.max(
        Math.floor(Number(options.offset) || 0),
        0
    );

    return Array.from(conversationStore.values())

        .sort((a, b) => {

            return new Date(b.updatedAt) -
                new Date(a.updatedAt);

        })

        .slice(offset, offset + limit)

        .map(conversation => ({

            id: conversation.id,

            title: conversation.title,

            messageCount: conversation.messageCount,

            createdAt: conversation.createdAt,

            updatedAt: conversation.updatedAt,

            metadata: cloneData(conversation.metadata)

        }));

}


/* =====================================================
   11. SEARCH MEMORY
===================================================== */

function searchMemory(query, options = {}) {

    if (
        typeof query !== "string" ||
        !query.trim()
    ) {

        return [];

    }

    const cleanQuery = query
        .normalize("NFC")
        .trim()
        .slice(0, CONFIG.maxSearchQueryLength);

    const normalizedQuery = normalizeText(cleanQuery);

    const words = [
        ...new Set(
            normalizedQuery
                .split(/\s+/)
                .filter(word => word.length > 1)
        )
    ];

    const limit = Math.min(

        Math.max(
            Number(options.limit) || 10,
            1
        ),

        CONFIG.maxSearchResults

    );

    const role = options.role || null;

    const conversationId = options.conversationId || null;

    const results = [];

    for (const conversation of conversationStore.values()) {

        if (
            conversationId &&
            conversation.id !== conversationId
        ) {
            continue;
        }

        for (const message of conversation.messages) {

            if (role && message.role !== role) {
                continue;
            }

            const content = normalizeText(message.content);

            let score = 0;

            if (content.includes(normalizedQuery)) {
                score += 10;
            }

            for (const word of words) {

                if (content.includes(word)) {
                    score += 2;
                }

            }

            if (score > 0) {

                results.push({

                    conversationId: conversation.id,

                    conversationTitle: conversation.title,

                    message: cloneData(message),

                    relevance: score

                });

            }

        }

    }

    return results

        .sort((a, b) => {

            if (b.relevance !== a.relevance) {
                return b.relevance - a.relevance;
            }

            return new Date(b.message.timestamp) -
                new Date(a.message.timestamp);

        })

        .slice(0, limit);

}


/* =====================================================
   12. DELETE CONVERSATION
===================================================== */

function deleteConversation(conversationId) {

    if (!validateConversationId(conversationId)) {
        return false;
    }

    const deleted = conversationStore.delete(
        conversationId
    );

    if (deleted) {
        saveStorage();
    }

    return deleted;

}


/* =====================================================
   13. CLEAR MEMORY
===================================================== */

function clearAllMemory() {

    conversationStore.clear();

    saveStorage();

    return true;

}


/* =====================================================
   14. CLEANUP OLD CONVERSATIONS
===================================================== */

function cleanupOldConversations() {

    while (
        conversationStore.size >
        CONFIG.maxConversations
    ) {

        const oldest = Array.from(
            conversationStore.values()
        ).sort((a, b) => {

            return new Date(a.updatedAt) -
                new Date(b.updatedAt);

        })[0];

        if (!oldest) {
            break;
        }

        conversationStore.delete(oldest.id);

    }

    return conversationStore.size;

}


/* =====================================================
   15. EXPORT MEMORY
===================================================== */

function exportMemory() {

    const conversations = Array.from(
        conversationStore.values()
    ).map(cloneData);

    return {

        system: "AI UNIVERSE MEMORY ENGINE",

        version: CONFIG.version,

        exportedAt: new Date().toISOString(),

        totalConversations: conversations.length,

        conversations

    };

}


/* =====================================================
   16. IMPORT MEMORY
===================================================== */

function importMemory(data) {

    if (
        !data ||
        !Array.isArray(data.conversations)
    ) {

        throw new Error(
            "Dữ liệu nhập trí nhớ không hợp lệ."
        );

    }

    if (
        data.conversations.length >
        CONFIG.maxImportConversations
    ) {

        throw new Error(
            "Số lượng cuộc trò chuyện vượt giới hạn."
        );

    }

    const imported = [];

    const errors = [];

    for (
        let index = 0;
        index < data.conversations.length;
        index++
    ) {

        try {

            if (
                conversationStore.size >=
                CONFIG.maxConversations
            ) {

                throw new Error(
                    "Bộ nhớ đã đạt giới hạn."
                );

            }

            const conversation = createConversationRecord(
                data.conversations[index],
                false
            );

            if (!conversation) {

                throw new Error(
                    "Cấu trúc cuộc trò chuyện không hợp lệ."
                );

            }

            conversationStore.set(
                conversation.id,
                conversation
            );

            imported.push(conversation.id);

        }

        catch (error) {

            errors.push({

                index,

                message: error.message

            });

        }

    }

    saveStorage();

    return {

        success: errors.length === 0,

        imported: imported.length,

        failed: errors.length,

        ids: imported,

        errors

    };

}


/* =====================================================
   17. MEMORY STATISTICS
===================================================== */

function getMemoryStatus() {

    let totalMessages = 0;

    let userMessages = 0;

    let assistantMessages = 0;

    let systemMessages = 0;

    let totalCharacters = 0;

    for (const conversation of conversationStore.values()) {

        totalMessages += conversation.messages.length;

        for (const message of conversation.messages) {

            totalCharacters += message.content.length;

            if (message.role === "user") {
                userMessages++;
            }

            if (message.role === "assistant") {
                assistantMessages++;
            }

            if (message.role === "system") {
                systemMessages++;
            }

        }

    }

    return {

        name: "AI UNIVERSE MEMORY ENGINE MAX",

        version: CONFIG.version,

        status: "online",

        storage: "json_file",

        persistent: storageAvailable,

        storageAvailable,

        storageFile: CONFIG.storageFile,

        storageError: lastStorageError,

        totalConversations: conversationStore.size,

        totalMessages,

        userMessages,

        assistantMessages,

        systemMessages,

        totalCharacters,

        maxConversations: CONFIG.maxConversations,

        maxMessagesPerConversation:
            CONFIG.maxMessagesPerConversation,

        maxMessageLength: CONFIG.maxMessageLength

    };

}


/* =====================================================
   18. MEMORY CAPABILITIES
===================================================== */

function getMemoryCapabilities() {

    return [

        "conversation_creation",

        "conversation_retrieval",

        "message_storage",

        "message_history",

        "conversation_management",

        "memory_search",

        "role_filtering",

        "conversation_filtering",

        "conversation_pagination",

        "conversation_metadata",

        "automatic_title_generation",

        "automatic_memory_cleanup",

        "memory_statistics",

        "memory_export",

        "memory_import",

        "json_persistent_storage",

        "automatic_memory_recovery",

        "data_validation",

        "safe_data_cloning"

    ];

}


/* =====================================================
   19. STORAGE HEALTH
===================================================== */

function getStorageHealth() {

    return {

        available: storageAvailable,

        file: CONFIG.storageFile,

        error: lastStorageError,

        lastCheckedAt: new Date().toISOString()

    };

}


/* =====================================================
   20. EXPORT SYSTEM
===================================================== */

module.exports = {

    CONFIG,

    createConversation,

    getConversation,

    updateConversation,

    addMessage,

    getHistory,

    getAllConversations,

    searchMemory,

    deleteConversation,

    clearAllMemory,

    cleanupOldConversations,

    exportMemory,

    importMemory,

    getMemoryStatus,

    getMemoryCapabilities,

    getStorageHealth

};


/* =====================================================
   21. INITIALIZE MEMORY
===================================================== */

loadStorage();