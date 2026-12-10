"use strict";

/* =====================================================
   AI UNIVERSE - TOOL MANAGER
   Bộ quản lý công cụ
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_TOOLS: 300,
    MAX_LOGS: 2000,
    MAX_DESCRIPTION: 2000,
    MAX_PARAMETERS: 50
};

const TOOL_STATUS = {
    ACTIVE: "active",
    DISABLED: "disabled",
    ERROR: "error",
    MAINTENANCE: "maintenance"
};

const TOOL_CATEGORIES = {
    MATHEMATICS: "mathematics",
    REASONING: "reasoning",
    FILES: "files",
    DOCUMENTS: "documents",
    CODING: "coding",
    RESEARCH: "research",
    MEDIA: "media",
    COMMUNICATION: "communication",
    SYSTEM: "system",
    GENERAL: "general"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const tools = new Map();
const logs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId() {
    return `tool_${crypto.randomUUID()}`;
}

function now() {
    return new Date().toISOString();
}

function clone(data) {
    return JSON.parse(JSON.stringify(data));
}

function addLog(action, details = {}) {
    logs.unshift({
        id: `log_${crypto.randomUUID()}`,
        action,
        details,
        timestamp: now()
    });

    if (logs.length > CONFIG.MAX_LOGS) {
        logs.pop();
    }
}

function validateText(value, field, max = 500) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${field} không hợp lệ.`);
    }

    if (value.trim().length > max) {
        throw new Error(`${field} quá dài.`);
    }

    return value.trim();
}

/* =====================================================
   4. DỮ LIỆU CÔNG CỤ AN TOÀN
===================================================== */

function publicTool(tool) {
    return {
        id: tool.id,
        name: tool.name,
        description: tool.description,
        category: tool.category,
        status: tool.status,
        parameters: clone(tool.parameters),
        permissions: clone(tool.permissions),
        statistics: clone(tool.statistics),
        hasHandler: typeof tool.handler === "function",
        createdAt: tool.createdAt,
        updatedAt: tool.updatedAt
    };
}

/* =====================================================
   5. ĐĂNG KÝ CÔNG CỤ
===================================================== */

function registerTool({
    name,
    description,
    category = TOOL_CATEGORIES.GENERAL,
    parameters = [],
    permissions = [],
    handler = null
} = {}) {
    name = validateText(name, "Tên công cụ", 100);

    description = validateText(
        description,
        "Mô tả",
        CONFIG.MAX_DESCRIPTION
    );

    if (!Object.values(TOOL_CATEGORIES).includes(category)) {
        throw new Error("Danh mục công cụ không hợp lệ.");
    }

    if (!Array.isArray(parameters)) {
        throw new Error("Parameters phải là một mảng.");
    }

    if (parameters.length > CONFIG.MAX_PARAMETERS) {
        throw new Error("Quá nhiều tham số.");
    }

    if (!Array.isArray(permissions)) {
        throw new Error("Permissions phải là một mảng.");
    }

    if (handler !== null && typeof handler !== "function") {
        throw new Error("Handler không hợp lệ.");
    }

    if (tools.size >= CONFIG.MAX_TOOLS) {
        throw new Error("Đã đạt giới hạn công cụ.");
    }

    const id = createId();

    const tool = {
        id,
        name,
        description,
        category,

        parameters: clone(parameters),
        permissions: [...new Set(permissions)],

        status: TOOL_STATUS.ACTIVE,

        handler,

        statistics: {
            executions: 0,
            successes: 0,
            failures: 0
        },

        createdAt: now(),
        updatedAt: now()
    };

    tools.set(id, tool);

    addLog("TOOL_REGISTERED", {
        id,
        name,
        category
    });

    return publicTool(tool);
}

/* =====================================================
   6. LẤY CÔNG CỤ
===================================================== */

function getTool(id) {
    const tool = tools.get(id);

    return tool ? publicTool(tool) : null;
}

function getToolByName(name) {
    const tool = Array.from(tools.values()).find(
        item => item.name.toLowerCase() === String(name).toLowerCase()
    );

    return tool ? publicTool(tool) : null;
}

function listTools({
    category = null,
    status = null
} = {}) {
    return Array.from(tools.values())
        .filter(item => !category || item.category === category)
        .filter(item => !status || item.status === status)
        .map(publicTool);
}

/* =====================================================
   7. CẬP NHẬT CÔNG CỤ
===================================================== */

function updateTool(id, updates = {}) {
    const tool = tools.get(id);

    if (!tool) {
        throw new Error("Không tìm thấy công cụ.");
    }

    if (updates.name !== undefined) {
        tool.name = validateText(
            updates.name,
            "Tên công cụ",
            100
        );
    }

    if (updates.description !== undefined) {
        tool.description = validateText(
            updates.description,
            "Mô tả",
            CONFIG.MAX_DESCRIPTION
        );
    }

    if (updates.category !== undefined) {
        if (!Object.values(TOOL_CATEGORIES).includes(updates.category)) {
            throw new Error("Danh mục không hợp lệ.");
        }

        tool.category = updates.category;
    }

    if (updates.parameters !== undefined) {
        if (
            !Array.isArray(updates.parameters) ||
            updates.parameters.length > CONFIG.MAX_PARAMETERS
        ) {
            throw new Error("Parameters không hợp lệ.");
        }

        tool.parameters = clone(updates.parameters);
    }

    if (updates.permissions !== undefined) {
        if (!Array.isArray(updates.permissions)) {
            throw new Error("Permissions không hợp lệ.");
        }

        tool.permissions = [...new Set(updates.permissions)];
    }

    tool.updatedAt = now();

    addLog("TOOL_UPDATED", { id });

    return publicTool(tool);
}

/* =====================================================
   8. BẬT / TẮT CÔNG CỤ
===================================================== */

function setToolEnabled(id, enabled) {
    const tool = tools.get(id);

    if (!tool) {
        throw new Error("Không tìm thấy công cụ.");
    }

    if (typeof enabled !== "boolean") {
        throw new Error("Enabled phải là boolean.");
    }

    tool.status = enabled
        ? TOOL_STATUS.ACTIVE
        : TOOL_STATUS.DISABLED;

    tool.updatedAt = now();

    addLog("TOOL_STATUS_CHANGED", {
        id,
        status: tool.status
    });

    return publicTool(tool);
}

/* =====================================================
   9. THAY ĐỔI TRẠNG THÁI
===================================================== */

function setToolStatus(id, status) {
    const tool = tools.get(id);

    if (!tool) {
        throw new Error("Không tìm thấy công cụ.");
    }

    if (!Object.values(TOOL_STATUS).includes(status)) {
        throw new Error("Trạng thái không hợp lệ.");
    }

    tool.status = status;
    tool.updatedAt = now();

    addLog("TOOL_STATUS_CHANGED", {
        id,
        status
    });

    return publicTool(tool);
}

/* =====================================================
   10. TÌM KIẾM CÔNG CỤ
===================================================== */

function searchTools(query, options = {}) {
    query = validateText(query, "Từ khóa", 500).toLowerCase();

    const category = options.category || null;

    return Array.from(tools.values())
        .filter(tool => tool.status === TOOL_STATUS.ACTIVE)
        .filter(tool => !category || tool.category === category)
        .map(tool => {
            const text = [
                tool.name,
                tool.description,
                tool.category,
                ...tool.permissions
            ].join(" ").toLowerCase();

            let score = 0;

            for (const word of query.split(/\s+/)) {
                if (word && text.includes(word)) {
                    score++;
                }
            }

            return {
                tool,
                score
            };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, Math.max(1, Math.min(options.limit || 20, 100)))
        .map(item => publicTool(item.tool));
}

/* =====================================================
   11. KIỂM TRA QUYỀN
===================================================== */

function checkPermission(id, requiredPermissions = []) {
    const tool = tools.get(id);

    if (!tool) {
        return {
            allowed: false,
            reason: "Tool không tồn tại."
        };
    }

    if (tool.status !== TOOL_STATUS.ACTIVE) {
        return {
            allowed: false,
            reason: "Tool không hoạt động."
        };
    }

    if (!Array.isArray(requiredPermissions)) {
        return {
            allowed: false,
            reason: "Danh sách quyền không hợp lệ."
        };
    }

    const allowed = requiredPermissions.every(permission =>
        tool.permissions.includes(permission)
    );

    return {
        allowed,
        reason: allowed
            ? "Quyền hợp lệ."
            : "Thiếu quyền sử dụng công cụ."
    };
}

/* =====================================================
   12. XÓA CÔNG CỤ
===================================================== */

function deleteTool(id) {
    const deleted = tools.delete(id);

    if (deleted) {
        addLog("TOOL_DELETED", { id });
    }

    return deleted;
}

/* =====================================================
   13. GHI NHẬN KẾT QUẢ
===================================================== */

function recordToolExecution(id, success) {
    const tool = tools.get(id);

    if (!tool) {
        throw new Error("Không tìm thấy công cụ.");
    }

    if (typeof success !== "boolean") {
        throw new Error("Success phải là boolean.");
    }

    tool.statistics.executions++;

    if (success) {
        tool.statistics.successes++;
    } else {
        tool.statistics.failures++;
    }

    tool.updatedAt = now();

    addLog("TOOL_EXECUTION_RECORDED", {
        id,
        success
    });

    return publicTool(tool);
}

/* =====================================================
   14. THỐNG KÊ
===================================================== */

function getToolManagerStats() {
    const all = Array.from(tools.values());

    const byCategory = {};

    for (const category of Object.values(TOOL_CATEGORIES)) {
        byCategory[category] = all.filter(
            item => item.category === category
        ).length;
    }

    return {
        totalTools: all.length,

        activeTools: all.filter(
            item => item.status === TOOL_STATUS.ACTIVE
        ).length,

        disabledTools: all.filter(
            item => item.status === TOOL_STATUS.DISABLED
        ).length,

        toolsWithHandler: all.filter(
            item => typeof item.handler === "function"
        ).length,

        totalExecutions: all.reduce(
            (sum, item) => sum + item.statistics.executions,
            0
        ),

        byCategory
    };
}

/* =====================================================
   15. NHẬT KÝ
===================================================== */

function getToolLogs(limit = 100) {
    return logs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(clone);
}

/* =====================================================
   16. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getToolManagerStatus() {
    return {
        name: "AI UNIVERSE Tool Manager",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        automaticExecution: false,
        stats: getToolManagerStats()
    };
}

/* =====================================================
   17. EXPORT
===================================================== */

module.exports = {
    TOOL_STATUS,
    TOOL_CATEGORIES,

    registerTool,
    getTool,
    getToolByName,
    listTools,
    updateTool,

    setToolEnabled,
    setToolStatus,

    searchTools,
    checkPermission,

    deleteTool,
    recordToolExecution,

    getToolManagerStats,
    getToolLogs,
    getToolManagerStatus
};