"use strict";

/* =====================================================
   AI UNIVERSE - CAPABILITY MANAGER
   Bộ quản lý năng lực hệ thống
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_CAPABILITIES: 500,
    MAX_MODULES_PER_CAPABILITY: 50,
    MAX_LOGS: 2000,
    MAX_NAME_LENGTH: 100,
    MAX_DESCRIPTION_LENGTH: 1000
};

const CAPABILITY_STATUS = {
    AVAILABLE: "available",
    LIMITED: "limited",
    UNAVAILABLE: "unavailable",
    DISABLED: "disabled",
    EXPERIMENTAL: "experimental"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const capabilities = new Map();
const capabilityLogs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function generateId() {
    return `cap_${crypto.randomUUID()}`;
}

function timestamp() {
    return new Date().toISOString();
}

function cloneData(data) {
    if (data === undefined) return null;

    return JSON.parse(JSON.stringify(data));
}

function addLog(action, details = {}) {
    capabilityLogs.unshift({
        id: crypto.randomUUID(),
        action,
        details,
        timestamp: timestamp()
    });

    if (capabilityLogs.length > CONFIG.MAX_LOGS) {
        capabilityLogs.pop();
    }
}

function validateText(value, field, maxLength) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${field} không hợp lệ.`);
    }

    if (value.trim().length > maxLength) {
        throw new Error(`${field} vượt quá giới hạn.`);
    }

    return value.trim();
}

/* =====================================================
   4. ĐĂNG KÝ NĂNG LỰC
===================================================== */

function registerCapability({
    name,
    description = "",
    category = "general",
    modules = [],
    status = CAPABILITY_STATUS.EXPERIMENTAL,
    tags = []
} = {}) {
    name = validateText(
        name,
        "Tên năng lực",
        CONFIG.MAX_NAME_LENGTH
    );

    if (typeof description !== "string") {
        throw new Error("Mô tả không hợp lệ.");
    }

    if (description.length > CONFIG.MAX_DESCRIPTION_LENGTH) {
        throw new Error("Mô tả quá dài.");
    }

    if (typeof category !== "string" || !category.trim()) {
        throw new Error("Danh mục không hợp lệ.");
    }

    if (!Object.values(CAPABILITY_STATUS).includes(status)) {
        throw new Error("Trạng thái năng lực không hợp lệ.");
    }

    if (!Array.isArray(modules)) {
        throw new Error("Danh sách module không hợp lệ.");
    }

    if (modules.length > CONFIG.MAX_MODULES_PER_CAPABILITY) {
        throw new Error("Quá nhiều module cho một năng lực.");
    }

    if (!Array.isArray(tags)) {
        throw new Error("Danh sách tags không hợp lệ.");
    }

    const existing = Array.from(capabilities.values()).find(
        item => item.name.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
        throw new Error("Năng lực này đã tồn tại.");
    }

    if (capabilities.size >= CONFIG.MAX_CAPABILITIES) {
        throw new Error("Đã đạt giới hạn năng lực.");
    }

    const capability = {
        id: generateId(),
        name,
        description: description.trim(),
        category: category.trim().toLowerCase(),

        modules: [...new Set(
            modules
                .filter(item => typeof item === "string")
                .map(item => item.trim())
                .filter(Boolean)
        )],

        status,

        tags: [...new Set(
            tags
                .filter(item => typeof item === "string")
                .map(item => item.trim().toLowerCase())
                .filter(Boolean)
        )],

        usageCount: 0,
        successCount: 0,
        failureCount: 0,

        createdAt: timestamp(),
        updatedAt: timestamp()
    };

    capabilities.set(capability.id, capability);

    addLog("CAPABILITY_REGISTERED", {
        id: capability.id,
        name: capability.name
    });

    return cloneData(capability);
}

/* =====================================================
   5. LẤY NĂNG LỰC
===================================================== */

function getCapability(id) {
    const capability = capabilities.get(id);

    return capability ? cloneData(capability) : null;
}

function getCapabilityByName(name) {
    if (typeof name !== "string") return null;

    const capability = Array.from(capabilities.values()).find(
        item => item.name.toLowerCase() === name.toLowerCase()
    );

    return capability ? cloneData(capability) : null;
}

/* =====================================================
   6. DANH SÁCH NĂNG LỰC
===================================================== */

function listCapabilities({
    category = null,
    status = null,
    tag = null,
    limit = 100
} = {}) {
    return Array.from(capabilities.values())
        .filter(item => {
            if (category && item.category !== category) {
                return false;
            }

            if (status && item.status !== status) {
                return false;
            }

            if (tag && !item.tags.includes(tag.toLowerCase())) {
                return false;
            }

            return true;
        })
        .sort((a, b) => b.usageCount - a.usageCount)
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_CAPABILITIES)))
        .map(cloneData);
}

/* =====================================================
   7. CẬP NHẬT NĂNG LỰC
===================================================== */

function updateCapability(id, updates = {}) {
    const capability = capabilities.get(id);

    if (!capability) {
        throw new Error("Không tìm thấy năng lực.");
    }

    if (updates.name !== undefined) {
        const newName = validateText(
            updates.name,
            "Tên năng lực",
            CONFIG.MAX_NAME_LENGTH
        );

        const duplicate = Array.from(capabilities.values()).find(
            item =>
                item.id !== id &&
                item.name.toLowerCase() === newName.toLowerCase()
        );

        if (duplicate) {
            throw new Error("Tên năng lực đã được sử dụng.");
        }

        capability.name = newName;
    }

    if (updates.description !== undefined) {
        if (
            typeof updates.description !== "string" ||
            updates.description.length > CONFIG.MAX_DESCRIPTION_LENGTH
        ) {
            throw new Error("Mô tả không hợp lệ.");
        }

        capability.description = updates.description.trim();
    }

    if (updates.category !== undefined) {
        if (
            typeof updates.category !== "string" ||
            !updates.category.trim()
        ) {
            throw new Error("Danh mục không hợp lệ.");
        }

        capability.category = updates.category.trim().toLowerCase();
    }

    if (updates.status !== undefined) {
        if (!Object.values(CAPABILITY_STATUS).includes(updates.status)) {
            throw new Error("Trạng thái không hợp lệ.");
        }

        capability.status = updates.status;
    }

    if (updates.modules !== undefined) {
        if (
            !Array.isArray(updates.modules) ||
            updates.modules.length > CONFIG.MAX_MODULES_PER_CAPABILITY
        ) {
            throw new Error("Danh sách module không hợp lệ.");
        }

        capability.modules = [...new Set(
            updates.modules
                .filter(item => typeof item === "string")
                .map(item => item.trim())
                .filter(Boolean)
        )];
    }

    if (updates.tags !== undefined) {
        if (!Array.isArray(updates.tags)) {
            throw new Error("Danh sách tags không hợp lệ.");
        }

        capability.tags = [...new Set(
            updates.tags
                .filter(item => typeof item === "string")
                .map(item => item.trim().toLowerCase())
                .filter(Boolean)
        )];
    }

    capability.updatedAt = timestamp();

    addLog("CAPABILITY_UPDATED", {
        id,
        name: capability.name
    });

    return cloneData(capability);
}

/* =====================================================
   8. XÓA NĂNG LỰC
===================================================== */

function deleteCapability(id) {
    const capability = capabilities.get(id);

    if (!capability) {
        return false;
    }

    capabilities.delete(id);

    addLog("CAPABILITY_DELETED", {
        id,
        name: capability.name
    });

    return true;
}

/* =====================================================
   9. TÌM KIẾM NĂNG LỰC
===================================================== */

function searchCapabilities(query, limit = 20) {
    if (typeof query !== "string" || !query.trim()) {
        return [];
    }

    const keywords = query
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);

    const results = [];

    for (const capability of capabilities.values()) {
        const searchable = [
            capability.name,
            capability.description,
            capability.category,
            ...capability.tags,
            ...capability.modules
        ].join(" ").toLowerCase();

        let score = 0;

        for (const keyword of keywords) {
            if (capability.name.toLowerCase().includes(keyword)) {
                score += 5;
            }

            if (capability.category.includes(keyword)) {
                score += 3;
            }

            if (capability.tags.some(tag => tag.includes(keyword))) {
                score += 3;
            }

            if (capability.modules.some(module =>
                module.toLowerCase().includes(keyword)
            )) {
                score += 2;
            }

            if (capability.description.toLowerCase().includes(keyword)) {
                score += 1;
            }
        }

        if (score > 0) {
            results.push({
                capability: cloneData(capability),
                score
            });
        }
    }

    return results
        .sort((a, b) => b.score - a.score)
        .slice(0, Math.max(1, Math.min(limit, 100)));
}

/* =====================================================
   10. TÌM MODULE THEO NĂNG LỰC
===================================================== */

function findModulesForCapability(name) {
    const capability = getCapabilityByName(name);

    if (!capability) {
        return {
            found: false,
            modules: []
        };
    }

    return {
        found: true,
        capability: capability.name,
        status: capability.status,
        modules: capability.modules
    };
}

/* =====================================================
   11. GHI NHẬN KẾT QUẢ SỬ DỤNG
===================================================== */

function recordCapabilityUsage(id, success) {
    const capability = capabilities.get(id);

    if (!capability) {
        throw new Error("Không tìm thấy năng lực.");
    }

    capability.usageCount++;

    if (success) {
        capability.successCount++;
    } else {
        capability.failureCount++;
    }

    capability.updatedAt = timestamp();

    addLog("CAPABILITY_USAGE_RECORDED", {
        id,
        success: Boolean(success)
    });

    return cloneData(capability);
}

/* =====================================================
   12. THỐNG KÊ
===================================================== */

function getCapabilityStats() {
    const all = Array.from(capabilities.values());

    return {
        total: all.length,

        available: all.filter(
            item => item.status === CAPABILITY_STATUS.AVAILABLE
        ).length,

        limited: all.filter(
            item => item.status === CAPABILITY_STATUS.LIMITED
        ).length,

        unavailable: all.filter(
            item => item.status === CAPABILITY_STATUS.UNAVAILABLE
        ).length,

        disabled: all.filter(
            item => item.status === CAPABILITY_STATUS.DISABLED
        ).length,

        experimental: all.filter(
            item => item.status === CAPABILITY_STATUS.EXPERIMENTAL
        ).length,

        totalUsage: all.reduce(
            (sum, item) => sum + item.usageCount,
            0
        ),

        totalSuccess: all.reduce(
            (sum, item) => sum + item.successCount,
            0
        ),

        totalFailure: all.reduce(
            (sum, item) => sum + item.failureCount,
            0
        )
    };
}

/* =====================================================
   13. NHẬT KÝ
===================================================== */

function getCapabilityLogs(limit = 100) {
    return capabilityLogs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(cloneData);
}

/* =====================================================
   14. TRẠNG THÁI
===================================================== */

function getCapabilityManagerStatus() {
    return {
        name: "AI UNIVERSE Capability Manager",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        automaticDiscovery: false,
        automaticTraining: false,
        stats: getCapabilityStats()
    };
}

/* =====================================================
   15. XÓA DỮ LIỆU
===================================================== */

function clearCapabilities() {
    capabilities.clear();
    capabilityLogs.length = 0;

    addLog("CAPABILITIES_CLEARED");

    return true;
}

/* =====================================================
   16. EXPORT
===================================================== */

module.exports = {
    CAPABILITY_STATUS,

    registerCapability,
    getCapability,
    getCapabilityByName,
    listCapabilities,

    updateCapability,
    deleteCapability,

    searchCapabilities,
    findModulesForCapability,

    recordCapabilityUsage,

    getCapabilityStats,
    getCapabilityLogs,
    getCapabilityManagerStatus,

    clearCapabilities
};