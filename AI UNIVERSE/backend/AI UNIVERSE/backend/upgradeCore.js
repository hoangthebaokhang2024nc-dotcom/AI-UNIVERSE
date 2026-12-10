"use strict";

/* =========================================================
   AI UNIVERSE - UPGRADE CORE
   Quản lý phiên bản, tương thích và kế hoạch nâng cấp.
   
   LƯU Ý:
   - Không tự sửa mã nguồn.
   - Không tự tải hoặc chạy code từ Internet.
   - Chỉ thực hiện cập nhật thông qua handler đã đăng ký.
   - Dữ liệu hiện được lưu trong RAM.
========================================================= */

const crypto = require("crypto");

/* =========================================================
   1. CẤU HÌNH
========================================================= */

const CONFIG = {
    maxModules: 500,
    maxHistory: 300,
    maxDependencies: 50,
    maxVersionLength: 40
};

/* =========================================================
   2. BỘ LƯU TRỮ
========================================================= */

const modules = new Map();
const updateHandlers = new Map();
const updateHistory = [];
const upgradePlans = new Map();

/* =========================================================
   3. TIỆN ÍCH
========================================================= */

function createId(prefix = "upgrade") {
    return `${prefix}_${crypto.randomUUID()}`;
}

function clone(data) {
    if (data === undefined) return undefined;

    return JSON.parse(JSON.stringify(data));
}

function addHistory(action, details = {}) {
    const record = {
        id: createId("history"),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    };

    updateHistory.unshift(record);

    if (updateHistory.length > CONFIG.maxHistory) {
        updateHistory.length = CONFIG.maxHistory;
    }

    return record;
}

function validateName(value, label = "Tên") {
    if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > 100
    ) {
        throw new Error(`${label} không hợp lệ.`);
    }

    return value.trim();
}

/* =========================================================
   4. XỬ LÝ PHIÊN BẢN
========================================================= */

function parseVersion(version) {
    if (
        typeof version !== "string" ||
        version.length > CONFIG.maxVersionLength
    ) {
        throw new Error("Phiên bản không hợp lệ.");
    }

    const match = version.trim().match(
        /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/
    );

    if (!match) {
        throw new Error(
            `Phiên bản "${version}" không đúng định dạng.`
        );
    }

    return {
        major: Number(match[1]),
        minor: Number(match[2]),
        patch: Number(match[3]),
        prerelease: match[4] || null,
        build: match[5] || null
    };
}

function compareVersions(versionA, versionB) {
    const a = parseVersion(versionA);
    const b = parseVersion(versionB);

    const keys = ["major", "minor", "patch"];

    for (const key of keys) {
        if (a[key] > b[key]) return 1;
        if (a[key] < b[key]) return -1;
    }

    if (a.prerelease && !b.prerelease) return -1;
    if (!a.prerelease && b.prerelease) return 1;

    if (a.prerelease && b.prerelease) {
        if (a.prerelease > b.prerelease) return 1;
        if (a.prerelease < b.prerelease) return -1;
    }

    return 0;
}

function isNewerVersion(candidate, current) {
    return compareVersions(candidate, current) > 0;
}

/* =========================================================
   5. ĐĂNG KÝ MODULE
========================================================= */

function registerModule(options = {}) {
    const id = validateName(options.id, "Module ID");
    const name = validateName(options.name || id, "Module name");
    const version = options.version || "1.0.0";

    parseVersion(version);

    if (modules.has(id)) {
        throw new Error(`Module "${id}" đã tồn tại.`);
    }

    if (modules.size >= CONFIG.maxModules) {
        throw new Error("Đã đạt giới hạn số module.");
    }

    const dependencies = Array.isArray(options.dependencies)
        ? options.dependencies.slice(0, CONFIG.maxDependencies)
        : [];

    for (const dependency of dependencies) {
        if (
            !dependency ||
            typeof dependency.id !== "string"
        ) {
            throw new Error("Dependency không hợp lệ.");
        }

        if (dependency.minVersion) {
            parseVersion(dependency.minVersion);
        }
    }

    const moduleInfo = {
        id,
        name,
        version,
        description: options.description || "",
        dependencies: clone(dependencies),
        enabled: options.enabled !== false,
        status: "installed",
        registeredAt: new Date().toISOString(),
        updatedAt: null,
        metadata: clone(options.metadata || {})
    };

    modules.set(id, moduleInfo);

    addHistory("MODULE_REGISTERED", {
        id,
        version
    });

    return clone(moduleInfo);
}

function getModule(id) {
    const moduleInfo = modules.get(id);

    return moduleInfo ? clone(moduleInfo) : null;
}

function listModules(options = {}) {
    let result = Array.from(modules.values());

    if (options.enabled !== undefined) {
        result = result.filter(
            item => item.enabled === options.enabled
        );
    }

    if (options.status) {
        result = result.filter(
            item => item.status === options.status
        );
    }

    return result.map(clone);
}

function removeModule(id) {
    if (!modules.has(id)) {
        return false;
    }

    modules.delete(id);
    updateHandlers.delete(id);

    addHistory("MODULE_REMOVED", { id });

    return true;
}

function setModuleEnabled(id, enabled) {
    const moduleInfo = modules.get(id);

    if (!moduleInfo) {
        throw new Error("Không tìm thấy module.");
    }

    moduleInfo.enabled = Boolean(enabled);

    addHistory("MODULE_ENABLED_CHANGED", {
        id,
        enabled: moduleInfo.enabled
    });

    return clone(moduleInfo);
}

/* =========================================================
   6. KIỂM TRA DEPENDENCY
========================================================= */

function checkDependencies(moduleId, targetVersion = null) {
    const moduleInfo = modules.get(moduleId);

    if (!moduleInfo) {
        throw new Error("Không tìm thấy module.");
    }

    const dependencies = moduleInfo.dependencies || [];

    const results = dependencies.map(dependency => {
        const installed = modules.get(dependency.id);

        if (!installed) {
            return {
                id: dependency.id,
                status: "missing",
                requiredVersion: dependency.minVersion || null,
                installedVersion: null
            };
        }

        if (
            dependency.minVersion &&
            compareVersions(
                installed.version,
                dependency.minVersion
            ) < 0
        ) {
            return {
                id: dependency.id,
                status: "outdated",
                requiredVersion: dependency.minVersion,
                installedVersion: installed.version
            };
        }

        return {
            id: dependency.id,
            status: "compatible",
            requiredVersion: dependency.minVersion || null,
            installedVersion: installed.version
        };
    });

    return {
        moduleId,
        targetVersion,
        compatible: results.every(
            item => item.status === "compatible"
        ),
        dependencies: results
    };
}

/* =========================================================
   7. ĐĂNG KÝ HANDLER CẬP NHẬT
========================================================= */

function registerUpdateHandler(moduleId, handler) {
    if (!modules.has(moduleId)) {
        throw new Error("Module chưa được đăng ký.");
    }

    if (typeof handler !== "function") {
        throw new Error("Update handler phải là một function.");
    }

    updateHandlers.set(moduleId, handler);

    addHistory("UPDATE_HANDLER_REGISTERED", {
        moduleId
    });

    return true;
}

function removeUpdateHandler(moduleId) {
    return updateHandlers.delete(moduleId);
}

/* =========================================================
   8. LẬP KẾ HOẠCH NÂNG CẤP
========================================================= */

function createUpgradePlan(options = {}) {
    const moduleId = validateName(
        options.moduleId,
        "Module ID"
    );

    const targetVersion = options.targetVersion;

    const moduleInfo = modules.get(moduleId);

    if (!moduleInfo) {
        throw new Error("Module chưa được cài đặt.");
    }

    parseVersion(targetVersion);

    if (
        !isNewerVersion(targetVersion, moduleInfo.version)
    ) {
        throw new Error(
            "Phiên bản mục tiêu phải mới hơn phiên bản hiện tại."
        );
    }

    const dependencyCheck = checkDependencies(
        moduleId,
        targetVersion
    );

    const plan = {
        id: createId("plan"),
        moduleId,
        moduleName: moduleInfo.name,
        currentVersion: moduleInfo.version,
        targetVersion,
        dependencyCheck,
        compatible: dependencyCheck.compatible,
        status: dependencyCheck.compatible
            ? "ready"
            : "blocked",
        createdAt: new Date().toISOString(),
        description: options.description || ""
    };

    upgradePlans.set(plan.id, plan);

    addHistory("UPGRADE_PLAN_CREATED", {
        planId: plan.id,
        moduleId,
        targetVersion,
        status: plan.status
    });

    return clone(plan);
}

function getUpgradePlan(planId) {
    const plan = upgradePlans.get(planId);

    return plan ? clone(plan) : null;
}

function listUpgradePlans() {
    return Array.from(upgradePlans.values()).map(clone);
}

/* =========================================================
   9. KIỂM TRA MODULE CŨ
========================================================= */

function checkOutdatedModules(availableVersions = {}) {
    const results = [];

    for (const moduleInfo of modules.values()) {
        const latestVersion = availableVersions[moduleInfo.id];

        if (!latestVersion) continue;

        parseVersion(latestVersion);

        const comparison = compareVersions(
            latestVersion,
            moduleInfo.version
        );

        results.push({
            id: moduleInfo.id,
            name: moduleInfo.name,
            currentVersion: moduleInfo.version,
            latestVersion,
            outdated: comparison > 0,
            sameVersion: comparison === 0,
            installedIsNewer: comparison < 0
        });
    }

    return results;
}

/* =========================================================
   10. THỰC HIỆN NÂNG CẤP
========================================================= */

async function applyUpgrade(options = {}) {
    const planId = options.planId;

    const plan = upgradePlans.get(planId);

    if (!plan) {
        throw new Error("Không tìm thấy kế hoạch nâng cấp.");
    }

    if (options.approved !== true) {
        throw new Error(
            "Cần xác nhận approved: true trước khi nâng cấp."
        );
    }

    if (plan.status !== "ready") {
        throw new Error(
            "Kế hoạch chưa sẵn sàng hoặc đang bị chặn."
        );
    }

    const moduleInfo = modules.get(plan.moduleId);

    if (!moduleInfo) {
        throw new Error("Module không còn tồn tại.");
    }

    if (moduleInfo.version !== plan.currentVersion) {
        throw new Error(
            "Phiên bản module đã thay đổi. Hãy tạo kế hoạch mới."
        );
    }

    const handler = updateHandlers.get(plan.moduleId);

    if (!handler) {
        throw new Error(
            "Chưa có update handler cho module này."
        );
    }

    const dependencyCheck = checkDependencies(plan.moduleId);

    if (!dependencyCheck.compatible) {
        plan.status = "blocked";

        throw new Error(
            "Dependency không còn tương thích."
        );
    }

    plan.status = "updating";

    addHistory("UPGRADE_STARTED", {
        planId,
        moduleId: plan.moduleId,
        from: plan.currentVersion,
        to: plan.targetVersion
    });

    try {
        const result = await handler({
            moduleId: plan.moduleId,
            currentVersion: plan.currentVersion,
            targetVersion: plan.targetVersion,
            approved: true
        });

        if (result === false || result?.success === false) {
            throw new Error(
                result?.message || "Handler báo cập nhật thất bại."
            );
        }

        moduleInfo.version = plan.targetVersion;
        moduleInfo.updatedAt = new Date().toISOString();

        plan.status = "completed";
        plan.completedAt = new Date().toISOString();

        addHistory("UPGRADE_COMPLETED", {
            planId,
            moduleId: plan.moduleId,
            version: moduleInfo.version
        });

        return {
            success: true,
            moduleId: plan.moduleId,
            oldVersion: plan.currentVersion,
            newVersion: moduleInfo.version,
            handlerResult: result || null
        };

    } catch (error) {
        plan.status = "failed";
        plan.error = error.message;

        addHistory("UPGRADE_FAILED", {
            planId,
            moduleId: plan.moduleId,
            error: error.message
        });

        throw error;
    }
}

/* =========================================================
   11. LỊCH SỬ NÂNG CẤP
========================================================= */

function getUpgradeHistory(options = {}) {
    const limit = Math.max(
        1,
        Math.min(Number(options.limit) || 50, CONFIG.maxHistory)
    );

    let history = updateHistory;

    if (options.action) {
        history = history.filter(
            item => item.action === options.action
        );
    }

    return history.slice(0, limit).map(clone);
}

function clearUpgradeHistory() {
    updateHistory.length = 0;

    return true;
}

/* =========================================================
   12. THỐNG KÊ
========================================================= */

function getUpgradeStats() {
    const planList = Array.from(upgradePlans.values());

    return {
        totalModules: modules.size,

        enabledModules: Array.from(modules.values())
            .filter(item => item.enabled).length,

        disabledModules: Array.from(modules.values())
            .filter(item => !item.enabled).length,

        registeredHandlers: updateHandlers.size,

        totalPlans: planList.length,

        readyPlans: planList.filter(
            item => item.status === "ready"
        ).length,

        completedPlans: planList.filter(
            item => item.status === "completed"
        ).length,

        failedPlans: planList.filter(
            item => item.status === "failed"
        ).length,

        blockedPlans: planList.filter(
            item => item.status === "blocked"
        ).length,

        historyRecords: updateHistory.length
    };
}

/* =========================================================
   13. TRẠNG THÁI HỆ THỐNG
========================================================= */

function getUpgradeStatus() {
    return {
        name: "AI UNIVERSE Upgrade Core",
        version: "1.0.0",
        status: "online",
        features: [
            "module_registry",
            "version_management",
            "dependency_check",
            "upgrade_planning",
            "update_handlers",
            "upgrade_history",
            "compatibility_check",
            "upgrade_statistics"
        ],
        limitations: [
            "Không tự sửa mã nguồn.",
            "Không tự tải bản cập nhật.",
            "Không tự triển khai lên máy chủ.",
            "Không tự huấn luyện AI.",
            "Dữ liệu quản lý hiện được lưu trong RAM."
        ],
        stats: getUpgradeStats()
    };
}

/* =========================================================
   14. EXPORT
========================================================= */

module.exports = {
    // Module registry
    registerModule,
    getModule,
    listModules,
    removeModule,
    setModuleEnabled,

    // Version
    parseVersion,
    compareVersions,
    isNewerVersion,

    // Dependencies
    checkDependencies,

    // Update handlers
    registerUpdateHandler,
    removeUpdateHandler,

    // Upgrade plans
    createUpgradePlan,
    getUpgradePlan,
    listUpgradePlans,

    // Upgrade execution
    applyUpgrade,

    // Version checks
    checkOutdatedModules,

    // History
    getUpgradeHistory,
    clearUpgradeHistory,

    // Statistics
    getUpgradeStats,
    getUpgradeStatus
};