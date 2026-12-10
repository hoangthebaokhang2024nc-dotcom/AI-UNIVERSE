"use strict";

/* =====================================================
   AI UNIVERSE - COMMUNICATION ENGINE
   Bộ giao tiếp giữa các module
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_MODULES: 100,
    MAX_MESSAGE_SIZE: 50000,
    MAX_LOGS: 2000,
    MAX_HISTORY: 500,
    MAX_LISTENERS_PER_EVENT: 100
};

const MESSAGE_TYPES = {
    REQUEST: "request",
    RESPONSE: "response",
    EVENT: "event",
    COMMAND: "command",
    NOTIFICATION: "notification",
    ERROR: "error"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const modules = new Map();
const listeners = new Map();
const messageHistory = [];
const communicationLogs = [];

const pendingRequests = new Map();

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function generateId(prefix = "msg") {
    return `${prefix}_${crypto.randomUUID()}`;
}

function getTimestamp() {
    return new Date().toISOString();
}

function cloneData(data) {
    if (data === undefined) return null;

    return JSON.parse(JSON.stringify(data));
}

function getDataSize(data) {
    try {
        return Buffer.byteLength(JSON.stringify(data), "utf8");
    } catch {
        return Infinity;
    }
}

function addLog(level, action, details = {}) {
    const log = {
        id: generateId("log"),
        level,
        action,
        details,
        timestamp: getTimestamp()
    };

    communicationLogs.unshift(log);

    if (communicationLogs.length > CONFIG.MAX_LOGS) {
        communicationLogs.pop();
    }

    return log;
}

function addHistory(message) {
    messageHistory.unshift(message);

    if (messageHistory.length > CONFIG.MAX_HISTORY) {
        messageHistory.pop();
    }
}

/* =====================================================
   4. ĐĂNG KÝ MODULE
===================================================== */

function registerModule({
    name,
    description = "",
    capabilities = []
} = {}) {
    if (!name || typeof name !== "string") {
        throw new Error("Tên module không hợp lệ.");
    }

    if (modules.has(name)) {
        throw new Error(`Module "${name}" đã được đăng ký.`);
    }

    if (modules.size >= CONFIG.MAX_MODULES) {
        throw new Error("Đã đạt giới hạn số module.");
    }

    const moduleInfo = {
        name,
        description,
        capabilities: Array.isArray(capabilities)
            ? capabilities
            : [],
        status: "active",
        registeredAt: getTimestamp(),
        lastActiveAt: getTimestamp(),
        messagesReceived: 0,
        messagesSent: 0
    };

    modules.set(name, moduleInfo);

    addLog("info", "MODULE_REGISTERED", {
        module: name
    });

    return cloneData(moduleInfo);
}

/* =====================================================
   5. HỦY ĐĂNG KÝ MODULE
===================================================== */

function unregisterModule(name) {
    if (!modules.has(name)) {
        return false;
    }

    modules.delete(name);
    listeners.delete(name);

    for (const [event, eventListeners] of listeners.entries()) {
        listeners.set(
            event,
            eventListeners.filter(item => item.module !== name)
        );
    }

    addLog("warning", "MODULE_UNREGISTERED", {
        module: name
    });

    return true;
}

/* =====================================================
   6. KIỂM TRA MODULE
===================================================== */

function getModule(name) {
    const moduleInfo = modules.get(name);

    if (!moduleInfo) return null;

    return cloneData(moduleInfo);
}

function listModules() {
    return Array.from(modules.values()).map(cloneData);
}

function setModuleStatus(name, status) {
    const moduleInfo = modules.get(name);

    if (!moduleInfo) {
        throw new Error("Không tìm thấy module.");
    }

    const allowedStatuses = [
        "active",
        "inactive",
        "busy",
        "error"
    ];

    if (!allowedStatuses.includes(status)) {
        throw new Error("Trạng thái module không hợp lệ.");
    }

    moduleInfo.status = status;
    moduleInfo.lastActiveAt = getTimestamp();

    addLog("info", "MODULE_STATUS_CHANGED", {
        module: name,
        status
    });

    return cloneData(moduleInfo);
}

/* =====================================================
   7. TẠO GÓI TIN NHẮN CHUẨN
===================================================== */

function createMessage({
    source,
    target,
    type = MESSAGE_TYPES.EVENT,
    payload = {},
    correlationId = null
} = {}) {
    if (!source || typeof source !== "string") {
        throw new Error("Nguồn gửi không hợp lệ.");
    }

    if (!modules.has(source)) {
        throw new Error(`Module gửi "${source}" chưa đăng ký.`);
    }

    if (target !== "*" && !modules.has(target)) {
        throw new Error(`Module nhận "${target}" chưa đăng ký.`);
    }

    if (!Object.values(MESSAGE_TYPES).includes(type)) {
        throw new Error("Loại tin nhắn không hợp lệ.");
    }

    if (getDataSize(payload) > CONFIG.MAX_MESSAGE_SIZE) {
        throw new Error("Dữ liệu tin nhắn vượt quá giới hạn.");
    }

    return {
        id: generateId(),
        source,
        target,
        type,
        payload: cloneData(payload),
        correlationId,
        timestamp: getTimestamp()
    };
}

/* =====================================================
   8. KIỂM TRA TIN NHẮN
===================================================== */

function validateMessage(message) {
    if (!message || typeof message !== "object") {
        return {
            valid: false,
            error: "Tin nhắn không hợp lệ."
        };
    }

    const requiredFields = [
        "id",
        "source",
        "target",
        "type",
        "payload",
        "timestamp"
    ];

    for (const field of requiredFields) {
        if (!(field in message)) {
            return {
                valid: false,
                error: `Thiếu trường ${field}.`
            };
        }
    }

    if (!modules.has(message.source)) {
        return {
            valid: false,
            error: "Module nguồn chưa đăng ký."
        };
    }

    if (
        message.target !== "*" &&
        !modules.has(message.target)
    ) {
        return {
            valid: false,
            error: "Module đích chưa đăng ký."
        };
    }

    if (!Object.values(MESSAGE_TYPES).includes(message.type)) {
        return {
            valid: false,
            error: "Loại tin nhắn không hợp lệ."
        };
    }

    if (getDataSize(message.payload) > CONFIG.MAX_MESSAGE_SIZE) {
        return {
            valid: false,
            error: "Dữ liệu quá lớn."
        };
    }

    return {
        valid: true,
        error: null
    };
}

/* =====================================================
   9. ĐĂNG KÝ NGƯỜI NGHE SỰ KIỆN
===================================================== */

function subscribe(eventName, moduleName, callback) {
    if (!eventName || typeof eventName !== "string") {
        throw new Error("Tên sự kiện không hợp lệ.");
    }

    if (!modules.has(moduleName)) {
        throw new Error("Module chưa được đăng ký.");
    }

    if (typeof callback !== "function") {
        throw new Error("Callback không hợp lệ.");
    }

    if (!listeners.has(eventName)) {
        listeners.set(eventName, []);
    }

    const eventListeners = listeners.get(eventName);

    if (
        eventListeners.length >=
        CONFIG.MAX_LISTENERS_PER_EVENT
    ) {
        throw new Error("Sự kiện đã đạt giới hạn người nghe.");
    }

    const listener = {
        id: generateId("listener"),
        module: moduleName,
        callback
    };

    eventListeners.push(listener);

    addLog("info", "EVENT_SUBSCRIBED", {
        eventName,
        module: moduleName
    });

    return listener.id;
}

/* =====================================================
   10. HỦY ĐĂNG KÝ SỰ KIỆN
===================================================== */

function unsubscribe(listenerId) {
    for (const [eventName, eventListeners] of listeners.entries()) {
        const index = eventListeners.findIndex(
            item => item.id === listenerId
        );

        if (index !== -1) {
            const removed = eventListeners.splice(index, 1)[0];

            addLog("info", "EVENT_UNSUBSCRIBED", {
                eventName,
                module: removed.module
            });

            return true;
        }
    }

    return false;
}

/* =====================================================
   11. GỬI TIN NHẮN
===================================================== */

function sendMessage(options = {}) {
    let message;

    try {
        message = createMessage(options);
    } catch (error) {
        addLog("error", "MESSAGE_CREATION_FAILED", {
            error: error.message
        });

        throw error;
    }

    const validation = validateMessage(message);

    if (!validation.valid) {
        throw new Error(validation.error);
    }

    const sourceModule = modules.get(message.source);

    sourceModule.messagesSent++;
    sourceModule.lastActiveAt = getTimestamp();

    const recipients = message.target === "*"
        ? Array.from(modules.keys()).filter(
            name => name !== message.source
        )
        : [message.target];

    let delivered = 0;

    for (const recipient of recipients) {
        const recipientModule = modules.get(recipient);

        if (!recipientModule || recipientModule.status === "inactive") {
            continue;
        }

        recipientModule.messagesReceived++;
        recipientModule.lastActiveAt = getTimestamp();

        delivered++;
    }

    addHistory(message);

    addLog("info", "MESSAGE_SENT", {
        messageId: message.id,
        source: message.source,
        target: message.target,
        delivered
    });

    return {
        success: true,
        message: cloneData(message),
        delivered
    };
}

/* =====================================================
   12. PHÁT SỰ KIỆN
===================================================== */

async function publishEvent({
    source,
    eventName,
    payload = {}
} = {}) {
    if (!eventName || typeof eventName !== "string") {
        throw new Error("Tên sự kiện không hợp lệ.");
    }

    const result = sendMessage({
        source,
        target: "*",
        type: MESSAGE_TYPES.EVENT,
        payload: {
            eventName,
            data: payload
        }
    });

    const eventListeners = listeners.get(eventName) || [];

    const results = [];

    for (const listener of eventListeners) {
        try {
            const output = await listener.callback(
                cloneData(result.message.payload.data),
                cloneData(result.message)
            );

            results.push({
                module: listener.module,
                success: true,
                output: output === undefined ? null : output
            });
        } catch (error) {
            results.push({
                module: listener.module,
                success: false,
                error: error.message
            });

            addLog("error", "EVENT_CALLBACK_FAILED", {
                eventName,
                module: listener.module,
                error: error.message
            });
        }
    }

    addLog("info", "EVENT_PUBLISHED", {
        eventName,
        listenerCount: eventListeners.length
    });

    return {
        success: true,
        eventName,
        delivered: result.delivered,
        listeners: results
    };
}

/* =====================================================
   13. GỬI YÊU CẦU VÀ CHỜ PHẢN HỒI
===================================================== */

function createRequest({
    source,
    target,
    payload = {},
    timeout = 10000
} = {}) {
    const requestId = generateId("request");

    const result = sendMessage({
        source,
        target,
        type: MESSAGE_TYPES.REQUEST,
        payload,
        correlationId: requestId
    });

    let timer;

    const responsePromise = new Promise((resolve, reject) => {
        timer = setTimeout(() => {
            pendingRequests.delete(requestId);
            reject(new Error("Yêu cầu hết thời gian chờ."));
        }, timeout);

        pendingRequests.set(requestId, {
            resolve,
            reject,
            timer,
            source,
            target
        });
    });

    return {
        requestId,
        message: result.message,
        response: responsePromise
    };
}

/* =====================================================
   14. TRẢ LỜI YÊU CẦU
===================================================== */

function respondToRequest({
    source,
    target,
    correlationId,
    payload = {}
} = {}) {
    if (!correlationId) {
        throw new Error("Thiếu correlationId.");
    }

    const pending = pendingRequests.get(correlationId);

    if (!pending) {
        throw new Error("Không tìm thấy yêu cầu đang chờ.");
    }

    if (source !== pending.target || target !== pending.source) {
        throw new Error("Module phản hồi không khớp.");
    }

    const result = sendMessage({
        source,
        target,
        type: MESSAGE_TYPES.RESPONSE,
        payload,
        correlationId
    });

    clearTimeout(pending.timer);
    pendingRequests.delete(correlationId);

    pending.resolve(cloneData(result.message));

    return {
        success: true,
        message: result.message
    };
}

/* =====================================================
   15. LỊCH SỬ GIAO TIẾP
===================================================== */

function getMessageHistory({
    limit = 50,
    source = null,
    target = null,
    type = null
} = {}) {
    return messageHistory
        .filter(message => {
            if (source && message.source !== source) return false;
            if (target && message.target !== target) return false;
            if (type && message.type !== type) return false;

            return true;
        })
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_HISTORY)))
        .map(cloneData);
}

/* =====================================================
   16. NHẬT KÝ HỆ THỐNG
===================================================== */

function getCommunicationLogs({
    limit = 100,
    level = null,
    action = null
} = {}) {
    return communicationLogs
        .filter(log => {
            if (level && log.level !== level) return false;
            if (action && log.action !== action) return false;

            return true;
        })
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(cloneData);
}

/* =====================================================
   17. THỐNG KÊ
===================================================== */

function getCommunicationStats() {
    const moduleList = Array.from(modules.values());

    return {
        totalModules: modules.size,
        activeModules: moduleList.filter(
            item => item.status === "active"
        ).length,
        inactiveModules: moduleList.filter(
            item => item.status === "inactive"
        ).length,
        totalMessages: messageHistory.length,
        totalLogs: communicationLogs.length,
        pendingRequests: pendingRequests.size,
        registeredEvents: listeners.size,
        totalListeners: Array.from(listeners.values())
            .reduce((total, items) => total + items.length, 0)
    };
}

/* =====================================================
   18. TRẠNG THÁI
===================================================== */

function getCommunicationStatus() {
    return {
        name: "Communication Engine",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        networkCommunication: false,
        arbitraryCodeExecution: false,
        messageTypes: Object.values(MESSAGE_TYPES),
        stats: getCommunicationStats()
    };
}

/* =====================================================
   19. XÓA DỮ LIỆU GIAO TIẾP
===================================================== */

function clearCommunicationData() {
    for (const pending of pendingRequests.values()) {
        clearTimeout(pending.timer);
        pending.reject(
            new Error("Dữ liệu giao tiếp đã được xóa.")
        );
    }

    pendingRequests.clear();
    messageHistory.length = 0;
    communicationLogs.length = 0;

    addLog("warning", "COMMUNICATION_DATA_CLEARED", {});

    return true;
}

/* =====================================================
   20. EXPORT
===================================================== */

module.exports = {
    MESSAGE_TYPES,

    registerModule,
    unregisterModule,
    getModule,
    listModules,
    setModuleStatus,

    createMessage,
    validateMessage,
    sendMessage,

    subscribe,
    unsubscribe,
    publishEvent,

    createRequest,
    respondToRequest,

    getMessageHistory,
    getCommunicationLogs,
    getCommunicationStats,
    getCommunicationStatus,

    clearCommunicationData
};