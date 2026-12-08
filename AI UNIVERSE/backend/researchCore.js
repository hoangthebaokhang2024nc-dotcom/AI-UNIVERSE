"use strict";

/* =========================================================
   AI UNIVERSE — RESEARCH CORE
   Version: 1.0.0

   Trung tâm nghiên cứu và tổng hợp thông tin.
   Không tự giả lập kết quả tìm kiếm.
========================================================= */

const crypto = require("crypto");

/* =========================================================
   1. CẤU HÌNH
========================================================= */

const CONFIG = {
    MAX_QUERY_LENGTH: 12000,
    MAX_SOURCES: 100,
    MAX_HISTORY: 300,
    MAX_SUBTASKS: 20,
    MAX_SOURCE_CONTENT: 30000
};

const providers = new Map();
const researchHistory = new Map();
const activeResearch = new Map();

/* =========================================================
   2. TIỆN ÍCH
========================================================= */

function createId() {
    return crypto.randomUUID();
}

function cleanText(value) {
    return String(value ?? "").trim();
}

function limitText(value, max = CONFIG.MAX_QUERY_LENGTH) {
    return cleanText(value).slice(0, max);
}

function now() {
    return new Date().toISOString();
}

/* =========================================================
   3. PHÂN TÍCH CÂU HỎI
========================================================= */

function analyzeQuery(query) {
    const message = limitText(query);

    if (!message) {
        throw new Error("Câu hỏi nghiên cứu không được để trống.");
    }

    const words = message
        .split(/\s+/)
        .filter(Boolean);

    const keywords = words
        .map(word => word.replace(/[^\p{L}\p{N}]/gu, ""))
        .filter(word => word.length >= 2);

    const uniqueKeywords = [
        ...new Set(keywords)
    ];

    return {
        originalQuery: message,
        keywords: uniqueKeywords,
        wordCount: words.length,
        characterCount: message.length,
        analyzedAt: now()
    };
}

/* =========================================================
   4. XÁC ĐỊNH LOẠI NGHIÊN CỨU
========================================================= */

function detectResearchType(query) {
    const text = cleanText(query).toLowerCase();

    const categories = [
        {
            name: "science",
            keywords: [
                "khoa học",
                "vật lý",
                "hóa học",
                "sinh học",
                "nghiên cứu"
            ]
        },
        {
            name: "history",
            keywords: [
                "lịch sử",
                "chiến tranh",
                "triều đại",
                "nhân vật lịch sử"
            ]
        },
        {
            name: "technology",
            keywords: [
                "công nghệ",
                "trí tuệ nhân tạo",
                "lập trình",
                "máy tính",
                "phần mềm"
            ]
        },
        {
            name: "education",
            keywords: [
                "giáo dục",
                "học tập",
                "đề thi",
                "kiến thức",
                "toán học"
            ]
        },
        {
            name: "society",
            keywords: [
                "xã hội",
                "kinh tế",
                "môi trường",
                "đời sống"
            ]
        },
        {
            name: "literature",
            keywords: [
                "văn học",
                "tác phẩm",
                "nhân vật",
                "phân tích văn",
                "nghệ thuật"
            ]
        }
    ];

    const scores = categories.map(category => ({
        category: category.name,
        score: category.keywords.reduce(
            (total, keyword) =>
                total + (text.includes(keyword) ? 1 : 0),
            0
        )
    }));

    scores.sort((a, b) => b.score - a.score);

    return scores[0].score > 0
        ? scores[0].category
        : "general";
}

/* =========================================================
   5. TẠO KẾ HOẠCH NGHIÊN CỨU
========================================================= */

function createResearchPlan(query, options = {}) {
    const analysis = analyzeQuery(query);
    const type = detectResearchType(query);

    const customTasks = Array.isArray(options.tasks)
        ? options.tasks
        : [];

    const defaultTasks = [
        "Xác định phạm vi và mục tiêu nghiên cứu.",
        "Tìm kiếm thông tin liên quan.",
        "Thu thập và phân loại các nguồn.",
        "Đối chiếu thông tin giữa các nguồn.",
        "Tổng hợp kết quả nghiên cứu.",
        "Kiểm tra những điểm chưa được xác minh."
    ];

    const tasks = (
        customTasks.length
            ? customTasks
            : defaultTasks
    ).slice(0, CONFIG.MAX_SUBTASKS);

    return {
        id: createId(),
        query: analysis.originalQuery,
        type,
        keywords: analysis.keywords,
        tasks: tasks.map((task, index) => ({
            id: index + 1,
            title: cleanText(task),
            status: "pending"
        })),
        status: "planned",
        createdAt: now()
    };
}

/* =========================================================
   6. ĐĂNG KÝ BỘ KẾT NỐI NGHIÊN CỨU
========================================================= */

function registerProvider(name, handler, options = {}) {
    const providerName = cleanText(name);

    if (!providerName) {
        throw new Error("Tên provider không hợp lệ.");
    }

    if (typeof handler !== "function") {
        throw new Error("Provider phải là một hàm.");
    }

    providers.set(providerName, {
        name: providerName,
        handler,
        description: cleanText(options.description),
        enabled: options.enabled !== false,
        registeredAt: now()
    });

    return {
        success: true,
        provider: providerName
    };
}

function unregisterProvider(name) {
    return providers.delete(cleanText(name));
}

function listProviders() {
    return Array.from(providers.values()).map(provider => ({
        name: provider.name,
        description: provider.description,
        enabled: provider.enabled,
        registeredAt: provider.registeredAt
    }));
}

/* =========================================================
   7. TÌM KIẾM THÔNG TIN
========================================================= */

async function searchProvider(name, query, options = {}) {
    const provider = providers.get(cleanText(name));

    if (!provider || !provider.enabled) {
        throw new Error("Provider không tồn tại hoặc đang bị tắt.");
    }

    const result = await provider.handler({
        query: limitText(query),
        options
    });

    if (!Array.isArray(result)) {
        throw new Error("Provider phải trả về một mảng kết quả.");
    }

    return result
        .slice(0, CONFIG.MAX_SOURCES)
        .map(item => ({
            title: limitText(item.title, 500),
            url: limitText(item.url, 2000),
            content: limitText(
                item.content,
                CONFIG.MAX_SOURCE_CONTENT
            ),
            provider: cleanText(name),
            publishedAt: item.publishedAt || null
        }));
}

async function searchAllProviders(query, options = {}) {
    const available = Array.from(providers.values())
        .filter(provider => provider.enabled);

    if (available.length === 0) {
        return {
            success: false,
            message: "Chưa có bộ kết nối tìm kiếm nào được đăng ký.",
            sources: []
        };
    }

    const results = await Promise.allSettled(
        available.map(provider =>
            searchProvider(provider.name, query, options)
        )
    );

    const sources = [];

    const errors = [];

    results.forEach((result, index) => {
        if (result.status === "fulfilled") {
            sources.push(...result.value);
        } else {
            errors.push({
                provider: available[index].name,
                error: result.reason?.message || "Lỗi không xác định."
            });
        }
    });

    return {
        success: sources.length > 0,
        sources: sources.slice(0, CONFIG.MAX_SOURCES),
        errors,
        providerCount: available.length
    };
}

/* =========================================================
   8. ĐÁNH GIÁ NGUỒN
========================================================= */

function evaluateSources(sources = []) {
    const validSources = sources.filter(source =>
        source &&
        cleanText(source.title) &&
        cleanText(source.content)
    );

    const uniqueUrls = new Set(
        validSources
            .map(source => cleanText(source.url))
            .filter(Boolean)
    );

    return {
        totalSources: sources.length,
        validSources: validSources.length,
        uniqueSources: uniqueUrls.size,
        invalidSources: sources.length - validSources.length,
        hasSources: validSources.length > 0
    };
}

/* =========================================================
   9. SO SÁNH NGUỒN
========================================================= */

function compareSources(sources = []) {
    const results = [];

    for (let i = 0; i < sources.length; i++) {
        for (let j = i + 1; j < sources.length; j++) {
            const first = cleanText(sources[i].content)
                .toLowerCase();

            const second = cleanText(sources[j].content)
                .toLowerCase();

            const firstWords = new Set(
                first.split(/\s+/).filter(Boolean)
            );

            const secondWords = new Set(
                second.split(/\s+/).filter(Boolean)
            );

            const common = [...firstWords].filter(
                word => secondWords.has(word)
            ).length;

            const total = new Set([
                ...firstWords,
                ...secondWords
            ]).size;

            const similarity = total > 0
                ? common / total
                : 0;

            results.push({
                sourceA: i,
                sourceB: j,
                similarity: Number(similarity.toFixed(3))
            });
        }
    }

    return results;
}

/* =========================================================
   10. TỔNG HỢP NGHIÊN CỨU
========================================================= */

function synthesizeResearch(query, sources = []) {
    const validSources = sources.filter(source =>
        cleanText(source.content)
    );

    if (validSources.length === 0) {
        return {
            success: false,
            summary: "",
            message: "Không có dữ liệu nguồn để tổng hợp."
        };
    }

    const sourceSummaries = validSources.map(
        (source, index) => ({
            number: index + 1,
            title: source.title,
            url: source.url,
            content: limitText(
                source.content,
                3000
            )
        })
    );

    return {
        success: true,
        query,
        sourceCount: validSources.length,
        sourceSummaries,
        message:
            "Đã chuẩn bị dữ liệu nguồn. Cần mô hình AI thực sự để viết bản tổng hợp có suy luận."
    };
}

/* =========================================================
   11. CHẠY MỘT CUỘC NGHIÊN CỨU
========================================================= */

async function conductResearch(query, options = {}) {
    const plan = createResearchPlan(query, options);

    activeResearch.set(plan.id, {
        ...plan,
        status: "running"
    });

    try {
        const searchResult = await searchAllProviders(
            query,
            options
        );

        const evaluation = evaluateSources(
            searchResult.sources
        );

        const comparison = compareSources(
            searchResult.sources
        );

        const synthesis = synthesizeResearch(
            query,
            searchResult.sources
        );

        const result = {
            id: plan.id,
            query: plan.query,
            type: plan.type,
            plan,
            search: searchResult,
            evaluation,
            comparison,
            synthesis,
            status: searchResult.success
                ? "completed"
                : "incomplete",
            completedAt: now()
        };

        saveResearchHistory(result);

        activeResearch.delete(plan.id);

        return result;

    } catch (error) {
        const failedResult = {
            id: plan.id,
            query: plan.query,
            status: "failed",
            error: error.message,
            completedAt: now()
        };

        saveResearchHistory(failedResult);

        activeResearch.delete(plan.id);

        throw error;
    }
}

/* =========================================================
   12. LƯU LỊCH SỬ
========================================================= */

function saveResearchHistory(result) {
    researchHistory.set(result.id, result);

    while (researchHistory.size > CONFIG.MAX_HISTORY) {
        const oldest = researchHistory.keys().next().value;
        researchHistory.delete(oldest);
    }
}

function getResearchHistory(limit = 30) {
    return Array.from(researchHistory.values())
        .slice(-Math.max(1, limit))
        .reverse();
}

function getResearchById(id) {
    return researchHistory.get(id) || null;
}

function deleteResearch(id) {
    return researchHistory.delete(id);
}

function clearResearchHistory() {
    researchHistory.clear();
    return true;
}

/* =========================================================
   13. TRẠNG THÁI HỆ THỐNG
========================================================= */

function getResearchStatus() {
    return {
        name: "AI Universe Research Core",
        version: "1.0.0",
        status: "ready",
        registeredProviders: providers.size,
        historyCount: researchHistory.size,
        activeResearchCount: activeResearch.size,
        capabilities: [
            "query_analysis",
            "research_planning",
            "provider_management",
            "source_collection",
            "source_evaluation",
            "source_comparison",
            "research_synthesis",
            "history_management"
        ]
    };
}

/* =========================================================
   14. EXPORT
========================================================= */

module.exports = {
    analyzeQuery,
    detectResearchType,
    createResearchPlan,

    registerProvider,
    unregisterProvider,
    listProviders,

    searchProvider,
    searchAllProviders,

    evaluateSources,
    compareSources,
    synthesizeResearch,

    conductResearch,

    getResearchHistory,
    getResearchById,
    deleteResearch,
    clearResearchHistory,

    getResearchStatus
};