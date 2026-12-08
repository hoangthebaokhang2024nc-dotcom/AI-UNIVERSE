"use strict";

/* =====================================================
   AI UNIVERSE
   CACHE MANAGER
   Version: 1.0.0
===================================================== */

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_ENTRIES: 5000,
    DEFAULT_TTL: 5 * 60 * 1000,
    CLEANUP_INTERVAL: 60 * 1000,
    MAX_KEY_LENGTH: 300,
    MAX_VALUE_SIZE: 1024 * 1024
};

/* =====================================================
   2. KHO CACHE
===================================================== */

const cacheStore = new Map();
const cacheLogs = [];

let statistics = {
    hits: 0,
    misses: 0,
    writes: 0,
    updates: 0,
    deletes: 0,
    expirations: 0,
    evictions: 0
};

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId() {
    return `cache_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function clone(value) {
    if (value === undefined) return undefined;

    return JSON.parse(JSON.stringify(value));
}

function validateKey(key) {
    if (typeof key !== "string" || !key.trim()) {
        throw new Error("Cache key không hợp lệ.");
    }

    key = key.trim();

    if (key.length > CONFIG.MAX_KEY_LENGTH) {
        throw new Error("Cache key quá dài.");
    }

    return key;
}

function addLog(action, details = {}) {
    cacheLogs.unshift({
        id: createId(),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    });

    if (cacheLogs.length > 2000) {
        cacheLogs.pop();
    }
}

function getValueSize(value) {
    try {
        return Buffer.byteLength(
            JSON.stringify(value),
            "utf8"
        );
    } catch {
        throw new Error("Dữ liệu không thể chuyển thành JSON.");
    }
}

/* =====================================================
   4. KIỂM TRA HẾT HẠN
===================================================== */

function isExpired(entry) {
    return Date.now() >= entry.expiresAt;
}

function removeExpiredEntry(key) {
    const entry = cacheStore.get(key);

    if (!entry) return false;

    if (!isExpired(entry)) return false;

    cacheStore.delete(key);
    statistics.expirations++;

    addLog("EXPIRE", { key });

    return true;
}

function cleanupExpired() {
    let removed = 0;

    for (const [key, entry] of cacheStore.entries()) {
        if (isExpired(entry)) {
            cacheStore.delete(key);
            statistics.expirations++;
            removed++;
        }
    }

    if (removed > 0) {
        addLog("CLEANUP_EXPIRED", { removed });
    }

    return removed;
}

/* =====================================================
   5. GIẢI PHÓNG DUNG LƯỢNG
===================================================== */

function evictOldest() {
    const oldest = cacheStore.keys().next().value;

    if (!oldest) return false;

    cacheStore.delete(oldest);
    statistics.evictions++;

    addLog("EVICT", { key: oldest });

    return true;
}

function ensureCapacity() {
    cleanupExpired();

    while (cacheStore.size >= CONFIG.MAX_ENTRIES) {
        if (!evictOldest()) break;
    }
}

/* =====================================================
   6. LƯU CACHE
===================================================== */

function set(key, value, options = {}) {
    key = validateKey(key);

    if (value === undefined) {
        throw new Error("Không thể lưu undefined.");
    }

    const size = getValueSize(value);

    if (size > CONFIG.MAX_VALUE_SIZE) {
        throw new Error("Dữ liệu vượt quá giới hạn 1 MB.");
    }

    const ttl = options.ttl === undefined
        ? CONFIG.DEFAULT_TTL
        : Number(options.ttl);

    if (!Number.isFinite(ttl) || ttl < 0) {
        throw new Error("TTL không hợp lệ.");
    }

    const existed = cacheStore.has(key);

    if (!existed) {
        ensureCapacity();
    }

    const now = Date.now();

    const entry = {
        id: createId(),
        key,
        value: clone(value),
        size,
        createdAt: existed
            ? cacheStore.get(key).createdAt
            : now,
        updatedAt: now,
        expiresAt: ttl === 0
            ? Infinity
            : now + ttl,
        accessCount: 0,
        lastAccessedAt: null
    };

    cacheStore.set(key, entry);

    if (existed) {
        statistics.updates++;
    } else {
        statistics.writes++;
    }

    addLog(existed ? "UPDATE" : "SET", {
        key,
        size,
        ttl
    });

    return {
        success: true,
        key,
        expiresAt: entry.expiresAt === Infinity
            ? null
            : new Date(entry.expiresAt).toISOString()
    };
}

/* =====================================================
   7. LẤY CACHE
===================================================== */

function get(key) {
    key = validateKey(key);

    const entry = cacheStore.get(key);

    if (!entry) {
        statistics.misses++;
        return null;
    }

    if (removeExpiredEntry(key)) {
        statistics.misses++;
        return null;
    }

    entry.accessCount++;
    entry.lastAccessedAt = Date.now();

    statistics.hits++;

    return clone(entry.value);
}

/* =====================================================
   8. KIỂM TRA CACHE
===================================================== */

function has(key) {
    key = validateKey(key);

    const entry = cacheStore.get(key);

    if (!entry) return false;

    if (removeExpiredEntry(key)) {
        return false;
    }

    return true;
}

/* =====================================================
   9. LẤY THÔNG TIN CACHE
===================================================== */

function getEntry(key) {
    key = validateKey(key);

    const entry = cacheStore.get(key);

    if (!entry) return null;

    if (removeExpiredEntry(key)) {
        return null;
    }

    return {
        id: entry.id,
        key: entry.key,
        size: entry.size,
        createdAt: new Date(entry.createdAt).toISOString(),
        updatedAt: new Date(entry.updatedAt).toISOString(),
        expiresAt: entry.expiresAt === Infinity
            ? null
            : new Date(entry.expiresAt).toISOString(),
        accessCount: entry.accessCount,
        lastAccessedAt: entry.lastAccessedAt
            ? new Date(entry.lastAccessedAt).toISOString()
            : null
    };
}

/* =====================================================
   10. XÓA CACHE
===================================================== */

function deleteCache(key) {
    key = validateKey(key);

    const deleted = cacheStore.delete(key);

    if (deleted) {
        statistics.deletes++;
        addLog("DELETE", { key });
    }

    return deleted;
}

function clear() {
    const count = cacheStore.size;

    cacheStore.clear();

    addLog("CLEAR", { count });

    return count;
}

/* =====================================================
   11. TÌM KIẾM CACHE
===================================================== */

function keys(prefix = "") {
    cleanupExpired();

    const normalizedPrefix = String(prefix);

    return Array.from(cacheStore.keys())
        .filter(key => key.startsWith(normalizedPrefix));
}

function search(query) {
    cleanupExpired();

    const keyword = String(query || "").toLowerCase();

    if (!keyword) return [];

    return Array.from(cacheStore.values())
        .filter(entry =>
            entry.key.toLowerCase().includes(keyword)
        )
        .map(entry => ({
            key: entry.key,
            size: entry.size,
            accessCount: entry.accessCount,
            updatedAt: new Date(entry.updatedAt).toISOString()
        }));
}

/* =====================================================
   12. CẬP NHẬT TTL
===================================================== */

function refresh(key, ttl = CONFIG.DEFAULT_TTL) {
    key = validateKey(key);

    const entry = cacheStore.get(key);

    if (!entry) return false;

    if (removeExpiredEntry(key)) {
        return false;
    }

    ttl = Number(ttl);

    if (!Number.isFinite(ttl) || ttl < 0) {
        throw new Error("TTL không hợp lệ.");
    }

    entry.expiresAt = ttl === 0
        ? Infinity
        : Date.now() + ttl;

    entry.updatedAt = Date.now();

    addLog("REFRESH", { key, ttl });

    return true;
}

/* =====================================================
   13. LẤY THỐNG KÊ
===================================================== */

function getStats() {
    cleanupExpired();

    let totalSize = 0;

    for (const entry of cacheStore.values()) {
        totalSize += entry.size;
    }

    const totalRequests = statistics.hits + statistics.misses;

    const hitRate = totalRequests === 0
        ? 0
        : Number(
            (statistics.hits / totalRequests * 100).toFixed(2)
        );

    return {
        ...statistics,
        entries: cacheStore.size,
        totalSize,
        totalSizeMB: Number(
            (totalSize / 1024 / 1024).toFixed(3)
        ),
        totalRequests,
        hitRate
    };
}

/* =====================================================
   14. NHẬT KÝ
===================================================== */

function getLogs(limit = 100) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 100, 2000)
    );

    return cacheLogs.slice(0, limit).map(clone);
}

function clearLogs() {
    cacheLogs.length = 0;

    addLog("CLEAR_LOGS");

    return true;
}

/* =====================================================
   15. TRẠNG THÁI MODULE
===================================================== */

function getStatus() {
    return {
        name: "Cache Manager",
        version: "1.0.0",
        status: "active",
        storage: "memory",
        persistent: false,
        automaticCleanup: true,
        stats: getStats()
    };
}

/* =====================================================
   16. TỰ ĐỘNG DỌN CACHE HẾT HẠN
===================================================== */

const cleanupTimer = setInterval(
    cleanupExpired,
    CONFIG.CLEANUP_INTERVAL
);

// Không giữ Node.js chạy chỉ vì timer này.
if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
}

/* =====================================================
   17. EXPORT
===================================================== */

module.exports = {
    set,
    get,
    has,
    getEntry,

    delete: deleteCache,
    clear,

    keys,
    search,
    refresh,

    cleanupExpired,

    getStats,
    getLogs,
    clearLogs,
    getStatus
};
