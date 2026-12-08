"use strict";

/* =========================================================
   AI UNIVERSE — INTEGRATION CORE
   Version: 1.0.0

   Trung tâm kết nối và phối hợp các hệ thống.

   Lưu ý:
   - Chỉ quản lý kết nối đã đăng ký.
   - Không tự tạo kết nối Internet.
   - Không tự động cấp quyền truy cập.
========================================================= */

const crypto = require("crypto");

/* =========================================================
   1. CONFIGURATION
========================================================= */

const CONFIG = {
    MAX_SYSTEMS: 200,
    MAX_CONNECTIONS: 500,
    MAX_HISTORY: 1000,
    MAX_PAYLOAD_SIZE: 100000,
    REQUEST_TIMEOUT: 30000
};

const systems = new Map();
const connections = new Map();
const integrationHistory = new Map();
const eventListeners = new Map();

/* =========================================================
   2. UTILITIES
========================================================= */

function createId() {
    return crypto.randomUUID();
}

function cleanText(value) {
    return String(value ?? "").trim();
}

function now() {
    return new Date().toISOString();
}

function cloneData(data) {
    if (data === undefined) return null;

    return JSON.parse(JSON.stringify(data));
}

function estimateSize(data) {
    try {
        return Buffer.byteLength(
            JSON.stringify(data),
            "utf8"
        );
    } catch {
        return Infinity;
    }
}

/* =========================================================
   3. SYSTEM REGISTRY
========================================================= */

function registerSystem(name, handler, options = {}) {
    const systemName = cleanText(name);

    if (!systemName) {
        throw new Error("Tên hệ thống không hợp lệ.");
    }

    if (typeof handler !== "function") {
        throw new Error("Handler phải là một hàm.");
    }

    if (
        !systems.has(systemName) &&
        systems.size >= CONFIG.MAX_SYSTEMS
    ) {
        throw new Error("Đã đạt giới hạn hệ thống.");
    }

    systems.set(systemName, {
        name: systemName,
        handler,
        description: cleanText(options.description),
        category: cleanText(options.category) || "general",
        version: cleanText(options.version) || "1.0.0",
        enabled: options.enabled !== false,
        registeredAt: now(),
        lastUsedAt: null,
        totalRequests: 0,
        failedRequests: 0
    });

    return {
        success: true,
        system: systemName
    };
}

function unregisterSystem(name) {
    const systemName = cleanText(name);

    if (!systems.has(systemName)) {
        return false;
    }

    systems.delete(systemName);

    for (const [id, connection] of connections) {
        if (
            connection.source === systemName ||
            connection.target === systemName
        ) {
            connections.delete(id);
        }
    }

    return true;
}

function enableSystem(name) {
    const system = systems.get(cleanText(name));

    if (!system) return false;

    system.enabled = true;

    return true;
}

function disableSystem(name) {
    const system = systems.get(cleanText(name));

    if (!system) return false;

    system.enabled = false;

    return true;
}

function getSystem(name) {
    const system = systems.get(cleanText(name));

    if (!system) return null;

    return {
        name: system.name,
        description: system.description,
        category: system.category,
        version: system.version,
        enabled: system.enabled,
        registeredAt: system.registeredAt,
        lastUsedAt: system.lastUsedAt,
        totalRequests: system.totalRequests,
        failedRequests: system.failedRequests
    };
}

function listSystems(options = {}) {
    const category = cleanText(options.category);

    return Array.from(systems.values())
        .filter(system =>
            !category || system.category === category
        )
        .map(system => getSystem(system.name));
}

/* =========================================================
   4. CONNECTION MANAGEMENT
========================================================= */

function createConnection(source, target, options = {}) {
    source = cleanText(source);
    target = cleanText(target);

    if (!systems.has(source)) {
        throw new Error("Không tìm thấy hệ thống nguồn.");
    }

    if (!systems.has(target)) {
        throw new Error("Không tìm thấy hệ thống đích.");
    }

    if (source === target) {
        throw new Error("Không thể kết nối hệ thống với chính nó.");
    }

    if (connections.size >= CONFIG.MAX_CONNECTIONS) {
        throw new Error("Đã đạt giới hạn kết nối.");
    }

    const existing = Array.from(connections.values()).find(
        item =>
            item.source === source &&
            item.target === target
    );

    if (existing) {
        return {
            success: true,
            connection: { ...existing },
            alreadyExists: true
        };
    }

    const connection = {
        id: createId(),
        source,
        target,
        enabled: options.enabled !== false,
        permissions: Array.isArray(options.permissions)
            ? options.permissions.map(cleanText)
            : ["send"],
        createdAt: now(),
        totalTransfers: 0,
        failedTransfers: 0
    };

    connections.set(connection.id, connection);

    return {
        success: true,
        connection: { ...connection }
    };
}

function removeConnection(id) {
    return connections.delete(cleanText(id));
}

function getConnection(id) {
    const connection = connections.get(cleanText(id));

    return connection
        ? { ...connection }
        : null;
}

function listConnections() {
    return Array.from(connections.values())
        .map(connection => ({ ...connection }));
}

function setConnectionStatus(id, enabled) {
    const connection = connections.get(cleanText(id));

    if (!connection) return false;

    connection.enabled = Boolean(enabled);

    return true;
}

/* =========================================================
   5. CHECK CONNECTION PERMISSION
========================================================= */

function canTransfer(connection, action = "send") {
    if (!connection || !connection.enabled) {
        return false;
    }

    return connection.permissions.includes(action);
}

/* =========================================================
   6. REQUEST TIMEOUT
========================================================= */

function withTimeout(promise, timeout = CONFIG.REQUEST_TIMEOUT) {
    let timer;

    const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
            reject(new Error("Yêu cầu đã vượt quá thời gian chờ."));
        }, timeout);
    });

    return Promise.race([
        promise,
        timeoutPromise
    ]).finally(() => {
        clearTimeout(timer);
    });
}

/*
   Lưu ý:
   Promise.race không dừng được handler đang chạy.
   Handler cần tự hỗ trợ AbortSignal nếu muốn hủy thật sự.
*/

/* =========================================================
   7. SEND DATA BETWEEN SYSTEMS
========================================================= */

async function sendRequest(options = {}) {
    const sourceName = cleanText(options.source);
    const targetName = cleanText(options.target);

    const action = cleanText(options.action) || "process";

    const source = systems.get(sourceName);
    const target = systems.get(targetName);

    if (!source || !target) {
        throw new Error("Hệ thống nguồn hoặc đích không tồn tại.");
    }

    if (!source.enabled || !target.enabled) {
        throw new Error("Một trong hai hệ thống đang bị tắt.");
    }

    const connection = Array.from(connections.values()).find(
        item =>
            item.source === sourceName &&
            item.target === targetName
    );

    if (!canTransfer(connection, "send")) {
        throw new Error("Không có quyền gửi dữ liệu qua kết nối này.");
    }

    const payload = options.payload ?? {};

    if (estimateSize(payload) > CONFIG.MAX_PAYLOAD_SIZE) {
        throw new Error("Dữ liệu gửi vượt quá giới hạn.");
    }

    const requestId = createId();

    const startedAt = Date.now();

    try {
        const result = await withTimeout(
            target.handler({
                requestId,
                source: sourceName,
                target: targetName,
                action,
                payload,
                timestamp: now()
            }),
            options.timeout || CONFIG.REQUEST_TIMEOUT
        );

        source.totalRequests++;
        target.totalRequests++;

        source.lastUsedAt = now();
        target.lastUsedAt = now();

        connection.totalTransfers++;

        const record = {
            id: requestId,
            source: sourceName,
            target: targetName,
            action,
            status: "success",
            duration: Date.now() - startedAt,
            createdAt: now()
        };

        saveHistory(record);

        emitEvent("integration:success", record);

        return {
            success: true,
            requestId,
            source: sourceName,
            target: targetName,
            result,
            duration: record.duration
        };

    } catch (error) {
        source.failedRequests++;
        target.failedRequests++;
        connection.failedTransfers++;

        const record = {
            id: requestId,
            source: sourceName,
            target: targetName,
            action,
            status: "failed",
            error: error.message,
            duration: Date.now() - startedAt,
            createdAt: now()
        };

        saveHistory(record);

        emitEvent("integration:failure", record);

        throw error;
    }
}

/* =========================================================
   8. BROADCAST
========================================================= */

async function broadcast(options = {}) {
    const source = cleanText(options.source);

    if (!systems.has(source)) {
        throw new Error("Không tìm thấy hệ thống gửi.");
    }

    const targets = Array.from(connections.values())
        .filter(connection =>
            connection.source === source &&
            connection.enabled
        )
        .map(connection => connection.target);

    const results = await Promise.allSettled(
        targets.map(target =>
            sendRequest({
                source,
                target,
                action: options.action || "broadcast",
                payload: options.payload,
                timeout: options.timeout
            })
        )
    );

    return {
        source,
        totalTargets: targets.length,
        successful: results.filter(
            result => result.status === "fulfilled"
        ).length,
        failed: results.filter(
            result => result.status === "rejected"
        ).length,
        results: results.map(result =>
            result.status === "fulfilled"
                ? result.value
                : {
                    success: false,
                    error: result.reason?.message
                }
        )
    };
}

/* =========================================================
   9. EVENT SYSTEM
========================================================= */

function onEvent(eventName, handler) {
    eventName = cleanText(eventName);

    if (!eventName || typeof handler !== "function") {
        throw new Error("Tên sự kiện hoặc handler không hợp lệ.");
    }

    if (!eventListeners.has(eventName)) {
        eventListeners.set(eventName, new Set());
    }

    eventListeners.get(eventName).add(handler);

    return {
        success: true,
        event: eventName
    };
}

function offEvent(eventName, handler) {
    const listeners = eventListeners.get(cleanText(eventName));

    if (!listeners) return false;

    return listeners.delete(handler);
}

function emitEvent(eventName, data = {}) {
    eventName = cleanText(eventName);

    const listeners = eventListeners.get(eventName);

    if (!listeners) return 0;

    let delivered = 0;

    for (const handler of listeners) {
        try {
            handler({
                event: eventName,
                data: cloneData(data),
                timestamp: now()
            });

            delivered++;
        } catch {
            // Một listener lỗi không làm dừng listener khác.
        }
    }

    return delivered;
}

/* =========================================================
   10. HISTORY
========================================================= */

function saveHistory(record) {
    integrationHistory.set(record.id, record);

    while (integrationHistory.size > CONFIG.MAX_HISTORY) {
        const oldest = integrationHistory.keys().next().value;
        integrationHistory.delete(oldest);
    }
}

function getHistory(limit = 50) {
    return Array.from(integrationHistory.values())
        .slice(-Math.max(1, limit))
        .reverse();
}

function getHistoryRecord(id) {
    return integrationHistory.get(cleanText(id)) || null;
}

function deleteHistoryRecord(id) {
    return integrationHistory.delete(cleanText(id));
}

function clearHistory() {
    integrationHistory.clear();

    return true;
}

/* =========================================================
   11. SYSTEM HEALTH
========================================================= */

function getSystemHealth(name) {
    const system = systems.get(cleanText(name));

    if (!system) {
        return {
            found: false,
            status: "not_found"
        };
    }

    return {
        found: true,
        name: system.name,
        enabled: system.enabled,
        status: system.enabled ? "registered" : "disabled",
        totalRequests: system.totalRequests,
        failedRequests: system.failedRequests
    };
}

function getAllHealth() {
    const allSystems = listSystems();

    return {
        totalSystems: allSystems.length,
        enabled: allSystems.filter(item => item.enabled).length,
        disabled: allSystems.filter(item => !item.enabled).length,
        systems: allSystems.map(item =>
            getSystemHealth(item.name)
        )
    };
}

/* =========================================================
   12. WEBSITE INTEGRATION ADAPTER
========================================================= */

/*
   Đăng ký website bên ngoài dưới dạng một hệ thống.

   Đây chỉ là adapter nội bộ.
   Để website thực sự giao tiếp với backend,
   cần API endpoint, xác thực và cấu hình mạng riêng.
*/

function registerWebsite(name, handler, options = {}) {
    return registerSystem(name, handler, {
        category: "website",
        version: options.version || "1.0.0",
        description:
            options.description || "External website integration",
        enabled: options.enabled
    });
}

function connectMathWebsite(handler) {
    const name = "toan-tri-thuc";

    if (systems.has(name)) {
        throw new Error("Website Toán Tri Thức đã được đăng ký.");
    }

    const registration = registerWebsite(
        name,
        handler,
        {
            description:
                "Kết nối website Toán Tri Thức với AI UNIVERSE."
        }
    );

    return {
        ...registration,
        instructions:
            "Cần tạo API endpoint phía website để trao đổi dữ liệu thật."
    };
}

/* =========================================================
   13. ROUTE REQUEST
========================================================= */

async function routeRequest(options = {}) {
    const target = cleanText(options.target);

    if (!target) {
        throw new Error("Chưa chỉ định hệ thống đích.");
    }

    const source = cleanText(options.source) || "ai-universe-core";

    if (!systems.has(source)) {
        throw new Error("Hệ thống gửi chưa được đăng ký.");
    }

    return sendRequest({
        source,
        target,
        action: options.action,
        payload: options.payload,
        timeout: options.timeout
    });
}

/* =========================================================
   14. STATISTICS
========================================================= */

function getIntegrationStats() {
    const history = Array.from(
        integrationHistory.values()
    );

    return {
        totalSystems: systems.size,
        totalConnections: connections.size,
        totalRequests: history.length,

        successfulRequests: history.filter(
            item => item.status === "success"
        ).length,

        failedRequests: history.filter(
            item => item.status === "failed"
        ).length,

        registeredEvents: eventListeners.size
    };
}

/* =========================================================
   15. SYSTEM STATUS
========================================================= */

function getIntegrationStatus() {
    return {
        name: "AI Universe Integration Core",
        version: "1.0.0",
        status: "ready",

        systems: systems.size,
        connections: connections.size,
        history: integrationHistory.size,

        capabilities: [
            "system_registration",
            "system_management",
            "connection_management",
            "permission_checking",
            "request_routing",
            "data_transfer",
            "broadcast",
            "event_management",
            "website_adapter",
            "health_monitoring",
            "history_management"
        ],

        limitations: [
            "Chưa tự tạo API cho website bên ngoài.",
            "Chưa tự xác thực người dùng website.",
            "Các hệ thống phải được đăng ký trước.",
            "Dữ liệu lịch sử hiện lưu trong RAM."
        ]
    };
}

/* =========================================================
   16. EXPORT
========================================================= */

module.exports = {
    CONFIG,

    registerSystem,
    unregisterSystem,
    enableSystem,
    disableSystem,
    getSystem,
    listSystems,

    createConnection,
    removeConnection,
    getConnection,
    listConnections,
    setConnectionStatus,

    sendRequest,
    broadcast,
    routeRequest,

    onEvent,
    offEvent,
    emitEvent,

    getHistory,
    getHistoryRecord,
    deleteHistoryRecord,
    clearHistory,

    getSystemHealth,
    getAllHealth,

    registerWebsite,
    connectMathWebsite,

    getIntegrationStats,
    getIntegrationStatus
};