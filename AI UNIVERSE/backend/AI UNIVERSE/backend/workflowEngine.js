"use strict";

/* =====================================================
   AI UNIVERSE - WORKFLOW ENGINE
   Bộ thực thi quy trình
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

const orchestrator = require("./orchestrator");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_HANDLERS: 100,
    MAX_EXECUTIONS: 500,
    DEFAULT_TIMEOUT: 30000,
    MAX_OUTPUT_SIZE: 50000
};

const EXECUTION_STATUS = {
    QUEUED: "queued",
    RUNNING: "running",
    COMPLETED: "completed",
    PARTIAL: "partial",
    FAILED: "failed",
    CANCELLED: "cancelled"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const handlers = new Map();
const executions = new Map();
const executionLogs = [];

const cancelledExecutions = new Set();

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function generateId() {
    return `execution_${crypto.randomUUID()}`;
}

function timestamp() {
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

function addLog(action, details = {}) {
    executionLogs.unshift({
        id: crypto.randomUUID(),
        action,
        details,
        timestamp: timestamp()
    });

    if (executionLogs.length > 2000) {
        executionLogs.pop();
    }
}

/* =====================================================
   4. ĐĂNG KÝ BỘ XỬ LÝ
===================================================== */

function registerHandler({
    name,
    description = "",
    handler,
    timeout = CONFIG.DEFAULT_TIMEOUT
} = {}) {
    if (!name || typeof name !== "string") {
        throw new Error("Tên bộ xử lý không hợp lệ.");
    }

    if (typeof handler !== "function") {
        throw new Error("Handler phải là một function.");
    }

    if (handlers.has(name)) {
        throw new Error(`Handler "${name}" đã tồn tại.`);
    }

    if (handlers.size >= CONFIG.MAX_HANDLERS) {
        throw new Error("Đã đạt giới hạn handler.");
    }

    if (!Number.isFinite(timeout) || timeout <= 0) {
        throw new Error("Thời gian chờ không hợp lệ.");
    }

    const record = {
        name,
        description,
        handler,
        timeout,
        enabled: true,
        registeredAt: timestamp(),
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0
    };

    handlers.set(name, record);

    addLog("HANDLER_REGISTERED", {
        name,
        description
    });

    return getHandler(name);
}

/* =====================================================
   5. THÔNG TIN HANDLER
===================================================== */

function getHandler(name) {
    const item = handlers.get(name);

    if (!item) return null;

    return {
        name: item.name,
        description: item.description,
        timeout: item.timeout,
        enabled: item.enabled,
        registeredAt: item.registeredAt,
        totalExecutions: item.totalExecutions,
        successfulExecutions: item.successfulExecutions,
        failedExecutions: item.failedExecutions
    };
}

function listHandlers() {
    return Array.from(handlers.keys()).map(getHandler);
}

/* =====================================================
   6. BẬT / TẮT HANDLER
===================================================== */

function setHandlerEnabled(name, enabled) {
    const item = handlers.get(name);

    if (!item) {
        throw new Error("Không tìm thấy handler.");
    }

    item.enabled = Boolean(enabled);

    addLog("HANDLER_STATUS_CHANGED", {
        name,
        enabled: item.enabled
    });

    return getHandler(name);
}

/* =====================================================
   7. XÓA HANDLER
===================================================== */

function deleteHandler(name) {
    if (!handlers.has(name)) {
        return false;
    }

    handlers.delete(name);

    addLog("HANDLER_DELETED", {
        name
    });

    return true;
}

/* =====================================================
   8. CHẠY MỘT HANDLER
===================================================== */

async function runHandler(name, input, context = {}) {
    const item = handlers.get(name);

    if (!item) {
        throw new Error(`Không tìm thấy handler "${name}".`);
    }

    if (!item.enabled) {
        throw new Error(`Handler "${name}" đang bị tắt.`);
    }

    if (getDataSize(input) > CONFIG.MAX_OUTPUT_SIZE) {
        throw new Error("Dữ liệu đầu vào quá lớn.");
    }

    item.totalExecutions++;

    let timeoutId;

    try {
        const handlerPromise = Promise.resolve().then(() => {
            return item.handler(
                cloneData(input),
                cloneData(context)
            );
        });

        const timeoutPromise = new Promise((resolve, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error("Handler vượt quá thời gian cho phép."));
            }, item.timeout);
        });

        const result = await Promise.race([
            handlerPromise,
            timeoutPromise
        ]);

        if (getDataSize(result) > CONFIG.MAX_OUTPUT_SIZE) {
            throw new Error("Kết quả handler quá lớn.");
        }

        item.successfulExecutions++;

        return {
            success: true,
            handler: name,
            result: cloneData(result)
        };

    } catch (error) {
        item.failedExecutions++;

        addLog("HANDLER_EXECUTION_FAILED", {
            name,
            error: error.message
        });

        throw error;

    } finally {
        clearTimeout(timeoutId);
    }
}

/* =====================================================
   9. TẠO PHIÊN THỰC THI
===================================================== */

function createExecution({
    workflowId
} = {}) {
    if (!workflowId) {
        throw new Error("Thiếu workflowId.");
    }

    const workflow = orchestrator.getWorkflow(workflowId);

    if (!workflow) {
        throw new Error("Không tìm thấy workflow.");
    }

    if (workflow.status !== "planned") {
        throw new Error("Workflow chưa sẵn sàng để thực thi.");
    }

    if (executions.size >= CONFIG.MAX_EXECUTIONS) {
        const completed = Array.from(executions.values())
            .filter(item =>
                [
                    EXECUTION_STATUS.COMPLETED,
                    EXECUTION_STATUS.PARTIAL,
                    EXECUTION_STATUS.FAILED,
                    EXECUTION_STATUS.CANCELLED
                ].includes(item.status)
            );

        for (const item of completed) {
            executions.delete(item.id);
        }
    }

    if (executions.size >= CONFIG.MAX_EXECUTIONS) {
        throw new Error("Đã đạt giới hạn phiên thực thi.");
    }

    const execution = {
        id: generateId(),
        workflowId,
        status: EXECUTION_STATUS.QUEUED,
        currentStep: null,
        results: [],
        errors: [],
        createdAt: timestamp(),
        startedAt: null,
        completedAt: null
    };

    executions.set(execution.id, execution);

    addLog("EXECUTION_CREATED", {
        executionId: execution.id,
        workflowId
    });

    return cloneData(execution);
}

/* =====================================================
   10. THỰC THI WORKFLOW
===================================================== */

async function executeWorkflow(executionId) {
    const execution = executions.get(executionId);

    if (!execution) {
        throw new Error("Không tìm thấy phiên thực thi.");
    }

    if (execution.status !== EXECUTION_STATUS.QUEUED) {
        throw new Error("Phiên thực thi không ở trạng thái chờ.");
    }

    const workflow = orchestrator.getWorkflow(
        execution.workflowId
    );

    if (!workflow) {
        throw new Error("Workflow không còn tồn tại.");
    }

    execution.status = EXECUTION_STATUS.RUNNING;
    execution.startedAt = timestamp();

    orchestrator.startWorkflow(workflow.id);

    addLog("EXECUTION_STARTED", {
        executionId,
        workflowId: workflow.id
    });

    let completedCount = 0;
    let failedCount = 0;

    const pendingSteps = workflow.steps.filter(
        step => step.status === "pending"
    );

    try {
        for (const step of pendingSteps) {
            if (cancelledExecutions.has(executionId)) {
                execution.status = EXECUTION_STATUS.CANCELLED;

                orchestrator.cancelWorkflow(workflow.id);

                break;
            }

            execution.currentStep = step.id;

            const handler = handlers.get(step.module);

            if (!handler || !handler.enabled) {
                failedCount++;

                const errorMessage = `Chưa có handler hoạt động cho module "${step.module}".`;

                execution.errors.push({
                    stepId: step.id,
                    module: step.module,
                    error: errorMessage
                });

                orchestrator.updateWorkflowStep(
                    workflow.id,
                    step.id,
                    "failed",
                    {
                        error: errorMessage
                    }
                );

                continue;
            }

            orchestrator.updateWorkflowStep(
                workflow.id,
                step.id,
                "running"
            );

            try {
                const result = await runHandler(
                    step.module,
                    {
                        message: workflow.input,
                        analysis: workflow.analysis,
                        reasoningPlan: workflow.reasoningPlan,
                        previousResults: execution.results
                    },
                    {
                        workflowId: workflow.id,
                        executionId,
                        stepId: step.id
                    }
                );

                execution.results.push({
                    stepId: step.id,
                    module: step.module,
                    success: true,
                    result: result.result,
                    completedAt: timestamp()
                });

                orchestrator.updateWorkflowStep(
                    workflow.id,
                    step.id,
                    "completed",
                    result.result
                );

                completedCount++;

            } catch (error) {
                failedCount++;

                execution.errors.push({
                    stepId: step.id,
                    module: step.module,
                    error: error.message
                });

                orchestrator.updateWorkflowStep(
                    workflow.id,
                    step.id,
                    "failed",
                    {
                        error: error.message
                    }
                );
            }
        }

        if (execution.status !== EXECUTION_STATUS.CANCELLED) {
            if (failedCount === 0) {
                execution.status = EXECUTION_STATUS.COMPLETED;
            } else if (completedCount > 0) {
                execution.status = EXECUTION_STATUS.PARTIAL;
            } else {
                execution.status = EXECUTION_STATUS.FAILED;
            }

            if (execution.status === EXECUTION_STATUS.FAILED) {
                orchestrator.updateWorkflowStatus(
                    workflow.id,
                    "failed",
                    "Không có bước xử lý nào hoàn thành."
                );
            } else {
                orchestrator.completeWorkflow(workflow.id, {
                    executionId,
                    results: execution.results,
                    errors: execution.errors,
                    partial: failedCount > 0
                });
            }
        }

    } catch (error) {
        execution.status = EXECUTION_STATUS.FAILED;

        execution.errors.push({
            error: error.message
        });

        const currentWorkflow = orchestrator.getWorkflow(
            workflow.id
        );

        if (
            currentWorkflow &&
            currentWorkflow.status === "running"
        ) {
            orchestrator.updateWorkflowStatus(
                workflow.id,
                "failed",
                error.message
            );
        }

        addLog("EXECUTION_FAILED", {
            executionId,
            error: error.message
        });

    } finally {
        execution.currentStep = null;
        execution.completedAt = timestamp();

        cancelledExecutions.delete(executionId);

        addLog("EXECUTION_FINISHED", {
            executionId,
            status: execution.status
        });
    }

    return getExecution(executionId);
}

/* =====================================================
   11. HỦY THỰC THI
===================================================== */

function cancelExecution(executionId) {
    const execution = executions.get(executionId);

    if (!execution) {
        throw new Error("Không tìm thấy phiên thực thi.");
    }

    if (
        execution.status === EXECUTION_STATUS.COMPLETED ||
        execution.status === EXECUTION_STATUS.PARTIAL ||
        execution.status === EXECUTION_STATUS.FAILED ||
        execution.status === EXECUTION_STATUS.CANCELLED
    ) {
        throw new Error("Phiên thực thi đã kết thúc.");
    }

    cancelledExecutions.add(executionId);

    if (execution.status === EXECUTION_STATUS.QUEUED) {
        execution.status = EXECUTION_STATUS.CANCELLED;
        execution.completedAt = timestamp();
        cancelledExecutions.delete(executionId);

        orchestrator.cancelWorkflow(execution.workflowId);
    }

    addLog("EXECUTION_CANCEL_REQUESTED", {
        executionId
    });

    return getExecution(executionId);
}

/* =====================================================
   12. LẤY PHIÊN THỰC THI
===================================================== */

function getExecution(executionId) {
    const execution = executions.get(executionId);

    if (!execution) return null;

    return cloneData(execution);
}

/* =====================================================
   13. DANH SÁCH PHIÊN THỰC THI
===================================================== */

function listExecutions({
    limit = 50,
    status = null
} = {}) {
    return Array.from(executions.values())
        .filter(item => !status || item.status === status)
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        )
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_EXECUTIONS)))
        .map(cloneData);
}

/* =====================================================
   14. NHẬT KÝ
===================================================== */

function getExecutionLogs(limit = 100) {
    return executionLogs
        .slice(0, Math.max(1, Math.min(limit, 2000)))
        .map(cloneData);
}

/* =====================================================
   15. THỐNG KÊ
===================================================== */

function getExecutionStats() {
    const all = Array.from(executions.values());

    return {
        totalExecutions: all.length,
        queued: all.filter(
            item => item.status === EXECUTION_STATUS.QUEUED
        ).length,
        running: all.filter(
            item => item.status === EXECUTION_STATUS.RUNNING
        ).length,
        completed: all.filter(
            item => item.status === EXECUTION_STATUS.COMPLETED
        ).length,
        partial: all.filter(
            item => item.status === EXECUTION_STATUS.PARTIAL
        ).length,
        failed: all.filter(
            item => item.status === EXECUTION_STATUS.FAILED
        ).length,
        cancelled: all.filter(
            item => item.status === EXECUTION_STATUS.CANCELLED
        ).length,
        registeredHandlers: handlers.size
    };
}

/* =====================================================
   16. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getWorkflowEngineStatus() {
    return {
        name: "AI UNIVERSE Workflow Engine",
        version: "1.0.0",
        status: "ready",
        automaticExecution: true,
        arbitraryCodeExecution: false,
        storage: "in-memory",
        stats: getExecutionStats()
    };
}

/* =====================================================
   17. EXPORT
===================================================== */

module.exports = {
    EXECUTION_STATUS,

    registerHandler,
    getHandler,
    listHandlers,
    setHandlerEnabled,
    deleteHandler,

    runHandler,

    createExecution,
    executeWorkflow,
    cancelExecution,

    getExecution,
    listExecutions,
    getExecutionLogs,

    getExecutionStats,
    getWorkflowEngineStatus
};