"use strict";

/* =====================================================
   1. CẤU HÌNH HỆ THỐNG TRÍ NHỚ
===================================================== */

const CONFIG = {
    maxConversations: 100,
    maxMessagesPerConversation: 50,
    maxMessageLength: 12000
};


/* =====================================================
   2. KHO LƯU TRỮ HỘI THOẠI
===================================================== */

// Bộ nhớ tạm thời trong RAM.
const conversationStore = new Map();


/* =====================================================
   3. TẠO CUỘC TRÒ CHUYỆN
===================================================== */

function createConversation() {

    const id =
        Date.now().toString(36) +
        Math.random().toString(36).substring(2, 10);

    conversationStore.set(id, {
        id,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    });

    cleanupOldConversations();

    return id;

}


/* =====================================================
   4. KIỂM TRA CUỘC TRÒ CHUYỆN
===================================================== */

function getConversation(conversationId) {

    if (!conversationId) {
        return null;
    }

    return conversationStore.get(conversationId) || null;

}


/* =====================================================
   5. THÊM TIN NHẮN
===================================================== */

function addMessage(conversationId, role, content) {

    const conversation = getConversation(conversationId);

    if (!conversation) {
        throw new Error("Không tìm thấy cuộc trò chuyện.");
    }

    if (!["user", "assistant"].includes(role)) {
        throw new Error("Vai trò tin nhắn không hợp lệ.");
    }

    if (typeof content !== "string" || !content.trim()) {
        throw new Error("Nội dung tin nhắn không hợp lệ.");
    }

    const message = {

        role,

        content: content.trim().slice(
            0,
            CONFIG.maxMessageLength
        ),

        timestamp: new Date().toISOString()

    };

    conversation.messages.push(message);

    // Giới hạn số lượng tin nhắn.
    if (
        conversation.messages.length >
        CONFIG.maxMessagesPerConversation
    ) {

        conversation.messages =
            conversation.messages.slice(
                -CONFIG.maxMessagesPerConversation
            );

    }

    conversation.updatedAt = new Date().toISOString();

    return message;

}


/* =====================================================
   6. LẤY LỊCH SỬ HỘI THOẠI
===================================================== */

function getHistory(conversationId, limit = 20) {

    const conversation = getConversation(conversationId);

    if (!conversation) {
        return [];
    }

    const safeLimit = Math.max(
        1,
        Math.min(Number(limit) || 20, 50)
    );

    return conversation.messages
        .slice(-safeLimit)
        .map(message => ({ ...message }));

}


/* =====================================================
   7. XÓA MỘT CUỘC TRÒ CHUYỆN
===================================================== */

function deleteConversation(conversationId) {

    if (!conversationId) {
        return false;
    }

    return conversationStore.delete(conversationId);

}


/* =====================================================
   8. XÓA TOÀN BỘ TRÍ NHỚ TẠM
===================================================== */

function clearAllMemory() {

    conversationStore.clear();

    return true;

}


/* =====================================================
   9. TỰ ĐỘNG GIỚI HẠN BỘ NHỚ
===================================================== */

function cleanupOldConversations() {

    while (
        conversationStore.size >
        CONFIG.maxConversations
    ) {

        const oldestId =
            conversationStore.keys().next().value;

        conversationStore.delete(oldestId);

    }

}


/* =====================================================
   10. THỐNG KÊ BỘ NHỚ
===================================================== */

function getMemoryStatus() {

    let totalMessages = 0;

    for (const conversation of conversationStore.values()) {

        totalMessages += conversation.messages.length;

    }

    return {

        status: "online",

        storage: "temporary_ram",

        totalConversations: conversationStore.size,

        totalMessages,

        maxConversations: CONFIG.maxConversations,

        maxMessagesPerConversation:
            CONFIG.maxMessagesPerConversation

    };

}


/* =====================================================
   11. XUẤT CHỨC NĂNG
===================================================== */

module.exports = {

    createConversation,

    getConversation,

    addMessage,

    getHistory,

    deleteConversation,

    clearAllMemory,

    getMemoryStatus

};