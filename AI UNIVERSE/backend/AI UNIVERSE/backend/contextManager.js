"use strict";

/* =====================================================
   AI UNIVERSE
   CONTEXT MANAGER
   Version 1.0.0
===================================================== */

const CONFIG = {
    maxConversations: 5000,
    maxContextItems: 100,
    maxContentLength: 12000,
    maxImportantFacts: 100,
    maxHistory: 50
};

/* =====================================================
   1. BỘ LƯU TRỮ
===================================================== */

const contextStore = new Map();

/* =====================================================
   2. CÁC LOẠI NGỮ CẢNH
===================================================== */

const CONTEXT_TYPES = {
    MESSAGE: "message",
    FACT: "fact",
    TOPIC: "topic",
    PREFERENCE: "preference",
    SUMMARY: "summary",
    NOTE: "note"
};

/* =====================================================
   3. TẠO ID
===================================================== */

function createId() {
    return (
        "context_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 9)
    );
}

/* =====================================================
   4. TẠO NGỮ CẢNH MỚI
===================================================== */

function createContext(conversationId, options = {}) {
    if (!conversationId) {
        return {
            success: false,
            error: "Thiếu ID cuộc hội thoại."
        };
    }

    if (contextStore.has(conversationId)) {
        return {
            success: true,
            context: contextStore.get(conversationId),
            existing: true
        };
    }

    if (contextStore.size >= CONFIG.maxConversations) {
        return {
            success: false,
            error: "Đã đạt giới hạn ngữ cảnh."
        };
    }

    const context = {
        conversationId,

        title: options.title || "Cuộc hội thoại mới",

        currentTopic: null,

        items: [],

        importantFacts: [],

        topics: [],

        summary: "",

        messageCount: 0,

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString()
    };

    contextStore.set(conversationId, context);

    return {
        success: true,
        context
    };
}

/* =====================================================
   5. LẤY NGỮ CẢNH
===================================================== */

function getContext(conversationId) {
    return contextStore.get(conversationId) || null;
}

/* =====================================================
   6. KIỂM TRA NỘI DUNG
===================================================== */

function validateContent(content) {
    if (
        typeof content !== "string" ||
        !content.trim()
    ) {
        return {
            valid: false,
            error: "Nội dung ngữ cảnh không hợp lệ."
        };
    }

    if (content.length > CONFIG.maxContentLength) {
        return {
            valid: false,
            error: "Nội dung vượt quá giới hạn."
        };
    }

    return {
        valid: true
    };
}

/* =====================================================
   7. THÊM MỤC NGỮ CẢNH
===================================================== */

function addContextItem(
    conversationId,
    {
        type = CONTEXT_TYPES.MESSAGE,
        content,
        role = "system",
        importance = 1,
        metadata = {}
    } = {}
) {
    let context = getContext(conversationId);

    if (!context) {
        const created = createContext(conversationId);

        if (!created.success) {
            return created;
        }

        context = created.context;
    }

    const validation = validateContent(content);

    if (!validation.valid) {
        return {
            success: false,
            error: validation.error
        };
    }

    if (!Object.values(CONTEXT_TYPES).includes(type)) {
        return {
            success: false,
            error: "Loại ngữ cảnh không hợp lệ."
        };
    }

    const item = {
        id: createId(),

        type,

        role,

        content: content.trim(),

        importance: Math.max(
            1,
            Math.min(Number(importance) || 1, 5)
        ),

        metadata,

        createdAt: new Date().toISOString()
    };

    context.items.push(item);

    context.messageCount++;

    context.updatedAt = new Date().toISOString();

    if (context.items.length > CONFIG.maxContextItems) {
        context.items.shift();
    }

    return {
        success: true,
        item
    };
}

/* =====================================================
   8. GHI NHẬN THÔNG TIN QUAN TRỌNG
===================================================== */

function addImportantFact(
    conversationId,
    content,
    options = {}
) {
    let context = getContext(conversationId);

    if (!context) {
        const created = createContext(conversationId);

        if (!created.success) {
            return created;
        }

        context = created.context;
    }

    const validation = validateContent(content);

    if (!validation.valid) {
        return {
            success: false,
            error: validation.error
        };
    }

    const fact = {
        id: createId(),

        content: content.trim(),

        category: options.category || "general",

        importance: Math.max(
            1,
            Math.min(Number(options.importance) || 3, 5)
        ),

        source: options.source || "conversation",

        createdAt: new Date().toISOString()
    };

    context.importantFacts.push(fact);

    if (
        context.importantFacts.length >
        CONFIG.maxImportantFacts
    ) {
        context.importantFacts.shift();
    }

    context.updatedAt = new Date().toISOString();

    return {
        success: true,
        fact
    };
}

/* =====================================================
   9. QUẢN LÝ CHỦ ĐỀ
===================================================== */

function setCurrentTopic(conversationId, topic) {
    if (
        typeof topic !== "string" ||
        !topic.trim()
    ) {
        return {
            success: false,
            error: "Chủ đề không hợp lệ."
        };
    }

    let context = getContext(conversationId);

    if (!context) {
        const created = createContext(conversationId);

        if (!created.success) {
            return created;
        }

        context = created.context;
    }

    const normalizedTopic = topic.trim();

    context.currentTopic = normalizedTopic;

    if (!context.topics.includes(normalizedTopic)) {
        context.topics.push(normalizedTopic);
    }

    context.updatedAt = new Date().toISOString();

    return {
        success: true,
        currentTopic: context.currentTopic,
        topics: context.topics
    };
}

/* =====================================================
   10. TÌM NGỮ CẢNH LIÊN QUAN
===================================================== */

function normalizeText(text) {
    return String(text || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function calculateSimilarity(textA, textB) {
    const wordsA = new Set(
        normalizeText(textA).split(" ").filter(Boolean)
    );

    const wordsB = new Set(
        normalizeText(textB).split(" ").filter(Boolean)
    );

    if (!wordsA.size || !wordsB.size) {
        return 0;
    }

    let intersection = 0;

    for (const word of wordsA) {
        if (wordsB.has(word)) {
            intersection++;
        }
    }

    const union = new Set([
        ...wordsA,
        ...wordsB
    ]);

    return intersection / union.size;
}

function searchContext(conversationId, query, limit = 10) {
    const context = getContext(conversationId);

    if (!context || !query) {
        return [];
    }

    const results = context.items.map(item => ({
        ...item,

        relevance: calculateSimilarity(
            item.content,
            query
        )
    }));

    return results
        .filter(item => item.relevance > 0)
        .sort((a, b) => {
            const scoreA =
                a.relevance * 0.7 +
                a.importance * 0.06;

            const scoreB =
                b.relevance * 0.7 +
                b.importance * 0.06;

            return scoreB - scoreA;
        })
        .slice(0, Math.max(1, Math.min(limit, 50)));
}

/* =====================================================
   11. LẤY LỊCH SỬ NGỮ CẢNH
===================================================== */

function getContextHistory(conversationId, limit = 20) {
    const context = getContext(conversationId);

    if (!context) {
        return [];
    }

    return context.items.slice(
        -Math.max(1, Math.min(limit, CONFIG.maxHistory))
    );
}

/* =====================================================
   12. CẬP NHẬT TÓM TẮT
===================================================== */

function updateSummary(conversationId, summary) {
    const context = getContext(conversationId);

    if (!context) {
        return {
            success: false,
            error: "Không tìm thấy ngữ cảnh."
        };
    }

    const validation = validateContent(summary);

    if (!validation.valid) {
        return {
            success: false,
            error: validation.error
        };
    }

    context.summary = summary.trim();

    context.updatedAt = new Date().toISOString();

    return {
        success: true,
        summary: context.summary
    };
}

/* =====================================================
   13. TẠO GÓI NGỮ CẢNH CHO BRAIN
===================================================== */

function buildContextPackage(conversationId, query = "") {
    const context = getContext(conversationId);

    if (!context) {
        return {
            success: false,
            error: "Chưa có ngữ cảnh."
        };
    }

    const relevantItems = query
        ? searchContext(conversationId, query, 10)
        : getContextHistory(conversationId, 20);

    return {
        success: true,

        conversationId,

        currentTopic: context.currentTopic,

        summary: context.summary,

        importantFacts: context.importantFacts,

        relevantItems,

        topics: context.topics,

        messageCount: context.messageCount,

        generatedAt: new Date().toISOString()
    };
}

/* =====================================================
   14. XÓA NGỮ CẢNH
===================================================== */

function deleteContext(conversationId) {
    return contextStore.delete(conversationId);
}

/* =====================================================
   15. THỐNG KÊ
===================================================== */

function getContextStats() {
    const contexts = [
        ...contextStore.values()
    ];

    return {
        totalConversations: contexts.length,

        totalItems: contexts.reduce(
            (sum, context) =>
                sum + context.items.length,
            0
        ),

        totalImportantFacts: contexts.reduce(
            (sum, context) =>
                sum + context.importantFacts.length,
            0
        ),

        totalTopics: contexts.reduce(
            (sum, context) =>
                sum + context.topics.length,
            0
        )
    };
}

/* =====================================================
   16. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getContextManagerStatus() {
    return {
        name: "AI UNIVERSE Context Manager",

        version: "1.0.0",

        active: true,

        capabilities: {
            conversationContext: true,
            importantFacts: true,
            topicTracking: true,
            contextSearch: true,
            summaryManagement: true,
            contextPackaging: true
        },

        automaticSummarization: false,

        persistentStorage: false,

        storage: "memory",

        note:
            "Hiện tại hệ thống lưu và truy xuất ngữ cảnh " +
            "theo quy tắc. Chưa tự động hiểu toàn bộ " +
            "ý nghĩa của cuộc hội thoại."
    };
}

/* =====================================================
   17. EXPORT
===================================================== */

module.exports = {
    CONTEXT_TYPES,

    createContext,
    getContext,

    addContextItem,
    addImportantFact,

    setCurrentTopic,

    searchContext,
    getContextHistory,

    updateSummary,
    buildContextPackage,

    deleteContext,

    getContextStats,
    getContextManagerStatus
};