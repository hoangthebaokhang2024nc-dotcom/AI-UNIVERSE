"use strict";

/* =====================================================
   AI UNIVERSE
   REASONING ENGINE
   Version 1.0.0
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = {

    maxInputLength: 12000,

    maxTasks: 20,

    maxSteps: 30,

    version: "1.0.0"

};


/* =====================================================
   2. REASONING CATEGORIES
===================================================== */

const reasoningTypes = {

    mathematical: {
        name: "Suy luận toán học",
        description: "Phân tích bài toán và các dữ kiện."
    },

    logical: {
        name: "Suy luận logic",
        description: "Phân tích quan hệ và tính nhất quán."
    },

    analytical: {
        name: "Phân tích vấn đề",
        description: "Chia vấn đề thành các thành phần."
    },

    creative: {
        name: "Tư duy sáng tạo",
        description: "Tìm kiếm nhiều hướng tiếp cận."
    },

    research: {
        name: "Suy luận nghiên cứu",
        description: "Đánh giá thông tin và bằng chứng."
    },

    technical: {
        name: "Suy luận kỹ thuật",
        description: "Phân tích hệ thống và giải pháp."
    },

    general: {
        name: "Suy luận tổng quát",
        description: "Xử lý yêu cầu thuộc nhiều lĩnh vực."
    }

};


/* =====================================================
   3. NORMALIZE INPUT
===================================================== */

function normalizeInput(input) {

    if (typeof input !== "string") {

        throw new Error("Dữ liệu đầu vào không hợp lệ.");

    }

    const clean = input
        .normalize("NFC")
        .trim();

    if (!clean) {

        throw new Error("Nội dung đầu vào đang trống.");

    }

    if (clean.length > CONFIG.maxInputLength) {

        throw new Error("Nội dung vượt quá giới hạn.");

    }

    return clean;

}


/* =====================================================
   4. DETECT REASONING TYPE
===================================================== */

function detectReasoningType(message, primaryTask = "general") {

    const text = message.toLowerCase();

    if (
        primaryTask === "reasoning" ||
        /toán|phương trình|đạo hàm|tích phân|vectơ|xác suất|chứng minh/.test(text)
    ) {

        return "mathematical";

    }

    if (
        /logic|suy luận|đúng sai|mâu thuẫn|quy luật/.test(text)
    ) {

        return "logical";

    }

    if (
        primaryTask === "coding" ||
        /lập trình|code|thuật toán|debug|lỗi phần mềm/.test(text)
    ) {

        return "technical";

    }

    if (
        primaryTask === "research" ||
        /nghiên cứu|phân tích dữ liệu|bằng chứng|khảo sát/.test(text)
    ) {

        return "research";

    }

    if (
        primaryTask === "writing" ||
        /sáng tác|ý tưởng|cốt truyện|thiết kế/.test(text)
    ) {

        return "creative";

    }

    if (
        /phân tích|đánh giá|nguyên nhân|so sánh/.test(text)
    ) {

        return "analytical";

    }

    return "general";

}


/* =====================================================
   5. EXTRACT INFORMATION
===================================================== */

function extractInformation(message) {

    const sentences = message

        .split(/[.!?\n]+/)

        .map(item => item.trim())

        .filter(Boolean);

    const numbers = message.match(
        /-?\d+(?:[.,]\d+)?/g
    ) || [];

    const questions = sentences.filter(sentence => {

        return /\?|tại sao|như thế nào|bao nhiêu|làm sao|vì sao/i
            .test(sentence);

    });

    return {

        sentenceCount: sentences.length,

        sentences,

        numbers,

        questions

    };

}


/* =====================================================
   6. IDENTIFY OBJECTIVES
===================================================== */

function identifyObjectives(message) {

    const text = message.toLowerCase();

    const objectives = [];

    const patterns = [

        {
            keywords: ["giải", "tính", "tìm x", "tìm nghiệm"],
            objective: "Tìm lời giải hoặc kết quả."
        },

        {
            keywords: ["phân tích", "đánh giá", "so sánh"],
            objective: "Phân tích và đánh giá thông tin."
        },

        {
            keywords: ["viết", "sáng tác", "tạo ra"],
            objective: "Tạo nội dung mới."
        },

        {
            keywords: ["nghiên cứu", "tìm hiểu"],
            objective: "Thu thập và tổng hợp kiến thức."
        },

        {
            keywords: ["sửa", "debug", "khắc phục"],
            objective: "Phát hiện và xử lý vấn đề."
        },

        {
            keywords: ["giải thích", "trình bày"],
            objective: "Giải thích một vấn đề."
        }

    ];

    for (const pattern of patterns) {

        if (
            pattern.keywords.some(keyword =>
                text.includes(keyword)
            )
        ) {

            objectives.push(pattern.objective);

        }

    }

    if (objectives.length === 0) {

        objectives.push("Hiểu và xử lý yêu cầu tổng quát.");

    }

    return [...new Set(objectives)];

}


/* =====================================================
   7. DECOMPOSE TASK
===================================================== */

function decomposeTask(message, reasoningType) {

    const tasks = [

        {
            id: 1,
            name: "Tiếp nhận dữ liệu",
            description: "Xác định nội dung yêu cầu."
        },

        {
            id: 2,
            name: "Phân tích ngôn ngữ",
            description: "Xác định ý nghĩa và mục tiêu."
        },

        {
            id: 3,
            name: "Phân loại vấn đề",
            description: reasoningTypes[reasoningType].name
        },

        {
            id: 4,
            name: "Xác định dữ kiện",
            description: "Thu thập các thông tin có sẵn."
        },

        {
            id: 5,
            name: "Xây dựng hướng giải quyết",
            description: "Chuẩn bị phương pháp xử lý."
        },

        {
            id: 6,
            name: "Kiểm tra tính nhất quán",
            description: "Kiểm tra sự phù hợp của kế hoạch."
        },

        {
            id: 7,
            name: "Chuẩn bị kết quả",
            description: "Chuyển dữ liệu sang bước xử lý tiếp theo."
        }

    ];

    return tasks.slice(0, CONFIG.maxTasks);

}


/* =====================================================
   8. BUILD REASONING PLAN
===================================================== */

function buildReasoningPlan({

    message,

    primaryTask = "general"

}) {

    const cleanMessage = normalizeInput(message);

    const reasoningType = detectReasoningType(
        cleanMessage,
        primaryTask
    );

    const information = extractInformation(cleanMessage);

    const objectives = identifyObjectives(cleanMessage);

    const tasks = decomposeTask(
        cleanMessage,
        reasoningType
    );

    return {

        engine: "AI UNIVERSE REASONING ENGINE",

        version: CONFIG.version,

        reasoningType,

        reasoningTypeName: reasoningTypes[reasoningType].name,

        objectives,

        information: {

            sentenceCount: information.sentenceCount,

            numbers: information.numbers,

            questions: information.questions

        },

        tasks,

        status: "plan_created",

        note: "Đây là kế hoạch phân tích theo quy tắc, chưa phải suy luận của mô hình AI."

    };

}


/* =====================================================
   9. CHECK PLAN
===================================================== */

function validateReasoningPlan(plan) {

    if (!plan || !Array.isArray(plan.tasks)) {

        return {

            valid: false,

            errors: ["Kế hoạch không hợp lệ."]

        };

    }

    const errors = [];

    if (plan.tasks.length === 0) {

        errors.push("Kế hoạch không có nhiệm vụ.");

    }

    if (plan.tasks.length > CONFIG.maxSteps) {

        errors.push("Số lượng bước vượt quá giới hạn.");

    }

    if (!reasoningTypes[plan.reasoningType]) {

        errors.push("Loại suy luận không hợp lệ.");

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   10. ENGINE STATUS
===================================================== */

function getReasoningStatus() {

    return {

        name: "Reasoning Engine",

        version: CONFIG.version,

        status: "online",

        reasoningTypes: Object.keys(reasoningTypes),

        maxTasks: CONFIG.maxTasks

    };

}


/* =====================================================
   11. EXPORT
===================================================== */

module.exports = {

    reasoningTypes,

    buildReasoningPlan,

    validateReasoningPlan,

    detectReasoningType,

    extractInformation,

    identifyObjectives,

    getReasoningStatus

};