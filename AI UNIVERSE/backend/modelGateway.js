"use strict";

/* =====================================================
   AI UNIVERSE - MODEL GATEWAY
   Cổng kết nối các mô hình AI
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_PROVIDERS: 50,
    MAX_REQUESTS: 1000,
    MAX_LOGS: 2000,
    DEFAULT_TIMEOUT: 30000,
    MAX_INPUT_LENGTH: 50000,
    MAX_OUTPUT_LENGTH: 100000
};

const PROVIDER_STATUS = {
    REGISTERED: "registered",
    CONNECTED: "connected",
    DISCONNECTED: "disconnected",
    ERROR: "error",
    DISABLED: "disabled"
};

const REQUEST_STATUS = {
    PENDING: "pending",
    COMPLETED: "completed",
    FAILED: "failed",
    TIMEOUT: "timeout"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const providers = new Map();
const requests = new Map();
const gatewayLogs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function generateId(prefix = "gateway") {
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
    gatewayLogs.unshift({
        id: generateId("log"),
        action,
        details,
        timestamp: timestamp()
    });

    if (gatewayLogs.length > CONFIG.MAX_LOGS) {
        gatewayLogs.pop();
    }
}

function validateText(value, name, maxLength) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${name} không hợp lệ.`);
    }

    if (value.length > maxLength) {
        throw new Error(`${name} vượt quá giới hạn.`);
    }

    return value.trim();
}

/* =====================================================
   4. ĐĂNG KÝ NHÀ CUNG CẤP
===================================================== */

function registerProvider({
    name,
    displayName = "",
    description = "",
    models = [],
    capabilities = [],
    handler,
    timeout = CONFIG.DEFAULT_TIMEOUT
} = {}) {
    name = validateText(name, "Tên provider", 100);

    if (providers.has(name)) {
        throw new Error(`Provider "${name}" đã tồn tại.`);
    }

    if (providers.size >= CONFIG.MAX_PROVIDERS) {
        throw new Error("Đã đạt giới hạn provider.");
    }

    if (typeof handler !== "function") {
        throw new Error("Provider cần có một handler hợp lệ.");
    }

    if (!Array.isArray(models) || !Array.isArray(capabilities)) {
        throw new Error("Danh sách models hoặc capabilities không hợp lệ.");
    }

    if (!Number.isFinite(timeout) || timeout <= 0) {
        throw new Error("Timeout không hợp lệ.");
    }

    const provider = {
        name,
        displayName: displayName || name,
        description,
        models: [...new Set(models.filter(
            item => typeof item === "string" && item.trim()
        ))],
        capabilities: [...new Set(capabilities.filter(
            item => typeof item === "string" && item.trim()
        ))],

        handler,
        timeout,

        status: PROVIDER_STATUS.REGISTERED,
        enabled: true,

        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,

        registeredAt: timestamp(),
        lastUsedAt: null,
        lastError: null
    };

    providers.set(name, provider);

    addLog("PROVIDER_REGISTERED", {
        name,
        models: provider.models
    });

    return getProvider(name);
}

/* =====================================================
   5. LẤY THÔNG TIN PROVIDER
===================================================== */

function getProvider(name) {
    const provider = providers.get(name);

    if (!provider) return null;

    return {
        name: provider.name,
        displayName: provider.displayName,
        description: provider.description,
        models: [...provider.models],
        capabilities: [...provider.capabilities],
        timeout: provider.timeout,
        status: provider.status,
        enabled: provider.enabled,

        totalRequests: provider.totalRequests,
        successfulRequests: provider.successfulRequests,
        failedRequests: provider.failedRequests,

        registeredAt: provider.registeredAt,
        lastUsedAt: provider.lastUsedAt,
        lastError: provider.lastError
    };
}

/* =====================================================
   6. DANH SÁCH PROVIDER
===================================================== */

function listProviders({
    status = null,
    enabled = null
} = {}) {
    return Array.from(providers.values())
        .filter(provider => {
            if (status && provider.status !== status) {
                return false;
            }

            if (
                enabled !== null &&
                provider.enabled !== Boolean(enabled)
            ) {
                return false;
            }

            return true;
        })
        .map(provider => getProvider(provider.name));
}

/* =====================================================
   7. CẬP NHẬT TRẠNG THÁI
===================================================== */

function updateProviderStatus(name, status) {
    const provider = providers.get(name);

    if (!provider) {
        throw new Error("Không tìm thấy provider.");
    }

    if (!Object.values(PROVIDER_STATUS).includes(status)) {
        throw new Error("Trạng thái provider không hợp lệ.");
    }

    provider.status = status;

    addLog("PROVIDER_STATUS_UPDATED", {
        name,
        status
    });

    return getProvider(name);
}

/* =====================================================
   8. BẬT / TẮT PROVIDER
===================================================== */

function setProviderEnabled(name, enabled) {
    const provider = providers.get(name);

    if (!provider) {
        throw new Error("Không tìm thấy provider.");
    }

    provider.enabled = Boolean(enabled);

    if (!provider.enabled) {
        provider.status = PROVIDER_STATUS.DISABLED;
    } else if (provider.status === PROVIDER_STATUS.DISABLED) {
        provider.status = PROVIDER_STATUS.REGISTERED;
    }

    addLog("PROVIDER_ENABLED_CHANGED", {
        name,
        enabled: provider.enabled
    });

    return getProvider(name);
}

/* =====================================================
   9. TÌM PROVIDER THEO NĂNG LỰC
===================================================== */

function findProvidersByCapability(capability) {
    if (typeof capability !== "string") {
        return [];
    }

    return Array.from(providers.values())
        .filter(provider => {
            return (
                provider.enabled &&
                provider.status !== PROVIDER_STATUS.ERROR &&
                provider.capabilities.includes(capability)
            );
        })
        .map(provider => getProvider(provider.name));
}

/* =====================================================
   10. TÌM MODEL
===================================================== */

function findModel(modelName) {
    if (typeof modelName !== "string") {
        return null;
    }

    for (const provider of providers.values()) {
        if (provider.models.includes(modelName)) {
            return {
                provider: provider.name,
                model: modelName,
                available:
                    provider.enabled &&
                    provider.status !== PROVIDER_STATUS.DISABLED &&
                    provider.status !== PROVIDER_STATUS.ERROR
            };
        }
    }

    return null;
}

/* =====================================================
   11. TẠO YÊU CẦU
===================================================== */

function createRequest({
    provider,
    model,
    input,
    options = {}
} = {}) {
    if (!providers.has(provider)) {
        throw new Error("Provider chưa được đăng ký.");
    }

    if (typeof input !== "string" || !input.trim()) {
        throw new Error("Nội dung yêu cầu không hợp lệ.");
    }

    if (input.length > CONFIG.MAX_INPUT_LENGTH) {
        throw new Error("Nội dung yêu cầu quá dài.");
    }

    const providerInfo = providers.get(provider);

    if (
        model &&
        providerInfo.models.length > 0 &&
        !providerInfo.models.includes(model)
    ) {
        throw new Error("Model không thuộc provider đã chọn.");
    }

    return {
        id: generateId("request"),
        provider,
        model: model || null,
        input: input.trim(),
        options: cloneData(options),
        status: REQUEST_STATUS.PENDING,
        output: null,
        error: null,
        createdAt: timestamp(),
        completedAt: null
    };
}

/* =====================================================
   12. GỬI YÊU CẦU ĐẾN MODEL
===================================================== */

async function sendRequest({
    provider,
    model,
    input,
    options = {}
} = {}) {
    const providerInfo = providers.get(provider);

    if (!providerInfo) {
        throw new Error("Provider chưa được đăng ký.");
    }

    if (!providerInfo.enabled) {
        throw new Error("Provider đang bị tắt.");
    }

    if (
        providerInfo.status === PROVIDER_STATUS.DISABLED ||
        providerInfo.status === PROVIDER_STATUS.ERROR
    ) {
        throw new Error("Provider hiện không khả dụng.");
    }

    const request = createRequest({
        provider,
        model,
        input,
        options
    });

    providerInfo.totalRequests++;
    providerInfo.lastUsedAt = timestamp();

    requests.set(request.id, request);

    // Giữ lịch sử trong giới hạn cho phép.
    if (requests.size > CONFIG.MAX_REQUESTS) {
        const oldest = requests.keys().next().value;
        requests.delete(oldest);
    }

    let timeoutId;

    try {
        const handlerPromise = Promise.resolve().then(() => {
            return providerInfo.handler({
                model: request.model,
                input: request.input,
                options: cloneData(request.options),
                requestId: request.id
            });
        });

        const timeoutPromise = new Promise((resolve, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error("Provider phản hồi quá thời gian."));
            }, providerInfo.timeout);
        });

        const output = await Promise.race([
            handlerPromise,
            timeoutPromise
        ]);

        if (typeof output !== "string") {
            throw new Error("Provider trả về kết quả không hợp lệ.");
        }

        if (output.length > CONFIG.MAX_OUTPUT_LENGTH) {
            throw new Error("Kết quả vượt quá giới hạn.");
        }

        request.output = output;
        request.status = REQUEST_STATUS.COMPLETED;
        request.completedAt = timestamp();

        providerInfo.successfulRequests++;
        providerInfo.status = PROVIDER_STATUS.CONNECTED;
        providerInfo.lastError = null;

        addLog("MODEL_REQUEST_COMPLETED", {
            requestId: request.id,
            provider,
            model
        });

        return getRequest(request.id);

    } catch (error) {
        request.error = error.message;
        request.completedAt = timestamp();

        request.status = error.message.includes("quá thời gian")
            ? REQUEST_STATUS.TIMEOUT
            : REQUEST_STATUS.FAILED;

        providerInfo.failedRequests++;
        providerInfo.lastError = error.message;

        if (request.status === REQUEST_STATUS.TIMEOUT) {
            providerInfo.status = PROVIDER_STATUS.ERROR;
        }

        addLog("MODEL_REQUEST_FAILED", {
            requestId: request.id,
            provider,
            error: error.message
        });

        throw error;

    } finally {
        clearTimeout(timeoutId);
    }
}

/* =====================================================
   13. LẤY YÊU CẦU
===================================================== */

function getRequest(requestId) {
    const request = requests.get(requestId);

    if (!request) return null;

    return cloneData(request);
}

/* =====================================================
   14. DANH SÁCH YÊU CẦU
===================================================== */

function listRequests({
    provider = null,
    status = null,
    limit = 50
} = {}) {
    return Array.from(requests.values())
        .filter(request => {
            if (provider && request.provider !== provider) {
                return false;
            }

            if (status && request.status !== status) {
                return false;
            }

            return true;
        })
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        )
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_REQUESTS)))
        .map(cloneData);
}

/* =====================================================
   15. XÓA PROVIDER
===================================================== */

function deleteProvider(name) {
    const provider = providers.get(name);

    if (!provider) return false;

    providers.delete(name);

    addLog("PROVIDER_DELETED", {
        name
    });

    return true;
}

/* =====================================================
   16. THỐNG KÊ
===================================================== */

function getGatewayStats() {
    const allProviders = Array.from(providers.values());
    const allRequests = Array.from(requests.values());

    return {
        totalProviders: allProviders.length,

        enabledProviders: allProviders.filter(
            item => item.enabled
        ).length,

        connectedProviders: allProviders.filter(
            item => item.status === PROVIDER_STATUS.CONNECTED
        ).length,

        totalRequests: allRequests.length,

        completedRequests: allRequests.filter(
            item => item.status === REQUEST_STATUS.COMPLETED
        ).length,

        failedRequests: allRequests.filter(
            item =>
                item.status === REQUEST_STATUS.FAILED ||
                item.status === REQUEST_STATUS.TIMEOUT
        ).length
    };
}

/* =====================================================
   17. NHẬT KÝ
===================================================== */

function getGatewayLogs(limit = 100) {
    return gatewayLogs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(cloneData);
}

/* =====================================================
   18. TRẠNG THÁI
===================================================== */

function getGatewayStatus() {
    return {
        name: "AI UNIVERSE Model Gateway",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        realProvidersConnected: Array.from(providers.values())
            .some(item => item.status === PROVIDER_STATUS.CONNECTED),
        stats: getGatewayStats()
    };
}

/* =====================================================
   19. XÓA LỊCH SỬ
===================================================== */

function clearRequestHistory() {
    requests.clear();

    addLog("REQUEST_HISTORY_CLEARED");

    return true;
}

/* =====================================================
   20. EXPORT
===================================================== */

module.exports = {
    PROVIDER_STATUS,
    REQUEST_STATUS,

    registerProvider,
    getProvider,
    listProviders,

    updateProviderStatus,
    setProviderEnabled,

    findProvidersByCapability,
    findModel,

    createRequest,
    sendRequest,

    getRequest,
    listRequests,

    deleteProvider,

    getGatewayStats,
    getGatewayLogs,
    getGatewayStatus,

    clearRequestHistory
};