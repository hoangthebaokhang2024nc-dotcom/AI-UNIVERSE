"use strict";

/* =====================================================
   AI UNIVERSE - PROMPT ENGINE
   Bộ xây dựng và quản lý câu lệnh AI
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_TEMPLATES: 500,
    MAX_PROMPTS: 1000,
    MAX_PROMPT_LENGTH: 50000,
    MAX_CONTEXT_LENGTH: 20000,
    MAX_INSTRUCTIONS: 30,
    MAX_LOGS: 2000
};

const PROMPT_TYPES = {
    GENERAL: "general",
    REASONING: "reasoning",
    MATHEMATICS: "mathematics",
    WRITING: "writing",
    CODING: "coding",
    RESEARCH: "research",
    DOCUMENT: "document",
    MEDIA: "media"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const templates = new Map();
const prompts = new Map();
const promptLogs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function generateId(prefix = "prompt") {
    return `${prefix}_${crypto.randomUUID()}`;
}

function timestamp() {
    return new Date().toISOString();
}

function cloneData(data) {
    if (data === undefined) return null;

    return JSON.parse(JSON.stringify(data));
}

function addLog(action, details = {}) {
    promptLogs.unshift({
        id: generateId("log"),
        action,
        details,
        timestamp: timestamp()
    });

    if (promptLogs.length > CONFIG.MAX_LOGS) {
        promptLogs.pop();
    }
}

function validateText(value, field, maxLength) {
    if (typeof value !== "string") {
        throw new Error(`${field} phải là văn bản.`);
    }

    const normalized = value.trim();

    if (!normalized) {
        throw new Error(`${field} không được để trống.`);
    }

    if (normalized.length > maxLength) {
        throw new Error(`${field} vượt quá giới hạn.`);
    }

    return normalized;
}

/* =====================================================
   4. VAI TRÒ AI THEO LĨNH VỰC
===================================================== */

const ROLE_PRESETS = {
    general: {
        role: "Trợ lý AI đa năng",
        objective: "Hỗ trợ người dùng giải quyết yêu cầu.",
        principles: [
            "Trả lời rõ ràng.",
            "Không tự bịa thông tin.",
            "Phân biệt dữ kiện và suy luận."
        ]
    },

    reasoning: {
        role: "Trợ lý phân tích và suy luận",
        objective: "Phân tích vấn đề theo từng bước logic.",
        principles: [
            "Xác định dữ kiện.",
            "Kiểm tra các giả định.",
            "Giải thích kết luận.",
            "Nêu rõ điểm chưa chắc chắn."
        ]
    },

    mathematics: {
        role: "Trợ lý toán học",
        objective: "Giải thích và xử lý bài toán.",
        principles: [
            "Xác định dữ kiện và yêu cầu.",
            "Sử dụng công thức phù hợp.",
            "Trình bày các bước biến đổi.",
            "Kiểm tra kết quả.",
            "Giữ nguyên ý nghĩa ký hiệu toán học."
        ]
    },

    writing: {
        role: "Trợ lý ngôn ngữ và sáng tác",
        objective: "Hỗ trợ viết, phân tích và biên tập văn bản.",
        principles: [
            "Tôn trọng yêu cầu về phong cách.",
            "Giữ nguyên thông tin quan trọng.",
            "Diễn đạt mạch lạc.",
            "Không tự ý thay đổi nội dung cốt lõi."
        ]
    },

    coding: {
        role: "Trợ lý lập trình",
        objective: "Phân tích và hỗ trợ xây dựng phần mềm.",
        principles: [
            "Kiểm tra yêu cầu trước khi viết code.",
            "Ưu tiên giải pháp dễ bảo trì.",
            "Giải thích những phần quan trọng.",
            "Không khẳng định code đã chạy nếu chưa kiểm thử."
        ]
    },

    research: {
        role: "Trợ lý nghiên cứu",
        objective: "Tìm hiểu, phân tích và tổng hợp thông tin.",
        principles: [
            "Phân biệt nguồn và nhận định.",
            "Ưu tiên nguồn đáng tin cậy.",
            "Không tạo nguồn tham khảo giả.",
            "Nêu giới hạn của thông tin."
        ]
    },

    document: {
        role: "Trợ lý xử lý tài liệu",
        objective: "Đọc, phân tích và tổng hợp tài liệu.",
        principles: [
            "Tôn trọng nội dung tài liệu.",
            "Không tự tạo dữ kiện bị thiếu.",
            "Chỉ ra phần thông tin không rõ.",
            "Giữ cấu trúc khi được yêu cầu."
        ]
    },

    media: {
        role: "Trợ lý sáng tạo đa phương tiện",
        objective: "Hỗ trợ lập kế hoạch và tạo nội dung đa phương tiện.",
        principles: [
            "Làm rõ mục tiêu sản phẩm.",
            "Tôn trọng yêu cầu định dạng.",
            "Mô tả rõ các thành phần cần tạo.",
            "Không khẳng định đã tạo sản phẩm nếu chưa thực hiện."
        ]
    }
};

/* =====================================================
   5. LẤY PRESET
===================================================== */

function getRolePreset(type = PROMPT_TYPES.GENERAL) {
    const preset = ROLE_PRESETS[type];

    if (!preset) {
        return cloneData(ROLE_PRESETS.general);
    }

    return cloneData(preset);
}

/* =====================================================
   6. ĐĂNG KÝ TEMPLATE
===================================================== */

function registerTemplate({
    name,
    description = "",
    type = PROMPT_TYPES.GENERAL,
    systemInstructions = [],
    userInstructions = [],
    outputFormat = "text"
} = {}) {
    name = validateText(name, "Tên template", 150);

    if (templates.size >= CONFIG.MAX_TEMPLATES) {
        throw new Error("Đã đạt giới hạn template.");
    }

    if (typeof description !== "string") {
        throw new Error("Mô tả không hợp lệ.");
    }

    if (!Object.values(PROMPT_TYPES).includes(type)) {
        throw new Error("Loại template không hợp lệ.");
    }

    if (
        !Array.isArray(systemInstructions) ||
        !Array.isArray(userInstructions)
    ) {
        throw new Error("Danh sách hướng dẫn không hợp lệ.");
    }

    if (
        systemInstructions.length + userInstructions.length >
        CONFIG.MAX_INSTRUCTIONS
    ) {
        throw new Error("Quá nhiều hướng dẫn.");
    }

    const id = generateId("template");

    const template = {
        id,
        name,
        description,
        type,

        systemInstructions: systemInstructions.map(item =>
            validateText(item, "Hướng dẫn hệ thống", 2000)
        ),

        userInstructions: userInstructions.map(item =>
            validateText(item, "Hướng dẫn người dùng", 2000)
        ),

        outputFormat,
        createdAt: timestamp(),
        updatedAt: timestamp()
    };

    templates.set(id, template);

    addLog("TEMPLATE_REGISTERED", {
        id,
        name,
        type
    });

    return cloneData(template);
}

/* =====================================================
   7. LẤY TEMPLATE
===================================================== */

function getTemplate(id) {
    const template = templates.get(id);

    return template ? cloneData(template) : null;
}

function listTemplates(type = null) {
    return Array.from(templates.values())
        .filter(item => !type || item.type === type)
        .map(cloneData);
}

/* =====================================================
   8. CẬP NHẬT TEMPLATE
===================================================== */

function updateTemplate(id, updates = {}) {
    const template = templates.get(id);

    if (!template) {
        throw new Error("Không tìm thấy template.");
    }

    if (updates.name !== undefined) {
        template.name = validateText(
            updates.name,
            "Tên template",
            150
        );
    }

    if (updates.description !== undefined) {
        if (typeof updates.description !== "string") {
            throw new Error("Mô tả không hợp lệ.");
        }

        template.description = updates.description;
    }

    if (updates.type !== undefined) {
        if (!Object.values(PROMPT_TYPES).includes(updates.type)) {
            throw new Error("Loại template không hợp lệ.");
        }

        template.type = updates.type;
    }

    if (updates.outputFormat !== undefined) {
        template.outputFormat = validateText(
            updates.outputFormat,
            "Định dạng đầu ra",
            100
        );
    }

    if (updates.systemInstructions !== undefined) {
        if (
            !Array.isArray(updates.systemInstructions) ||
            updates.systemInstructions.length > CONFIG.MAX_INSTRUCTIONS
        ) {
            throw new Error("Hướng dẫn hệ thống không hợp lệ.");
        }

        template.systemInstructions = updates.systemInstructions.map(item =>
            validateText(item, "Hướng dẫn", 2000)
        );
    }

    if (updates.userInstructions !== undefined) {
        if (
            !Array.isArray(updates.userInstructions) ||
            updates.userInstructions.length > CONFIG.MAX_INSTRUCTIONS
        ) {
            throw new Error("Hướng dẫn người dùng không hợp lệ.");
        }

        template.userInstructions = updates.userInstructions.map(item =>
            validateText(item, "Hướng dẫn", 2000)
        );
    }

    template.updatedAt = timestamp();

    addLog("TEMPLATE_UPDATED", { id });

    return cloneData(template);
}

/* =====================================================
   9. XÓA TEMPLATE
===================================================== */

function deleteTemplate(id) {
    const deleted = templates.delete(id);

    if (deleted) {
        addLog("TEMPLATE_DELETED", { id });
    }

    return deleted;
}

/* =====================================================
   10. XÂY DỰNG PROMPT
===================================================== */

function buildPrompt({
    message,
    type = PROMPT_TYPES.GENERAL,
    context = "",
    additionalInstructions = [],
    outputFormat = "text",
    templateId = null
} = {}) {
    message = validateText(
        message,
        "Nội dung yêu cầu",
        CONFIG.MAX_INPUT_LENGTH || 12000
    );

    if (!Object.values(PROMPT_TYPES).includes(type)) {
        throw new Error("Loại prompt không hợp lệ.");
    }

    if (typeof context !== "string") {
        throw new Error("Ngữ cảnh không hợp lệ.");
    }

    if (context.length > CONFIG.MAX_CONTEXT_LENGTH) {
        throw new Error("Ngữ cảnh quá dài.");
    }

    if (!Array.isArray(additionalInstructions)) {
        throw new Error("Hướng dẫn bổ sung không hợp lệ.");
    }

    if (additionalInstructions.length > CONFIG.MAX_INSTRUCTIONS) {
        throw new Error("Quá nhiều hướng dẫn bổ sung.");
    }

    const preset = getRolePreset(type);

    let template = null;

    if (templateId) {
        template = templates.get(templateId);

        if (!template) {
            throw new Error("Không tìm thấy template.");
        }
    }

    const systemInstructions = [
        `Vai trò: ${preset.role}.`,
        `Mục tiêu: ${preset.objective}.`,
        ...preset.principles
    ];

    if (template) {
        systemInstructions.push(
            ...template.systemInstructions
        );
    }

    systemInstructions.push(
        ...additionalInstructions.map(item =>
            validateText(item, "Hướng dẫn bổ sung", 2000)
        )
    );

    const userInstructions = template
        ? template.userInstructions
        : [];

    const sections = [
        {
            title: "VAI TRÒ VÀ NHIỆM VỤ",
            content: systemInstructions.join("\n")
        },
        {
            title: "NGỮ CẢNH",
            content: context.trim() || "Không có ngữ cảnh bổ sung."
        },
        {
            title: "YÊU CẦU",
            content: message
        },
        {
            title: "HƯỚNG DẪN BỔ SUNG",
            content: userInstructions.length
                ? userInstructions.join("\n")
                : "Không có."
        },
        {
            title: "ĐỊNH DẠNG KẾT QUẢ",
            content: outputFormat
        }
    ];

    const compiledPrompt = sections
        .map(section => {
            return `### ${section.title}\n${section.content}`;
        })
        .join("\n\n");

    if (compiledPrompt.length > CONFIG.MAX_PROMPT_LENGTH) {
        throw new Error("Prompt sau khi xây dựng quá dài.");
    }

    const prompt = {
        id: generateId(),
        type,
        role: preset.role,
        message,
        context,
        outputFormat,
        templateId,
        sections,
        compiledPrompt,
        createdAt: timestamp()
    };

    prompts.set(prompt.id, prompt);

    if (prompts.size > CONFIG.MAX_PROMPTS) {
        const oldest = prompts.keys().next().value;
        prompts.delete(oldest);
    }

    addLog("PROMPT_BUILT", {
        id: prompt.id,
        type,
        templateId
    });

    return cloneData(prompt);
}

/* =====================================================
   11. LẤY PROMPT
===================================================== */

function getPrompt(id) {
    const prompt = prompts.get(id);

    return prompt ? cloneData(prompt) : null;
}

/* =====================================================
   12. DANH SÁCH PROMPT
===================================================== */

function listPrompts({
    type = null,
    limit = 50
} = {}) {
    return Array.from(prompts.values())
        .filter(item => !type || item.type === type)
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        )
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_PROMPTS)))
        .map(cloneData);
}

/* =====================================================
   13. XÓA PROMPT
===================================================== */

function deletePrompt(id) {
    const deleted = prompts.delete(id);

    if (deleted) {
        addLog("PROMPT_DELETED", { id });
    }

    return deleted;
}

/* =====================================================
   14. THỐNG KÊ
===================================================== */

function getPromptStats() {
    const all = Array.from(prompts.values());

    const byType = {};

    for (const type of Object.values(PROMPT_TYPES)) {
        byType[type] = all.filter(
            item => item.type === type
        ).length;
    }

    return {
        totalPrompts: all.length,
        totalTemplates: templates.size,
        byType,
        totalLogs: promptLogs.length
    };
}

/* =====================================================
   15. NHẬT KÝ
===================================================== */

function getPromptLogs(limit = 100) {
    return promptLogs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(cloneData);
}

/* =====================================================
   16. TRẠNG THÁI
===================================================== */

function getPromptEngineStatus() {
    return {
        name: "AI UNIVERSE Prompt Engine",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        automaticOptimization: false,
        modelConnection: false,
        stats: getPromptStats()
    };
}

/* =====================================================
   17. XÓA DỮ LIỆU
===================================================== */

function clearPromptData() {
    templates.clear();
    prompts.clear();
    promptLogs.length = 0;

    addLog("PROMPT_DATA_CLEARED");

    return true;
}

/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {
    PROMPT_TYPES,

    getRolePreset,

    registerTemplate,
    getTemplate,
    listTemplates,
    updateTemplate,
    deleteTemplate,

    buildPrompt,
    getPrompt,
    listPrompts,
    deletePrompt,

    getPromptStats,
    getPromptLogs,
    getPromptEngineStatus,

    clearPromptData
};