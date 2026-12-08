"use strict";

/* =====================================================
   AI UNIVERSE
   SECURITY ENGINE
   Version 1.0.0
===================================================== */

const CONFIG = {
    maxInputLength: 12000,
    maxRequestsPerMinute: 30,
    maxWarnings: 5000,
    maxBlockedItems: 2000
};

/* =====================================================
   1. BỘ LƯU TRỮ
===================================================== */

const requestHistory = new Map();
const securityLogs = [];
const blockedItems = [];

/* =====================================================
   2. TẠO ID
===================================================== */

function createId() {
    return (
        "security_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 8)
    );
}

/* =====================================================
   3. GHI NHẬT KÝ
===================================================== */

function addLog(type, message, details = {}) {
    const log = {
        id: createId(),
        type,
        message,
        details,
        createdAt: new Date().toISOString()
    };

    securityLogs.unshift(log);

    if (securityLogs.length > CONFIG.maxWarnings) {
        securityLogs.pop();
    }

    return log;
}

/* =====================================================
   4. KIỂM TRA ĐẦU VÀO
===================================================== */

function validateInput(input) {
    const issues = [];

    if (typeof input !== "string") {
        issues.push("Dữ liệu đầu vào phải là văn bản.");
    }

    if (
        typeof input === "string" &&
        !input.trim()
    ) {
        issues.push("Nội dung không được để trống.");
    }

    if (
        typeof input === "string" &&
        input.length > CONFIG.maxInputLength
    ) {
        issues.push("Nội dung vượt quá giới hạn cho phép.");
    }

    return {
        valid: issues.length === 0,
        issues
    };
}

/* =====================================================
   5. PHÁT HIỆN DẤU HIỆU TẤN CÔNG
===================================================== */

function inspectInput(input) {
    const text = String(input || "");

    const patterns = [
        {
            name: "script_injection",
            pattern: /<script[\s\S]*?>/i,
            message: "Phát hiện thẻ script đáng ngờ."
        },
        {
            name: "javascript_url",
            pattern: /javascript\s*:/i,
            message: "Phát hiện đường dẫn JavaScript đáng ngờ."
        },
        {
            name: "sql_injection",
            pattern: /\b(union\s+select|drop\s+table|delete\s+from)\b/i,
            message: "Phát hiện chuỗi có dấu hiệu SQL injection."
        },
        {
            name: "html_event",
            pattern: /\bon(error|load|click)\s*=/i,
            message: "Phát hiện thuộc tính sự kiện HTML đáng ngờ."
        }
    ];

    const detected = [];

    for (const item of patterns) {
        if (item.pattern.test(text)) {
            detected.push({
                type: item.name,
                message: item.message
            });
        }
    }

    return {
        suspicious: detected.length > 0,
        detected
    };
}

/* =====================================================
   6. GIỚI HẠN TẦN SUẤT
===================================================== */

function checkRateLimit(userId = "anonymous") {
    const now = Date.now();
    const windowMs = 60 * 1000;

    const history = requestHistory.get(userId) || [];

    const recentRequests = history.filter(
        timestamp => now - timestamp < windowMs
    );

    if (
        recentRequests.length >=
        CONFIG.maxRequestsPerMinute
    ) {
        addLog(
            "rate_limit",
            "Yêu cầu vượt giới hạn tần suất.",
            { userId }
        );

        requestHistory.set(userId, recentRequests);

        return {
            allowed: false,
            remaining: 0,
            message: "Bạn đang gửi yêu cầu quá nhanh."
        };
    }

    recentRequests.push(now);

    requestHistory.set(userId, recentRequests);

    return {
        allowed: true,
        remaining:
            CONFIG.maxRequestsPerMinute -
            recentRequests.length,
        message: "Yêu cầu được chấp nhận."
    };
}

/* =====================================================
   7. KIỂM TRA TOÀN DIỆN
===================================================== */

function inspectRequest(input, userId = "anonymous") {
    const validation = validateInput(input);

    if (!validation.valid) {
        addLog(
            "invalid_input",
            "Dữ liệu đầu vào không hợp lệ.",
            { issues: validation.issues }
        );

        return {
            allowed: false,
            reason: "invalid_input",
            validation
        };
    }

    const inspection = inspectInput(input);

    if (inspection.suspicious) {
        addLog(
            "suspicious_input",
            "Phát hiện dữ liệu có dấu hiệu bất thường.",
            { detected: inspection.detected }
        );

        return {
            allowed: false,
            reason: "suspicious_input",
            inspection
        };
    }

    const rateLimit = checkRateLimit(userId);

    if (!rateLimit.allowed) {
        return {
            allowed: false,
            reason: "rate_limit",
            rateLimit
        };
    }

    addLog(
        "request_accepted",
        "Yêu cầu vượt qua kiểm tra bảo mật."
    );

    return {
        allowed: true,
        reason: "approved",
        validation,
        inspection,
        rateLimit
    };
}

/* =====================================================
   8. QUẢN LÝ DANH SÁCH CHẶN
===================================================== */

function blockItem(value, reason = "Không xác định") {
    if (!value) {
        return {
            success: false,
            error: "Thiếu dữ liệu cần chặn."
        };
    }

    const item = {
        id: createId(),
        value: String(value),
        reason,
        createdAt: new Date().toISOString()
    };

    blockedItems.unshift(item);

    if (blockedItems.length > CONFIG.maxBlockedItems) {
        blockedItems.pop();
    }

    addLog(
        "item_blocked",
        "Một mục đã được thêm vào danh sách chặn.",
        { itemId: item.id }
    );

    return {
        success: true,
        item
    };
}

function isBlocked(value) {
    return blockedItems.some(
        item => item.value === String(value)
    );
}

function unblockItem(id) {
    const index = blockedItems.findIndex(
        item => item.id === id
    );

    if (index === -1) {
        return false;
    }

    blockedItems.splice(index, 1);

    return true;
}

function getBlockedItems() {
    return [...blockedItems];
}

/* =====================================================
   9. NHẬT KÝ BẢO MẬT
===================================================== */

function getSecurityLogs(limit = 50) {
    const safeLimit = Math.max(
        1,
        Math.min(Number(limit) || 50, 500)
    );

    return securityLogs.slice(0, safeLimit);
}

function clearSecurityLogs() {
    const deleted = securityLogs.length;

    securityLogs.length = 0;

    return {
        success: true,
        deleted
    };
}

/* =====================================================
   10. THỐNG KÊ
===================================================== */

function getSecurityStats() {
    const stats = {
        totalLogs: securityLogs.length,
        blockedItems: blockedItems.length,
        requestUsers: requestHistory.size,
        suspiciousInputs: 0,
        rateLimitWarnings: 0,
        invalidInputs: 0
    };

    for (const log of securityLogs) {
        if (log.type === "suspicious_input") {
            stats.suspiciousInputs++;
        }

        if (log.type === "rate_limit") {
            stats.rateLimitWarnings++;
        }

        if (log.type === "invalid_input") {
            stats.invalidInputs++;
        }
    }

    return stats;
}

/* =====================================================
   11. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getSecurityStatus() {
    return {
        name: "AI UNIVERSE Security Engine",
        version: "1.0.0",
        active: true,

        capabilities: {
            inputValidation: true,
            suspiciousInputDetection: true,
            rateLimiting: true,
            securityLogging: true,
            blockList: true
        },

        limitations: [
            "Chưa có xác thực tài khoản.",
            "Chưa có phân quyền người dùng.",
            "Dữ liệu bảo mật đang lưu trong RAM.",
            "Chưa thay thế được hệ thống bảo mật máy chủ."
        ]
    };
}

/* =====================================================
   12. EXPORT
===================================================== */

module.exports = {
    validateInput,
    inspectInput,
    checkRateLimit,
    inspectRequest,

    blockItem,
    isBlocked,
    unblockItem,
    getBlockedItems,

    getSecurityLogs,
    clearSecurityLogs,

    getSecurityStats,
    getSecurityStatus
};