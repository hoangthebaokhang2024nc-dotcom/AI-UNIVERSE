"use strict";

/* =====================================================
   AI UNIVERSE
   EXECUTION ENGINE
   Version 1.0.0
===================================================== */

const CONFIG = {
    maxTools: 200,
    maxExecutions: 5000,
    maxInputLength: 12000,
    maxOutputLength: 20000
};

/* =====================================================
   1. BỘ LƯU TRỮ
===================================================== */

const toolStore = new Map();
const executionStore = new Map();

/* =====================================================
   2. TRẠNG THÁI
===================================================== */

const EXECUTION_STATUS = {
    PENDING: "pending",
    RUNNING: "running",
    COMPLETED: "completed",
    FAILED: "failed",
    DENIED: "denied"
};

/* =====================================================
   3. TẠO ID
===================================================== */

function createId() {
    return (
        "execution_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 9)
    );
}

/* =====================================================
   4. KIỂM TRA ĐẦU VÀO
===================================================== */

function validateInput(input) {
    if (typeof input !== "string") {
        return {
            valid: false,
            error: "Đầu vào phải là văn bản."
        };
    }

    if (!input.trim()) {
        return {
            valid: false,
            error: "Đầu vào không được để trống."
        };
    }

    if (input.length > CONFIG.maxInputLength) {
        return {
            valid: false,
            error: "Đầu vào vượt quá giới hạn."
        };
    }

    return {
        valid: true
    };
}

/* =====================================================
   5. ĐĂNG KÝ CÔNG CỤ
===================================================== */

function registerTool({
    name,
    description = "",
    category = "general",
    handler,
    enabled = true
} = {}) {
    if (
        !name ||
        typeof name !== "string" ||
        typeof handler !== "function"
    ) {
        return {
            success: false,
            error: "Tên hoặc hàm xử lý công cụ không hợp lệ."
        };
    }

    if (toolStore.has(name)) {
        return {
            success: false,
            error: "Công cụ này đã tồn tại."
        };
    }

    if (toolStore.size >= CONFIG.maxTools) {
        return {
            success: false,
            error: "Đã đạt giới hạn số lượng công cụ."
        };
    }

    const tool = {
        name,
        description,
        category,
        handler,
        enabled: Boolean(enabled),
        createdAt: new Date().toISOString(),
        usageCount: 0,
        errorCount: 0
    };

    toolStore.set(name, tool);

    return {
        success: true,
        tool: {
            name: tool.name,
            description: tool.description,
            category: tool.category,
            enabled: tool.enabled
        }
    };
}

/* =====================================================
   6. DANH SÁCH CÔNG CỤ
===================================================== */

function listTools() {
    return [
        ...toolStore.values()
    ].map(tool => ({
        name: tool.name,
        description: tool.description,
        category: tool.category,
        enabled: tool.enabled,
        usageCount: tool.usageCount,
        errorCount: tool.errorCount
    }));
}

/* =====================================================
   7. LẤY CÔNG CỤ
===================================================== */

function getTool(name) {
    const tool = toolStore.get(name);

    if (!tool) {
        return null;
    }

    return {
        name: tool.name,
        description: tool.description,
        category: tool.category,
        enabled: tool.enabled
    };
}

/* =====================================================
   8. BẬT / TẮT CÔNG CỤ
===================================================== */

function setToolEnabled(name, enabled) {
    const tool = toolStore.get(name);

    if (!tool) {
        return {
            success: false,
            error: "Không tìm thấy công cụ."
        };
    }

    tool.enabled = Boolean(enabled);

    return {
        success: true,
        name,
        enabled: tool.enabled
    };
}

/* =====================================================
   9. XÓA CÔNG CỤ
===================================================== */

function deleteTool(name) {
    return toolStore.delete(name);
}

/* =====================================================
   10. LƯU KẾT QUẢ THỰC THI
===================================================== */

function saveExecution(execution) {
    if (executionStore.size >= CONFIG.maxExecutions) {
        const oldestId =
            executionStore.keys().next().value;

        executionStore.delete(oldestId);
    }

    executionStore.set(execution.id, execution);

    return execution;
}

/* =====================================================
   11. THỰC THI CÔNG CỤ
===================================================== */

async function executeTool(name, input, options = {}) {
    const validation = validateInput(input);

    if (!validation.valid) {
        return {
            success: false,
            error: validation.error
        };
    }

    const tool = toolStore.get(name);

    if (!tool) {
        return {
            success: false,
            error: "Công cụ chưa được đăng ký."
        };
    }

    if (!tool.enabled) {
        return {
            success: false,
            error: "Công cụ hiện đang bị vô hiệu hóa."
        };
    }

    if (options.authorized !== true) {
        return {
            success: false,
            status: EXECUTION_STATUS.DENIED,
            error: "Chưa có quyền thực thi công cụ."
        };
    }

    const execution = {
        id: createId(),
        toolName: name,
        status: EXECUTION_STATUS.RUNNING,
        input,
        output: null,
        error: null,
        startedAt: new Date().toISOString(),
        completedAt: null
    };

    saveExecution(execution);

    try {
        tool.usageCount++;

        const result = await tool.handler(input, {
            executionId: execution.id
        });

        let output = result;

        if (typeof output === "string") {
            output = output.slice(
                0,
                CONFIG.maxOutputLength
            );
        }

        execution.output = output;
        execution.status = EXECUTION_STATUS.COMPLETED;

        execution.completedAt = new Date().toISOString();

        return {
            success: true,
            execution
        };

    } catch (error) {
        tool.errorCount++;

        execution.status = EXECUTION_STATUS.FAILED;
        execution.error = error.message;
        execution.completedAt = new Date().toISOString();

        return {
            success: false,
            execution
        };
    }
}

/* =====================================================
   12. LẤY LỊCH SỬ THỰC THI
===================================================== */

function getExecution(id) {
    return executionStore.get(id) || null;
}

function listExecutions(limit = 50) {
    const safeLimit = Math.max(
        1,
        Math.min(Number(limit) || 50, 500)
    );

    return [
        ...executionStore.values()
    ]
        .sort((a, b) =>
            new Date(b.startedAt) -
            new Date(a.startedAt)
        )
        .slice(0, safeLimit);
}

/* =====================================================
   13. THỐNG KÊ
===================================================== */

function getExecutionStats() {
    const executions = [
        ...executionStore.values()
    ];

    return {
        total: executions.length,

        completed: executions.filter(
            item => item.status === EXECUTION_STATUS.COMPLETED
        ).length,

        failed: executions.filter(
            item => item.status === EXECUTION_STATUS.FAILED
        ).length,

        denied: executions.filter(
            item => item.status === EXECUTION_STATUS.DENIED
        ).length,

        running: executions.filter(
            item => item.status === EXECUTION_STATUS.RUNNING
        ).length,

        registeredTools: toolStore.size
    };
}

/* =====================================================
   14. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getExecutionStatus() {
    return {
        name: "AI UNIVERSE Execution Engine",
        version: "1.0.0",
        active: true,

        capabilities: {
            toolRegistration: true,
            toolExecution: true,
            permissionChecking: true,
            executionTracking: true,
            errorHandling: true
        },

        arbitraryCodeExecution: false,

        storage: "memory",

        note:
            "Chỉ thực thi các công cụ đã đăng ký. " +
            "Chưa tự động thực hiện nhiệm vụ ngoài hệ thống."
    };
}

/* =====================================================
   15. EXPORT
===================================================== */

module.exports = {
    EXECUTION_STATUS,

    registerTool,
    listTools,
    getTool,
    setToolEnabled,
    deleteTool,

    executeTool,

    getExecution,
    listExecutions,

    getExecutionStats,
    getExecutionStatus
};