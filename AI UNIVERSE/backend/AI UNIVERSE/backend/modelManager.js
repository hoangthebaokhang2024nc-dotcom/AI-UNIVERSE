"use strict";

/* =====================================================
   AI UNIVERSE
   MODEL MANAGER
   Version 1.0.0

   Bộ quản lý các mô hình trí tuệ nhân tạo.
===================================================== */

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    maxModels: 100,
    maxLogs: 2000,
    defaultModel: null
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const modelStore = new Map();
const modelLogs = [];

let defaultModelId = CONFIG.defaultModel;

/* =====================================================
   3. CÁC NHÀ CUNG CẤP
===================================================== */

const PROVIDERS = {
    OPENAI: "openai",
    GOOGLE: "google",
    ANTHROPIC: "anthropic",
    DEEPSEEK: "deepseek",
    LOCAL: "local",
    CUSTOM: "custom"
};

/* =====================================================
   4. CÁC NĂNG LỰC
===================================================== */

const CAPABILITIES = [
    "reasoning",
    "mathematics",
    "writing",
    "coding",
    "research",
    "vision",
    "document",
    "multimodal",
    "translation",
    "general"
];

/* =====================================================
   5. TRẠNG THÁI MÔ HÌNH
===================================================== */

const MODEL_STATUS = {
    REGISTERED: "registered",
    CONNECTED: "connected",
    DISCONNECTED: "disconnected",
    ERROR: "error",
    DISABLED: "disabled"
};

/* =====================================================
   6. TẠO ID
===================================================== */

function createId() {
    return (
        "model_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 9)
    );
}

/* =====================================================
   7. GHI NHẬT KÝ
===================================================== */

function addLog(type, message, details = {}) {
    const log = {
        id: createId(),
        type,
        message,
        details,
        createdAt: new Date().toISOString()
    };

    modelLogs.unshift(log);

    if (modelLogs.length > CONFIG.maxLogs) {
        modelLogs.pop();
    }

    return log;
}

/* =====================================================
   8. KIỂM TRA THÔNG TIN MÔ HÌNH
===================================================== */

function validateModel(data = {}) {
    const issues = [];

    if (
        !data.name ||
        typeof data.name !== "string"
    ) {
        issues.push("Tên mô hình không hợp lệ.");
    }

    if (
        !data.provider ||
        !Object.values(PROVIDERS).includes(data.provider)
    ) {
        issues.push("Nhà cung cấp không hợp lệ.");
    }

    if (
        !data.capabilities ||
        !Array.isArray(data.capabilities)
    ) {
        issues.push("Danh sách năng lực không hợp lệ.");
    }

    if (
        data.capabilities &&
        Array.isArray(data.capabilities)
    ) {
        for (const capability of data.capabilities) {
            if (!CAPABILITIES.includes(capability)) {
                issues.push(
                    "Năng lực không được hỗ trợ: " +
                    capability
                );
            }
        }
    }

    return {
        valid: issues.length === 0,
        issues
    };
}

/* =====================================================
   9. ĐĂNG KÝ MÔ HÌNH
===================================================== */

function registerModel(data = {}) {
    const validation = validateModel(data);

    if (!validation.valid) {
        return {
            success: false,
            error: validation.issues
        };
    }

    if (modelStore.size >= CONFIG.maxModels) {
        return {
            success: false,
            error: "Đã đạt giới hạn số lượng mô hình."
        };
    }

    const id = createId();

    const model = {
        id,

        name: data.name.trim(),

        provider: data.provider,

        modelName: data.modelName || data.name,

        description: data.description || "",

        capabilities: [
            ...new Set(data.capabilities)
        ],

        priority: Number(data.priority) || 1,

        status: MODEL_STATUS.REGISTERED,

        enabled: data.enabled !== false,

        connected: false,

        registeredAt: new Date().toISOString(),

        lastUsedAt: null,

        usageCount: 0,

        errorCount: 0
    };

    modelStore.set(id, model);

    if (!defaultModelId) {
        defaultModelId = id;
    }

    addLog(
        "model_registered",
        "Đã đăng ký mô hình mới.",
        { modelId: id }
    );

    return {
        success: true,
        model
    };
}

/* =====================================================
   10. LẤY THÔNG TIN MÔ HÌNH
===================================================== */

function getModel(id) {
    return modelStore.get(id) || null;
}

/* =====================================================
   11. DANH SÁCH MÔ HÌNH
===================================================== */

function listModels(options = {}) {
    let models = [
        ...modelStore.values()
    ];

    if (options.provider) {
        models = models.filter(
            model => model.provider === options.provider
        );
    }

    if (options.capability) {
        models = models.filter(
            model =>
                model.capabilities.includes(
                    options.capability
                )
        );
    }

    if (options.status) {
        models = models.filter(
            model => model.status === options.status
        );
    }

    if (options.enabled !== undefined) {
        models = models.filter(
            model => model.enabled === options.enabled
        );
    }

    return models.sort(
        (a, b) => b.priority - a.priority
    );
}

/* =====================================================
   12. CẬP NHẬT TRẠNG THÁI
===================================================== */

function updateModelStatus(id, status) {
    const model = modelStore.get(id);

    if (!model) {
        return {
            success: false,
            error: "Không tìm thấy mô hình."
        };
    }

    if (!Object.values(MODEL_STATUS).includes(status)) {
        return {
            success: false,
            error: "Trạng thái không hợp lệ."
        };
    }

    model.status = status;

    model.connected = (
        status === MODEL_STATUS.CONNECTED
    );

    addLog(
        "model_status_updated",
        "Trạng thái mô hình đã thay đổi.",
        {
            modelId: id,
            status
        }
    );

    return {
        success: true,
        model
    };
}

/* =====================================================
   13. BẬT / TẮT MÔ HÌNH
===================================================== */

function setModelEnabled(id, enabled) {
    const model = modelStore.get(id);

    if (!model) {
        return {
            success: false,
            error: "Không tìm thấy mô hình."
        };
    }

    model.enabled = Boolean(enabled);

    if (!model.enabled) {
        model.connected = false;
        model.status = MODEL_STATUS.DISABLED;
    } else {
        model.status = MODEL_STATUS.REGISTERED;
    }

    addLog(
        "model_enabled_updated",
        "Đã cập nhật trạng thái hoạt động.",
        {
            modelId: id,
            enabled: model.enabled
        }
    );

    return {
        success: true,
        model
    };
}

/* =====================================================
   14. CHỌN MÔ HÌNH MẶC ĐỊNH
===================================================== */

function setDefaultModel(id) {
    const model = modelStore.get(id);

    if (!model) {
        return {
            success: false,
            error: "Không tìm thấy mô hình."
        };
    }

    if (!model.enabled) {
        return {
            success: false,
            error: "Mô hình đang bị tắt."
        };
    }

    defaultModelId = id;

    addLog(
        "default_model_changed",
        "Đã thay đổi mô hình mặc định.",
        { modelId: id }
    );

    return {
        success: true,
        defaultModelId
    };
}

function getDefaultModel() {
    if (!defaultModelId) {
        return null;
    }

    return getModel(defaultModelId);
}

/* =====================================================
   15. TÌM MÔ HÌNH PHÙ HỢP
===================================================== */

function selectModel(capability, options = {}) {
    if (!CAPABILITIES.includes(capability)) {
        return {
            success: false,
            error: "Năng lực không hợp lệ."
        };
    }

    const candidates = listModels({
        capability,
        enabled: true
    }).filter(model =>
        model.status !== MODEL_STATUS.ERROR &&
        model.status !== MODEL_STATUS.DISABLED
    );

    if (options.provider) {
        const filtered = candidates.filter(
            model => model.provider === options.provider
        );

        if (filtered.length > 0) {
            return {
                success: true,
                model: filtered[0]
            };
        }
    }

    if (candidates.length === 0) {
        return {
            success: false,
            error: "Chưa có mô hình phù hợp.",
            capability
        };
    }

    return {
        success: true,
        model: candidates[0]
    };
}

/* =====================================================
   16. GHI NHẬN SỬ DỤNG
===================================================== */

function recordModelUsage(id, success = true) {
    const model = modelStore.get(id);

    if (!model) {
        return {
            success: false,
            error: "Không tìm thấy mô hình."
        };
    }

    model.usageCount++;

    model.lastUsedAt = new Date().toISOString();

    if (!success) {
        model.errorCount++;
        model.status = MODEL_STATUS.ERROR;
        model.connected = false;
    }

    return {
        success: true,
        model
    };
}

/* =====================================================
   17. XÓA MÔ HÌNH
===================================================== */

function deleteModel(id) {
    if (!modelStore.has(id)) {
        return false;
    }

    modelStore.delete(id);

    if (defaultModelId === id) {
        defaultModelId = null;

        const nextModel = listModels({
            enabled: true
        })[0];

        if (nextModel) {
            defaultModelId = nextModel.id;
        }
    }

    addLog(
        "model_deleted",
        "Đã xóa mô hình.",
        { modelId: id }
    );

    return true;
}

/* =====================================================
   18. THỐNG KÊ
===================================================== */

function getModelStats() {
    const models = [
        ...modelStore.values()
    ];

    return {
        total: models.length,

        connected: models.filter(
            model => model.connected
        ).length,

        disconnected: models.filter(
            model =>
                model.status === MODEL_STATUS.DISCONNECTED
        ).length,

        registered: models.filter(
            model =>
                model.status === MODEL_STATUS.REGISTERED
        ).length,

        disabled: models.filter(
            model => !model.enabled
        ).length,

        totalUsage: models.reduce(
            (sum, model) => sum + model.usageCount,
            0
        ),

        totalErrors: models.reduce(
            (sum, model) => sum + model.errorCount,
            0
        )
    };
}

/* =====================================================
   19. NHẬT KÝ
===================================================== */

function getModelLogs(limit = 50) {
    const safeLimit = Math.max(
        1,
        Math.min(Number(limit) || 50, 500)
    );

    return modelLogs.slice(0, safeLimit);
}

/* =====================================================
   20. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getModelManagerStatus() {
    return {
        name: "AI UNIVERSE Model Manager",

        version: "1.0.0",

        active: true,

        registeredModels: modelStore.size,

        defaultModelId,

        capabilities: {
            modelRegistration: true,
            modelSelection: true,
            modelManagement: true,
            usageTracking: true,
            providerManagement: true
        },

        realModelExecution: false,

        apiConnection: false,

        storage: "memory",

        note:
            "Đây là bộ quản lý mô hình. " +
            "Chưa có API hoặc mô hình thực tế được kết nối."
    };
}

/* =====================================================
   21. EXPORT
===================================================== */

module.exports = {
    PROVIDERS,
    CAPABILITIES,
    MODEL_STATUS,

    registerModel,
    getModel,
    listModels,

    updateModelStatus,
    setModelEnabled,

    setDefaultModel,
    getDefaultModel,

    selectModel,
    recordModelUsage,

    deleteModel,

    getModelStats,
    getModelLogs,
    getModelManagerStatus
};