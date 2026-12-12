"use strict";

/* =========================================================
   AI UNIVERSE — CREATION CORE
   Version: 1.0.0

   Trung tâm sáng tạo và quản lý nội dung.
   Chưa phải mô hình AI sinh văn bản thực sự.
========================================================= */

const crypto = require("crypto");

/* =========================================================
   1. CẤU HÌNH
========================================================= */

const CONFIG = {
    MAX_INPUT_LENGTH: 50000,
    MAX_PROJECTS: 500,
    MAX_VERSIONS: 100,
    MAX_HISTORY: 500,
    MAX_OUTLINE_ITEMS: 100
};

const projects = new Map();
const creationHistory = new Map();
const generators = new Map();

/* =========================================================
   2. TIỆN ÍCH
========================================================= */

function createId() {
    return crypto.randomUUID();
}

function cleanText(value) {
    return String(value ?? "").trim();
}

function limitText(value, max = CONFIG.MAX_INPUT_LENGTH) {
    return cleanText(value).slice(0, max);
}

function now() {
    return new Date().toISOString();
}

function ensureProjectLimit() {
    if (projects.size >= CONFIG.MAX_PROJECTS) {
        throw new Error("Đã đạt giới hạn số dự án.");
    }
}

/* =========================================================
   3. PHÂN LOẠI NỘI DUNG
========================================================= */

function detectContentType(input) {
    const text = cleanText(input).toLowerCase();

    const types = [
        {
            type: "novel",
            keywords: ["tiểu thuyết", "truyện dài", "chương truyện"]
        },
        {
            type: "story",
            keywords: ["truyện ngắn", "sáng tác truyện", "cốt truyện"]
        },
        {
            type: "essay",
            keywords: ["bài luận", "nghị luận", "bài văn"]
        },
        {
            type: "literature",
            keywords: ["phân tích tác phẩm", "phân tích nhân vật", "văn học"]
        },
        {
            type: "script",
            keywords: ["kịch bản", "lời thoại", "phim"]
        },
        {
            type: "presentation",
            keywords: ["thuyết trình", "slide", "bài trình bày"]
        },
        {
            type: "report",
            keywords: ["báo cáo", "tổng kết", "bản báo cáo"]
        },
        {
            type: "editing",
            keywords: ["chỉnh sửa", "biên tập", "viết lại"]
        }
    ];

    const scores = types.map(item => ({
        type: item.type,
        score: item.keywords.filter(
            keyword => text.includes(keyword)
        ).length
    }));

    scores.sort((a, b) => b.score - a.score);

    return scores[0].score > 0
        ? scores[0].type
        : "general";
}

/* =========================================================
   4. TẠO YÊU CẦU SÁNG TÁC
========================================================= */

function createCreationRequest(options = {}) {
    const prompt = limitText(options.prompt);

    if (!prompt) {
        throw new Error("Nội dung yêu cầu không được để trống.");
    }

    return {
        id: createId(),
        prompt,
        type: options.type || detectContentType(prompt),
        genre: cleanText(options.genre),
        tone: cleanText(options.tone),
        audience: cleanText(options.audience),
        length: cleanText(options.length),
        constraints: Array.isArray(options.constraints)
            ? options.constraints.map(cleanText).filter(Boolean)
            : [],
        createdAt: now()
    };
}

/* =========================================================
   5. TẠO DÀN Ý
========================================================= */

function createOutline(options = {}) {
    const topic = limitText(options.topic, 10000);

    if (!topic) {
        throw new Error("Chủ đề không được để trống.");
    }

    const customItems = Array.isArray(options.items)
        ? options.items
        : [];

    const items = customItems.length
        ? customItems
        : [
            "Giới thiệu chủ đề",
            "Triển khai nội dung chính",
            "Phân tích các luận điểm",
            "Đánh giá và mở rộng",
            "Kết luận"
        ];

    return {
        id: createId(),
        topic,
        items: items
            .slice(0, CONFIG.MAX_OUTLINE_ITEMS)
            .map((item, index) => ({
                id: index + 1,
                title: cleanText(item),
                completed: false
            })),
        createdAt: now()
    };
}

/* =========================================================
   6. ĐĂNG KÝ BỘ SINH NỘI DUNG
========================================================= */

function registerGenerator(name, handler, options = {}) {
    const generatorName = cleanText(name);

    if (!generatorName) {
        throw new Error("Tên generator không hợp lệ.");
    }

    if (typeof handler !== "function") {
        throw new Error("Generator phải là một hàm.");
    }

    generators.set(generatorName, {
        name: generatorName,
        handler,
        description: cleanText(options.description),
        enabled: options.enabled !== false,
        registeredAt: now()
    });

    return {
        success: true,
        name: generatorName
    };
}

function unregisterGenerator(name) {
    return generators.delete(cleanText(name));
}

function listGenerators() {
    return Array.from(generators.values()).map(item => ({
        name: item.name,
        description: item.description,
        enabled: item.enabled,
        registeredAt: item.registeredAt
    }));
}

/* =========================================================
   7. GỌI BỘ SINH NỘI DUNG
========================================================= */

async function generateContent(options = {}) {
    const request = createCreationRequest(options);

    const generatorName = cleanText(options.generator);

    const generator = generators.get(generatorName);

    if (!generator || !generator.enabled) {
        return {
            success: false,
            request,
            content: null,
            message:
                "Chưa có mô hình sinh nội dung được kết nối. Yêu cầu đã được chuẩn hóa."
        };
    }

    const result = await generator.handler({
        request,
        prompt: request.prompt,
        type: request.type,
        genre: request.genre,
        tone: request.tone,
        audience: request.audience,
        length: request.length,
        constraints: request.constraints
    });

    const content = limitText(
        typeof result === "string"
            ? result
            : result?.content
    );

    if (!content) {
        throw new Error("Generator không trả về nội dung hợp lệ.");
    }

    const record = {
        id: createId(),
        requestId: request.id,
        type: request.type,
        content,
        generator: generatorName,
        createdAt: now()
    };

    saveCreationHistory(record);

    return {
        success: true,
        request,
        result: record
    };
}

/* =========================================================
   8. CHỈNH SỬA VĂN BẢN
========================================================= */

async function editContent(options = {}) {
    const content = limitText(options.content);

    const instruction = limitText(
        options.instruction,
        10000
    );

    if (!content) {
        throw new Error("Không có văn bản cần chỉnh sửa.");
    }

    if (!instruction) {
        throw new Error("Chưa có yêu cầu chỉnh sửa.");
    }

    const generatorName = cleanText(options.generator);

    const generator = generators.get(generatorName);

    if (!generator || !generator.enabled) {
        return {
            success: false,
            content,
            message:
                "Chưa có mô hình AI chỉnh sửa văn bản được kết nối."
        };
    }

    const result = await generator.handler({
        action: "edit",
        content,
        instruction
    });

    const edited = limitText(
        typeof result === "string"
            ? result
            : result?.content
    );

    if (!edited) {
        throw new Error("Không nhận được văn bản sau chỉnh sửa.");
    }

    return {
        success: true,
        original: content,
        edited,
        instruction
    };
}

/* =========================================================
   9. PHÂN TÍCH VĂN BẢN CƠ BẢN
========================================================= */

function analyzeText(content) {
    const text = limitText(content);

    if (!text) {
        throw new Error("Không có văn bản để phân tích.");
    }

    const words = text.split(/\s+/).filter(Boolean);

    const sentences = text
        .split(/[.!?。！？]+/)
        .map(item => item.trim())
        .filter(Boolean);

    const paragraphs = text
        .split(/\n\s*\n/)
        .map(item => item.trim())
        .filter(Boolean);

    return {
        characterCount: text.length,
        wordCount: words.length,
        sentenceCount: sentences.length,
        paragraphCount: paragraphs.length,
        averageWordsPerSentence: sentences.length
            ? Number((words.length / sentences.length).toFixed(2))
            : 0,
        type: detectContentType(text)
    };
}

/* =========================================================
   10. KIỂM TRA TÍNH NHẤT QUÁN
========================================================= */

function checkConsistency(sections = []) {
    if (!Array.isArray(sections)) {
        throw new Error("Danh sách nội dung không hợp lệ.");
    }

    const normalized = sections.map((section, index) => ({
        index,
        title: cleanText(section.title),
        content: limitText(section.content)
    }));

    const emptySections = normalized
        .filter(item => !item.content)
        .map(item => item.index);

    const repeatedTitles = [];

    const seenTitles = new Set();

    for (const section of normalized) {
        const title = section.title.toLowerCase();

        if (!title) continue;

        if (seenTitles.has(title)) {
            repeatedTitles.push(section.title);
        }

        seenTitles.add(title);
    }

    return {
        sectionCount: normalized.length,
        emptySections,
        repeatedTitles,
        structurallyComplete:
            emptySections.length === 0
    };
}

/* =========================================================
   11. QUẢN LÝ DỰ ÁN SÁNG TÁC
========================================================= */

function createProject(options = {}) {
    ensureProjectLimit();

    const title = limitText(options.title, 500);

    if (!title) {
        throw new Error("Tên dự án không được để trống.");
    }

    const project = {
        id: createId(),
        title,
        description: limitText(options.description, 5000),
        type: options.type || "general",
        genre: cleanText(options.genre),
        sections: [],
        versions: [],
        createdAt: now(),
        updatedAt: now()
    };

    projects.set(project.id, project);

    return {
        ...project
    };
}

function getProject(id) {
    const project = projects.get(id);

    return project
        ? JSON.parse(JSON.stringify(project))
        : null;
}

function listProjects() {
    return Array.from(projects.values()).map(project => ({
        id: project.id,
        title: project.title,
        type: project.type,
        genre: project.genre,
        sectionCount: project.sections.length,
        versionCount: project.versions.length,
        updatedAt: project.updatedAt
    }));
}

function updateProject(id, updates = {}) {
    const project = projects.get(id);

    if (!project) {
        throw new Error("Không tìm thấy dự án.");
    }

    if (updates.title !== undefined) {
        project.title = limitText(updates.title, 500);
    }

    if (updates.description !== undefined) {
        project.description = limitText(
            updates.description,
            5000
        );
    }

    if (updates.genre !== undefined) {
        project.genre = cleanText(updates.genre);
    }

    project.updatedAt = now();

    return getProject(id);
}

function deleteProject(id) {
    return projects.delete(id);
}

/* =========================================================
   12. QUẢN LÝ CÁC PHẦN NỘI DUNG
========================================================= */

function addSection(projectId, options = {}) {
    const project = projects.get(projectId);

    if (!project) {
        throw new Error("Không tìm thấy dự án.");
    }

    const title = limitText(options.title, 500);
    const content = limitText(options.content);

    if (!title) {
        throw new Error("Tên phần nội dung không hợp lệ.");
    }

    const section = {
        id: createId(),
        title,
        content,
        order: project.sections.length + 1,
        createdAt: now(),
        updatedAt: now()
    };

    project.sections.push(section);
    project.updatedAt = now();

    return {
        ...section
    };
}

function updateSection(projectId, sectionId, updates = {}) {
    const project = projects.get(projectId);

    if (!project) {
        throw new Error("Không tìm thấy dự án.");
    }

    const section = project.sections.find(
        item => item.id === sectionId
    );

    if (!section) {
        throw new Error("Không tìm thấy phần nội dung.");
    }

    if (updates.title !== undefined) {
        section.title = limitText(updates.title, 500);
    }

    if (updates.content !== undefined) {
        section.content = limitText(updates.content);
    }

    section.updatedAt = now();
    project.updatedAt = now();

    return {
        ...section
    };
}

function deleteSection(projectId, sectionId) {
    const project = projects.get(projectId);

    if (!project) return false;

    const index = project.sections.findIndex(
        item => item.id === sectionId
    );

    if (index === -1) return false;

    project.sections.splice(index, 1);

    project.sections.forEach((section, position) => {
        section.order = position + 1;
    });

    project.updatedAt = now();

    return true;
}

/* =========================================================
   13. QUẢN LÝ PHIÊN BẢN
========================================================= */

function createVersion(projectId, note = "") {
    const project = projects.get(projectId);

    if (!project) {
        throw new Error("Không tìm thấy dự án.");
    }

    if (project.versions.length >= CONFIG.MAX_VERSIONS) {
        project.versions.shift();
    }

    const version = {
        id: createId(),
        note: limitText(note, 1000),
        sections: JSON.parse(
            JSON.stringify(project.sections)
        ),
        createdAt: now()
    };

    project.versions.push(version);
    project.updatedAt = now();

    return version;
}

function restoreVersion(projectId, versionId) {
    const project = projects.get(projectId);

    if (!project) {
        throw new Error("Không tìm thấy dự án.");
    }

    const version = project.versions.find(
        item => item.id === versionId
    );

    if (!version) {
        throw new Error("Không tìm thấy phiên bản.");
    }

    project.sections = JSON.parse(
        JSON.stringify(version.sections)
    );

    project.updatedAt = now();

    return getProject(projectId);
}

/* =========================================================
   14. LỊCH SỬ SÁNG TẠO
========================================================= */

function saveCreationHistory(record) {
    creationHistory.set(record.id, record);

    while (creationHistory.size > CONFIG.MAX_HISTORY) {
        const oldest = creationHistory.keys().next().value;
        creationHistory.delete(oldest);
    }
}

function getCreationHistory(limit = 50) {
    return Array.from(creationHistory.values())
        .slice(-Math.max(1, limit))
        .reverse();
}

function getCreationRecord(id) {
    return creationHistory.get(id) || null;
}

function deleteCreationRecord(id) {
    return creationHistory.delete(id);
}

function clearCreationHistory() {
    creationHistory.clear();
    return true;
}

/* =========================================================
   15. THỐNG KÊ
========================================================= */

function getCreationStats() {
    const records = Array.from(
        creationHistory.values()
    );

    const types = {};

    for (const record of records) {
        types[record.type] = (types[record.type] || 0) + 1;
    }

    return {
        totalCreations: records.length,
        totalProjects: projects.size,
        totalGenerators: generators.size,
        types
    };
}

/* =========================================================
   16. TRẠNG THÁI HỆ THỐNG
========================================================= */

function getCreationStatus() {
    return {
        name: "AI Universe Creation Core",
        version: "1.0.0",
        status: "ready",
        projects: projects.size,
        history: creationHistory.size,
        generators: generators.size,

        capabilities: [
            "content_classification",
            "creation_request",
            "outline_generation",
            "content_generation_gateway",
            "content_editing_gateway",
            "text_analysis",
            "consistency_checking",
            "project_management",
            "section_management",
            "version_management",
            "creation_history"
        ]
    };
}

/* =========================================================
   17. EXPORT
========================================================= */

module.exports = {
    detectContentType,
    createCreationRequest,
    createOutline,

    registerGenerator,
    unregisterGenerator,
    listGenerators,

    generateContent,
    editContent,
    analyzeText,
    checkConsistency,

    createProject,
    getProject,
    listProjects,
    updateProject,
    deleteProject,

    addSection,
    updateSection,
    deleteSection,

    createVersion,
    restoreVersion,

    getCreationHistory,
    getCreationRecord,
    deleteCreationRecord,
    clearCreationHistory,

    getCreationStats,
    getCreationStatus
};