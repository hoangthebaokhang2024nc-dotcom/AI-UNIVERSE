"use strict";

/* =====================================================
   AI UNIVERSE - PLUGIN MANAGER
   Bộ quản lý tiện ích mở rộng
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_PLUGINS: 200,
    MAX_TOOLS_PER_PLUGIN: 100,
    MAX_LOGS: 2000,
    MAX_DESCRIPTION: 3000
};

const PLUGIN_STATUS = {
    ACTIVE: "active",
    DISABLED: "disabled",
    ERROR: "error",
    MAINTENANCE: "maintenance"
};

const PLUGIN_TYPES = {
    CORE: "core",
    MATHEMATICS: "mathematics",
    RESEARCH: "research",
    DOCUMENT: "document",
    CODING: "coding",
    MEDIA: "media",
    KNOWLEDGE: "knowledge",
    COMMUNICATION: "communication",
    CUSTOM: "custom"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const plugins = new Map();
const logs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId() {
    return `plugin_${crypto.randomUUID()}`;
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
   4. DỮ LIỆU PLUGIN AN TOÀN
===================================================== */

function publicPlugin(plugin) {
    return {
        id: plugin.id,
        name: plugin.name,
        description: plugin.description,
        version: plugin.version,
        author: plugin.author,
        type: plugin.type,
        status: plugin.status,

        tools: clone(plugin.tools),
        capabilities: clone(plugin.capabilities),
        dependencies: clone(plugin.dependencies),

        statistics: clone(plugin.statistics),

        createdAt: plugin.createdAt,
        updatedAt: plugin.updatedAt
    };
}

/* =====================================================
   5. ĐĂNG KÝ PLUGIN
===================================================== */

function registerPlugin({
    name,
    description,
    version = "1.0.0",
    author = "AI UNIVERSE",
    type = PLUGIN_TYPES.CUSTOM,
    tools = [],
    capabilities = [],
    dependencies = []
} = {}) {
    name = validateText(name, "Tên Plugin", 150);

    description = validateText(
        description,
        "Mô tả",
        CONFIG.MAX_DESCRIPTION
    );

    version = validateText(version, "Version", 50);
    author = validateText(author, "Author", 100);

    if (!Object.values(PLUGIN_TYPES).includes(type)) {
        throw new Error("Loại Plugin không hợp lệ.");
    }

    if (!Array.isArray(tools) || tools.length > CONFIG.MAX_TOOLS_PER_PLUGIN) {
        throw new Error("Danh sách công cụ không hợp lệ.");
    }

    if (!Array.isArray(capabilities)) {
        throw new Error("Capabilities phải là một mảng.");
    }

    if (!Array.isArray(dependencies)) {
        throw new Error("Dependencies phải là một mảng.");
    }

    if (plugins.size >= CONFIG.MAX_PLUGINS) {
        throw new Error("Đã đạt giới hạn Plugin.");
    }

    const id = createId();

    const plugin = {
        id,
        name,
        description,
        version,
        author,
        type,

        status: PLUGIN_STATUS.ACTIVE,

        tools: [...new Set(tools.map(item =>
            validateText(item, "Tool ID", 200)
        ))],

        capabilities: [...new Set(capabilities.map(item =>
            validateText(item, "Capability", 100)
        ))],

        dependencies: [...new Set(dependencies.map(item =>
            validateText(item, "Dependency", 200)
        ))],

        statistics: {
            usageCount: 0,
            successfulOperations: 0,
            failedOperations: 0
        },

        createdAt: now(),
        updatedAt: now()
    };

    plugins.set(id, plugin);

    addLog("PLUGIN_REGISTERED", {
        id,
        name,
        type
    });

    return publicPlugin(plugin);
}

/* =====================================================
   6. LẤY PLUGIN
===================================================== */

function getPlugin(id) {
    const plugin = plugins.get(id);

    return plugin ? publicPlugin(plugin) : null;
}

function getPluginByName(name) {
    const plugin = Array.from(plugins.values()).find(
        item => item.name.toLowerCase() === String(name).toLowerCase()
    );

    return plugin ? publicPlugin(plugin) : null;
}

function listPlugins({
    type = null,
    status = null
} = {}) {
    return Array.from(plugins.values())
        .filter(item => !type || item.type === type)
        .filter(item => !status || item.status === status)
        .map(publicPlugin);
}

/* =====================================================
   7. CẬP NHẬT PLUGIN
===================================================== */

function updatePlugin(id, updates = {}) {
    const plugin = plugins.get(id);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    if (updates.name !== undefined) {
        plugin.name = validateText(
            updates.name,
            "Tên Plugin",
            150
        );
    }

    if (updates.description !== undefined) {
        plugin.description = validateText(
            updates.description,
            "Mô tả",
            CONFIG.MAX_DESCRIPTION
        );
    }

    if (updates.version !== undefined) {
        plugin.version = validateText(
            updates.version,
            "Version",
            50
        );
    }

    if (updates.author !== undefined) {
        plugin.author = validateText(
            updates.author,
            "Author",
            100
        );
    }

    if (updates.capabilities !== undefined) {
        if (!Array.isArray(updates.capabilities)) {
            throw new Error("Capabilities không hợp lệ.");
        }

        plugin.capabilities = [...new Set(
            updates.capabilities.map(item =>
                validateText(item, "Capability", 100)
            )
        )];
    }

    if (updates.dependencies !== undefined) {
        if (!Array.isArray(updates.dependencies)) {
            throw new Error("Dependencies không hợp lệ.");
        }

        plugin.dependencies = [...new Set(
            updates.dependencies.map(item =>
                validateText(item, "Dependency", 200)
            )
        )];
    }

    if (updates.tools !== undefined) {
        if (
            !Array.isArray(updates.tools) ||
            updates.tools.length > CONFIG.MAX_TOOLS_PER_PLUGIN
        ) {
            throw new Error("Danh sách công cụ không hợp lệ.");
        }

        plugin.tools = [...new Set(
            updates.tools.map(item =>
                validateText(item, "Tool ID", 200)
            )
        )];
    }

    plugin.updatedAt = now();

    addLog("PLUGIN_UPDATED", { id });

    return publicPlugin(plugin);
}

/* =====================================================
   8. BẬT / TẮT PLUGIN
===================================================== */

function setPluginEnabled(id, enabled) {
    const plugin = plugins.get(id);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    if (typeof enabled !== "boolean") {
        throw new Error("Enabled phải là boolean.");
    }

    plugin.status = enabled
        ? PLUGIN_STATUS.ACTIVE
        : PLUGIN_STATUS.DISABLED;

    plugin.updatedAt = now();

    addLog("PLUGIN_STATUS_CHANGED", {
        id,
        status: plugin.status
    });

    return publicPlugin(plugin);
}

/* =====================================================
   9. THAY ĐỔI TRẠNG THÁI
===================================================== */

function setPluginStatus(id, status) {
    const plugin = plugins.get(id);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    if (!Object.values(PLUGIN_STATUS).includes(status)) {
        throw new Error("Trạng thái không hợp lệ.");
    }

    plugin.status = status;
    plugin.updatedAt = now();

    addLog("PLUGIN_STATUS_CHANGED", {
        id,
        status
    });

    return publicPlugin(plugin);
}

/* =====================================================
   10. QUẢN LÝ CÔNG CỤ TRONG PLUGIN
===================================================== */

function addPluginTool(pluginId, toolId) {
    const plugin = plugins.get(pluginId);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    toolId = validateText(toolId, "Tool ID", 200);

    if (plugin.tools.includes(toolId)) {
        return publicPlugin(plugin);
    }

    if (plugin.tools.length >= CONFIG.MAX_TOOLS_PER_PLUGIN) {
        throw new Error("Plugin đã đạt giới hạn công cụ.");
    }

    plugin.tools.push(toolId);
    plugin.updatedAt = now();

    addLog("PLUGIN_TOOL_ADDED", {
        pluginId,
        toolId
    });

    return publicPlugin(plugin);
}

function removePluginTool(pluginId, toolId) {
    const plugin = plugins.get(pluginId);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    plugin.tools = plugin.tools.filter(
        item => item !== toolId
    );

    plugin.updatedAt = now();

    addLog("PLUGIN_TOOL_REMOVED", {
        pluginId,
        toolId
    });

    return publicPlugin(plugin);
}

/* =====================================================
   11. TÌM PLUGIN THEO NĂNG LỰC
===================================================== */

function findPluginsByCapability(capability) {
    capability = validateText(
        capability,
        "Capability",
        100
    ).toLowerCase();

    return Array.from(plugins.values())
        .filter(plugin =>
            plugin.status === PLUGIN_STATUS.ACTIVE &&
            plugin.capabilities.some(item =>
                item.toLowerCase() === capability
            )
        )
        .map(publicPlugin);
}

/* =====================================================
   12. KIỂM TRA PHỤ THUỘC
===================================================== */

function checkDependencies(id) {
    const plugin = plugins.get(id);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    const missing = plugin.dependencies.filter(
        dependency => !Array.from(plugins.values()).some(
            item =>
                item.id === dependency ||
                item.name === dependency
        )
    );

    return {
        pluginId: id,
        valid: missing.length === 0,
        missingDependencies: missing
    };
}

/* =====================================================
   13. GHI NHẬN SỬ DỤNG
===================================================== */

function recordPluginUsage(id, success = true) {
    const plugin = plugins.get(id);

    if (!plugin) {
        throw new Error("Không tìm thấy Plugin.");
    }

    if (typeof success !== "boolean") {
        throw new Error("Success phải là boolean.");
    }

    plugin.statistics.usageCount++;

    if (success) {
        plugin.statistics.successfulOperations++;
    } else {
        plugin.statistics.failedOperations++;
    }

    plugin.updatedAt = now();

    addLog("PLUGIN_USAGE_RECORDED", {
        id,
        success
    });

    return publicPlugin(plugin);
}

/* =====================================================
   14. XÓA PLUGIN
===================================================== */

function deletePlugin(id) {
    const deleted = plugins.delete(id);

    if (deleted) {
        addLog("PLUGIN_DELETED", { id });
    }

    return deleted;
}

/* =====================================================
   15. THỐNG KÊ
===================================================== */

function getPluginStats() {
    const all = Array.from(plugins.values());

    const byType = {};

    for (const type of Object.values(PLUGIN_TYPES)) {
        byType[type] = all.filter(
            item => item.type === type
        ).length;
    }

    return {
        totalPlugins: all.length,

        activePlugins: all.filter(
            item => item.status === PLUGIN_STATUS.ACTIVE
        ).length,

        disabledPlugins: all.filter(
            item => item.status === PLUGIN_STATUS.DISABLED
        ).length,

        totalToolReferences: all.reduce(
            (sum, item) => sum + item.tools.length,
            0
        ),

        totalUsage: all.reduce(
            (sum, item) => sum + item.statistics.usageCount,
            0
        ),

        byType
    };
}

/* =====================================================
   16. NHẬT KÝ
===================================================== */

function getPluginLogs(limit = 100) {
    return logs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(clone);
}

/* =====================================================
   17. TRẠNG THÁI
===================================================== */

function getPluginManagerStatus() {
    return {
        name: "AI UNIVERSE Plugin Manager",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        automaticInstallation: false,
        automaticExecution: false,
        stats: getPluginStats()
    };
}

/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {
    PLUGIN_STATUS,
    PLUGIN_TYPES,

    registerPlugin,
    getPlugin,
    getPluginByName,
    listPlugins,
    updatePlugin,

    setPluginEnabled,
    setPluginStatus,

    addPluginTool,
    removePluginTool,

    findPluginsByCapability,
    checkDependencies,

    recordPluginUsage,
    deletePlugin,

    getPluginStats,
    getPluginLogs,
    getPluginManagerStatus
};