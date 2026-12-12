"use strict";

/* =====================================================
   AI UNIVERSE - EVENT BUS
   Hệ thống sự kiện nội bộ
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_EVENTS: 3000,
    MAX_LISTENERS: 500,
    MAX_LOGS: 2000,
    MAX_EVENT_NAME: 150,
    MAX_PAYLOAD_SIZE: 50000
};

const EVENT_STATUS = {
    PENDING: "pending",
    PROCESSING: "processing",
    COMPLETED: "completed",
    FAILED: "failed"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const events = new Map();
const listeners = new Map();
const logs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId(prefix = "event") {
    return `${prefix}_${crypto.randomUUID()}`;
}

function now() {
    return new Date().toISOString();
}

function clone(data) {
    return JSON.parse(JSON.stringify(data));
}

function addLog(action, details = {}) {
    logs.unshift({
        id: createId("log"),
        action,
        details,
        timestamp: now()
    });

    if (logs.length > CONFIG.MAX_LOGS) {
        logs.pop();
    }
}

function validateEventName(name) {
    if (typeof name !== "string" || !name.trim()) {
        throw new Error("Tên sự kiện không hợp lệ.");
    }

    if (name.length > CONFIG.MAX_EVENT_NAME) {
        throw new Error("Tên sự kiện quá dài.");
    }

    return name.trim();
}

function validatePayload(payload) {
    if (
        payload === null ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        throw new Error("Payload phải là một object.");
    }

    let serialized;

    try {
        serialized = JSON.stringify(payload);
    } catch {
        throw new Error("Payload không thể chuyển thành JSON.");
    }

    if (serialized.length > CONFIG.MAX_PAYLOAD_SIZE) {
        throw new Error("Payload vượt quá giới hạn.");
    }

    return JSON.parse(serialized);
}

/* =====================================================
   4. ĐĂNG KÝ NGƯỜI NGHE
===================================================== */

function subscribe(eventName, handler, options = {}) {
    eventName = validateEventName(eventName);

    if (typeof handler !== "function") {
        throw new Error("Handler phải là một function.");
    }

    const totalListeners = Array.from(listeners.values())
        .reduce((sum, list) => sum + list.length, 0);

    if (totalListeners >= CONFIG.MAX_LISTENERS) {
        throw new Error("Đã đạt giới hạn listener.");
    }

    const listener = {
        id: createId("listener"),
        eventName,
        handler,
        once: options.once === true,
        enabled: true,
        createdAt: now()
    };

    if (!listeners.has(eventName)) {
        listeners.set(eventName, []);
    }

    listeners.get(eventName).push(listener);

    addLog("LISTENER_REGISTERED", {
        listenerId: listener.id,
        eventName
    });

    return {
        id: listener.id,
        eventName,
        once: listener.once
    };
}

/* =====================================================
   5. HỦY ĐĂNG KÝ
===================================================== */

function unsubscribe(listenerId) {
    for (const [eventName, list] of listeners.entries()) {
        const index = list.findIndex(
            item => item.id === listenerId
        );

        if (index !== -1) {
            list.splice(index, 1);

            if (list.length === 0) {
                listeners.delete(eventName);
            }

            addLog("LISTENER_REMOVED", {
                listenerId,
                eventName
            });

            return true;
        }
    }

    return false;
}

/* =====================================================
   6. BẬT / TẮT LISTENER
===================================================== */

function setListenerEnabled(listenerId, enabled) {
    if (typeof enabled !== "boolean") {
        throw new Error("Enabled phải là boolean.");
    }

    for (const list of listeners.values()) {
        const listener = list.find(
            item => item.id === listenerId
        );

        if (listener) {
            listener.enabled = enabled;

            addLog("LISTENER_STATUS_CHANGED", {
                listenerId,
                enabled
            });

            return true;
        }
    }

    return false;
}

/* =====================================================
   7. TẠO SỰ KIỆN
===================================================== */

function createEvent({
    name,
    source = "system",
    payload = {},
    correlationId = null
} = {}) {
    name = validateEventName(name);

    source = validateEventName(source);

    const safePayload = validatePayload(payload);

    const event = {
        id: createId(),
        name,
        source,
        payload: safePayload,
        correlationId,
        status: EVENT_STATUS.PENDING,
        attempts: 0,
        errors: [],
        createdAt: now(),
        updatedAt: now()
    };

    events.set(event.id, event);

    if (events.size > CONFIG.MAX_EVENTS) {
        const oldest = events.keys().next().value;
        events.delete(oldest);
    }

    addLog("EVENT_CREATED", {
        id: event.id,
        name,
        source
    });

    return clone(event);
}

/* =====================================================
   8. PHÁT SỰ KIỆN
===================================================== */

async function emit(eventName, payload = {}, options = {}) {
    const event = createEvent({
        name: eventName,
        source: options.source || "system",
        payload,
        correlationId: options.correlationId || null
    });

    const registeredListeners = [
        ...(listeners.get(eventName) || [])
    ].filter(listener => listener.enabled);

    event.status = EVENT_STATUS.PROCESSING;
    event.updatedAt = now();

    const results = [];

    for (const listener of registeredListeners) {
        event.attempts++;

        try {
            await listener.handler(clone({
                id: event.id,
                name: event.name,
                source: event.source,
                payload: event.payload,
                correlationId: event.correlationId,
                createdAt: event.createdAt
            }));

            results.push({
                listenerId: listener.id,
                success: true
            });

            if (listener.once) {
                unsubscribe(listener.id);
            }

        } catch (error) {
            const errorMessage = String(
                error.message || error
            ).slice(0, 1000);

            event.errors.push({
                listenerId: listener.id,
                message: errorMessage,
                timestamp: now()
            });

            results.push({
                listenerId: listener.id,
                success: false,
                error: errorMessage
            });
        }
    }

    event.status = event.errors.length
        ? EVENT_STATUS.FAILED
        : EVENT_STATUS.COMPLETED;

    event.updatedAt = now();

    addLog("EVENT_EMITTED", {
        eventId: event.id,
        name: event.name,
        listenerCount: registeredListeners.length,
        errorCount: event.errors.length
    });

    return {
        event: clone(event),
        results,
        listenerCount: registeredListeners.length
    };
}

/* =====================================================
   9. LẤY SỰ KIỆN
===================================================== */

function getEvent(id) {
    const event = events.get(id);

    return event ? clone(event) : null;
}

function listEvents({
    name = null,
    status = null,
    limit = 100
} = {}) {
    return Array.from(events.values())
        .filter(event => !name || event.name === name)
        .filter(event => !status || event.status === status)
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        )
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_EVENTS)))
        .map(clone);
}

/* =====================================================
   10. DANH SÁCH LISTENER
===================================================== */

function listListeners(eventName = null) {
    const result = [];

    for (const [name, list] of listeners.entries()) {
        if (eventName && name !== eventName) {
            continue;
        }

        for (const listener of list) {
            result.push({
                id: listener.id,
                eventName: listener.eventName,
                once: listener.once,
                enabled: listener.enabled,
                createdAt: listener.createdAt
            });
        }
    }

    return result;
}

/* =====================================================
   11. XÓA SỰ KIỆN
===================================================== */

function deleteEvent(id) {
    const deleted = events.delete(id);

    if (deleted) {
        addLog("EVENT_DELETED", { id });
    }

    return deleted;
}

/* =====================================================
   12. THỐNG KÊ
===================================================== */

function getEventBusStats() {
    const allEvents = Array.from(events.values());

    const totalListeners = Array.from(listeners.values())
        .reduce((sum, list) => sum + list.length, 0);

    return {
        totalEvents: allEvents.length,
        totalListeners,

        pending: allEvents.filter(
            item => item.status === EVENT_STATUS.PENDING
        ).length,

        processing: allEvents.filter(
            item => item.status === EVENT_STATUS.PROCESSING
        ).length,

        completed: allEvents.filter(
            item => item.status === EVENT_STATUS.COMPLETED
        ).length,

        failed: allEvents.filter(
            item => item.status === EVENT_STATUS.FAILED
        ).length
    };
}

/* =====================================================
   13. NHẬT KÝ
===================================================== */

function getEventLogs(limit = 100) {
    return logs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(clone);
}

/* =====================================================
   14. XÓA DỮ LIỆU
===================================================== */

function clearEventData() {
    events.clear();
    listeners.clear();
    logs.length = 0;

    addLog("EVENT_DATA_CLEARED");

    return true;
}

/* =====================================================
   15. TRẠNG THÁI
===================================================== */

function getEventBusStatus() {
    return {
        name: "AI UNIVERSE Event Bus",
        version: "1.0.0",
        status: "ready",
        storage: "in-memory",
        asynchronousEvents: true,
        persistentQueue: false,
        stats: getEventBusStats()
    };
}

/* =====================================================
   16. EXPORT
===================================================== */

module.exports = {
    EVENT_STATUS,

    subscribe,
    unsubscribe,
    setListenerEnabled,
    listListeners,

    createEvent,
    emit,
    getEvent,
    listEvents,
    deleteEvent,

    getEventBusStats,
    getEventLogs,
    getEventBusStatus,
    clearEventData
};