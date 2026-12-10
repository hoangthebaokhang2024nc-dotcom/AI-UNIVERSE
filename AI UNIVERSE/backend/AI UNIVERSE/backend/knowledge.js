"use strict";

/* =====================================================
   AI UNIVERSE
   KNOWLEDGE SYSTEM
   Version 1.0.0
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = {
    maxKnowledge: 10000,
    maxTitleLength: 300,
    maxContentLength: 20000,
    maxResults: 20
};


/* =====================================================
   2. KNOWLEDGE DATABASE
===================================================== */

// Phiên bản đầu sử dụng RAM.
// Sau này sẽ nâng cấp lên cơ sở dữ liệu lâu dài.

const knowledgeStore = new Map();


/* =====================================================
   3. KNOWLEDGE CATEGORIES
===================================================== */

const categories = {

    general: {
        name: "Tri thức tổng quát",
        description: "Kiến thức tổng hợp thuộc nhiều lĩnh vực."
    },

    reasoning: {
        name: "Toán học và suy luận",
        description: "Toán học, logic, tính toán và chứng minh."
    },

    writing: {
        name: "Văn học và ngôn ngữ",
        description: "Văn học, ngôn ngữ, sáng tác và phân tích."
    },

    coding: {
        name: "Lập trình và công nghệ",
        description: "Lập trình, thuật toán, phần mềm và công nghệ."
    },

    research: {
        name: "Nghiên cứu khoa học",
        description: "Nghiên cứu, phân tích và tổng hợp thông tin."
    },

    document: {
        name: "Tri thức tài liệu",
        description: "Kiến thức được trích xuất từ tài liệu."
    },

    media: {
        name: "Đa phương tiện",
        description: "Hình ảnh, âm thanh, video và thiết kế."
    }

};


/* =====================================================
   4. TEXT NORMALIZATION
===================================================== */

function normalizeText(value) {

    return String(value || "")
        .normalize("NFC")
        .toLowerCase()
        .trim();

}


/* =====================================================
   5. VALIDATE KNOWLEDGE
===================================================== */

function validateKnowledge(data) {

    if (!data || typeof data !== "object") {
        throw new Error("Dữ liệu tri thức không hợp lệ.");
    }

    if (
        typeof data.title !== "string" ||
        !data.title.trim()
    ) {
        throw new Error("Tiêu đề tri thức không được để trống.");
    }

    if (
        typeof data.content !== "string" ||
        !data.content.trim()
    ) {
        throw new Error("Nội dung tri thức không được để trống.");
    }

    if (data.title.length > CONFIG.maxTitleLength) {
        throw new Error("Tiêu đề vượt quá giới hạn.");
    }

    if (data.content.length > CONFIG.maxContentLength) {
        throw new Error("Nội dung vượt quá giới hạn.");
    }

    const category = data.category || "general";

    if (!categories[category]) {
        throw new Error("Danh mục tri thức không tồn tại.");
    }

    return {
        title: data.title.trim(),
        content: data.content.trim(),
        category,
        tags: Array.isArray(data.tags)
            ? data.tags
                .filter(tag => typeof tag === "string")
                .map(tag => tag.trim())
                .filter(Boolean)
                .slice(0, 30)
            : [],
        source: typeof data.source === "string"
            ? data.source.trim().slice(0, 500)
            : ""
    };

}


/* =====================================================
   6. CREATE KNOWLEDGE
===================================================== */

function addKnowledge(data) {

    if (knowledgeStore.size >= CONFIG.maxKnowledge) {
        throw new Error("Kho tri thức đã đạt giới hạn.");
    }

    const clean = validateKnowledge(data);

    const id =
        "KN-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).substring(2, 8);

    const knowledge = {

        id,

        title: clean.title,

        content: clean.content,

        category: clean.category,

        categoryName: categories[clean.category].name,

        tags: clean.tags,

        source: clean.source,

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };

    knowledgeStore.set(id, knowledge);

    return knowledge;

}


/* =====================================================
   7. GET KNOWLEDGE
===================================================== */

function getKnowledge(id) {

    return knowledgeStore.get(id) || null;

}


/* =====================================================
   8. UPDATE KNOWLEDGE
===================================================== */

function updateKnowledge(id, newData) {

    const oldKnowledge = getKnowledge(id);

    if (!oldKnowledge) {
        throw new Error("Không tìm thấy tri thức.");
    }

    const clean = validateKnowledge(newData);

    const updated = {

        ...oldKnowledge,

        title: clean.title,

        content: clean.content,

        category: clean.category,

        categoryName: categories[clean.category].name,

        tags: clean.tags,

        source: clean.source,

        updatedAt: new Date().toISOString()

    };

    knowledgeStore.set(id, updated);

    return updated;

}


/* =====================================================
   9. DELETE KNOWLEDGE
===================================================== */

function deleteKnowledge(id) {

    return knowledgeStore.delete(id);

}


/* =====================================================
   10. LIST KNOWLEDGE
===================================================== */

function listKnowledge(options = {}) {

    const category = options.category || null;

    const limit = Math.min(
        Math.max(Number(options.limit) || 50, 1),
        CONFIG.maxResults
    );

    let results = Array.from(knowledgeStore.values());

    if (category) {

        results = results.filter(
            item => item.category === category
        );

    }

    return results
        .sort((a, b) => {
            return new Date(b.updatedAt) -
                new Date(a.updatedAt);
        })
        .slice(0, limit);

}


/* =====================================================
   11. SEARCH SCORING
===================================================== */

function calculateRelevance(query, knowledge) {

    const normalizedQuery = normalizeText(query);

    const words = normalizedQuery
        .split(/\s+/)
        .filter(word => word.length > 1);

    if (words.length === 0) return 0;

    const title = normalizeText(knowledge.title);

    const content = normalizeText(knowledge.content);

    const tags = normalizeText(
        knowledge.tags.join(" ")
    );

    let score = 0;

    for (const word of words) {

        if (title.includes(word)) {
            score += 5;
        }

        if (tags.includes(word)) {
            score += 4;
        }

        if (content.includes(word)) {
            score += 1;
        }

    }

    if (title.includes(normalizedQuery)) {
        score += 10;
    }

    return score;

}


/* =====================================================
   12. SEARCH KNOWLEDGE
===================================================== */

function searchKnowledge(query, options = {}) {

    if (
        typeof query !== "string" ||
        !query.trim()
    ) {
        return [];
    }

    const category = options.category || null;

    const limit = Math.min(
        Math.max(Number(options.limit) || 10, 1),
        CONFIG.maxResults
    );

    let results = Array.from(knowledgeStore.values());

    if (category && categories[category]) {

        results = results.filter(
            item => item.category === category
        );

    }

    return results

        .map(item => ({

            ...item,

            relevance: calculateRelevance(query, item)

        }))

        .filter(item => item.relevance > 0)

        .sort((a, b) => b.relevance - a.relevance)

        .slice(0, limit);

}


/* =====================================================
   13. KNOWLEDGE STATISTICS
===================================================== */

function getKnowledgeStats() {

    const total = knowledgeStore.size;

    const categoryStats = {};

    for (const category in categories) {

        categoryStats[category] = {

            name: categories[category].name,

            count: 0

        };

    }

    for (const item of knowledgeStore.values()) {

        categoryStats[item.category].count++;

    }

    return {

        totalKnowledge: total,

        maximumKnowledge: CONFIG.maxKnowledge,

        categories: categoryStats,

        status: "online"

    };

}


/* =====================================================
   14. CLEAR KNOWLEDGE
===================================================== */

function clearKnowledge() {

    knowledgeStore.clear();

    return true;

}


/* =====================================================
   15. EXPORT SYSTEM
===================================================== */

module.exports = {

    categories,

    addKnowledge,

    getKnowledge,

    updateKnowledge,

    deleteKnowledge,

    listKnowledge,

    searchKnowledge,

    calculateRelevance,

    getKnowledgeStats,

    clearKnowledge

};