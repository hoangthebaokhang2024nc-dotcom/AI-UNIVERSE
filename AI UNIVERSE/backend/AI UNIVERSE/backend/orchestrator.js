"use strict";

/* =====================================================
   AI UNIVERSE - ORCHESTRATOR
   Bộ điều phối trung tâm
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

const router = require("./router");
const reasoning = require("./reasoning");
const taskManager = require("./taskManager");
const communication = require("./communication");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_WORKFLOWS: 500,
    MAX_STEPS: 30,
    MAX_INPUT_LENGTH: 12000,
    DEFAULT_PRIORITY: "normal"
};

const WORKFLOW_STATUS = {
    PLANNED: "planned",
    RUNNING: "running",
    COMPLETED: "completed",
    FAILED: "failed",
    CANCELLED: "cancelled"
};

const STEP_STATUS = {
    PENDING: "pending",
    RUNNING: "running",
    COMPLETED: "completed",
    FAILED: "failed",
    SKIPPED: "skipped"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const workflows = new Map();
const workflowLogs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function generateId() {
    return `workflow_${crypto.randomUUID()}`;
}

function timestamp() {
    return new Date().toISOString();
}

function cloneData(data) {
    if (data === undefined) return null;
    return JSON.parse(JSON.stringify(data));
}

function addLog(action, details = {}) {
    workflowLogs.unshift({
        id: crypto.randomUUID(),
        action,
        details,
        timestamp: timestamp()
    });

    if (workflowLogs.length > 2000) {
        workflowLogs.pop();
    }
}

/* =====================================================
   4. KIỂM TRA ĐẦU VÀO
===================================================== */

function validateInput(message) {
    if (typeof message !== "string") {
        return {
            valid: false,
            error: "Nội dung phải là văn bản."
        };
    }

    const normalized = message.trim();

    if (!normalized) {
        return {
            valid: false,
            error: "Nội dung không được để trống."
        };
    }

    if (normalized.length > CONFIG.MAX_INPUT_LENGTH) {
        return {
            valid: false,
            error: "Nội dung vượt quá giới hạn."
        };
    }

    return {
        valid: true,
        message: normalized
    };
}

/* =====================================================
   5. XÁC ĐỊNH MODULE PHÙ HỢP
===================================================== */

function identifyModules(analysis) {
    const moduleMap = {
        reasoning: "reasoning",
        writing: "writing",
        coding: "coding",
        research: "research",
        document: "document",
        media: "media",
        general: "general"
    };

    const selected = [];

    if (analysis && Array.isArray(analysis.tasks)) {
        for (const task of analysis.tasks) {
            const moduleName = moduleMap[task.type];

            if (moduleName && !selected.includes(moduleName)) {
                selected.push(moduleName);
            }
        }
    }

    if (
        analysis &&
        analysis.primaryTask &&
        moduleMap[analysis.primaryTask] &&
        !selected.includes(moduleMap[analysis.primaryTask])
    ) {
        selected.unshift(moduleMap[analysis.primaryTask]);
    }

    if (selected.length === 0) {
        selected.push("general");
    }

    return selected;
}

/* =====================================================
   6. TẠO CÁC BƯỚC XỬ LÝ
===================================================== */

function createWorkflowSteps({
    analysis,
    reasoningPlan,
    selectedModules
}) {
    const steps = [];

    steps.push({
        id: "step_analysis",
        name: "Phân tích yêu cầu",
        module: "router",
        description: "Xác định lĩnh vực và loại yêu cầu.",
        status: STEP_STATUS.COMPLETED,
        order: 1
    });

    steps.push({
        id: "step_reasoning",
        name: "Lập kế hoạch suy luận",
        module: "reasoning",
        description: "Chia yêu cầu thành các nhiệm vụ nhỏ.",
        status: STEP_STATUS.COMPLETED,
        order: 2
    });

    let order = 3;

    for (const moduleName of selectedModules) {
        steps.push({
            id: `step_${moduleName}`,
            name: `Điều phối ${moduleName}`,
            module: moduleName,
            description: `Chuẩn bị chuyển yêu cầu đến module ${moduleName}.`,
            status: STEP_STATUS.PENDING,
            order: order++
        });
    }

    steps.push({
        id: "step_review",
        name: "Kiểm tra kết quả",
        module: "verification",
        description: "Chuẩn bị kiểm tra kết quả sau xử lý.",
        status: STEP_STATUS.PENDING,
        order: order++
    });

    return steps.slice(0, CONFIG.MAX_STEPS);
}

/* =====================================================
   7. LẬP WORKFLOW
===================================================== */

function planWorkflow({
    message,
    mode = "auto",
    conversationId = null
} = {}) {
    const validation = validateInput(message);

    if (!validation.valid) {
        throw new Error(validation.error);
    }

    const normalizedMessage = validation.message;

    const analysis = router.analyzeTasks(
        normalizedMessage,
        mode
    );

    const reasoningPlan = reasoning.buildReasoningPlan({
        message: normalizedMessage,
        primaryTask: analysis.primaryTask
    });

    const selectedModules = identifyModules(analysis);

    const steps = createWorkflowSteps({
        analysis,
        reasoningPlan,
        selectedModules
    });

    const workflow = {
        id: generateId(),
        conversationId,
        input: normalizedMessage,
        mode,
        status: WORKFLOW_STATUS.PLANNED,
        priority: CONFIG.DEFAULT_PRIORITY,

        analysis: cloneData(analysis),
        reasoningPlan: cloneData(reasoningPlan),

        selectedModules,
        steps,

        result: null,
        error: null,

        createdAt: timestamp(),
        updatedAt: timestamp()
    };

    workflows.set(workflow.id, workflow);

    addLog("WORKFLOW_PLANNED", {
        workflowId: workflow.id,
        selectedModules
    });

    return cloneData(workflow);
}

/* =====================================================
   8. LẤY WORKFLOW
===================================================== */

function getWorkflow(workflowId) {
    const workflow = workflows.get(workflowId);

    if (!workflow) return null;

    return cloneData(workflow);
}

/* =====================================================
   9. CẬP NHẬT TRẠNG THÁI
===================================================== */

function updateWorkflowStatus(workflowId, status, error = null) {
    const workflow = workflows.get(workflowId);

    if (!workflow) {
        throw new Error("Không tìm thấy workflow.");
    }

    if (!Object.values(WORKFLOW_STATUS).includes(status)) {
        throw new Error("Trạng thái workflow không hợp lệ.");
    }

    workflow.status = status;
    workflow.error = error;
    workflow.updatedAt = timestamp();

    addLog("WORKFLOW_STATUS_CHANGED", {
        workflowId,
        status,
        error
    });

    return cloneData(workflow);
}

/* =====================================================
   10. CẬP NHẬT BƯỚC
===================================================== */

function updateWorkflowStep(workflowId, stepId, status, output = null) {
    const workflow = workflows.get(workflowId);

    if (!workflow) {
        throw new Error("Không tìm thấy workflow.");
    }

    if (!Object.values(STEP_STATUS).includes(status)) {
        throw new Error("Trạng thái bước không hợp lệ.");
    }

    const step = workflow.steps.find(item => item.id === stepId);

    if (!step) {
        throw new Error("Không tìm thấy bước xử lý.");
    }

    step.status = status;
    step.output = cloneData(output);
    step.updatedAt = timestamp();

    workflow.updatedAt = timestamp();

    addLog("WORKFLOW_STEP_UPDATED", {
        workflowId,
        stepId,
        status
    });

    return cloneData(step);
}

/* =====================================================
   11. BẮT ĐẦU WORKFLOW
===================================================== */

function startWorkflow(workflowId) {
    const workflow = workflows.get(workflowId);

    if (!workflow) {
        throw new Error("Không tìm thấy workflow.");
    }

    if (workflow.status !== WORKFLOW_STATUS.PLANNED) {
        throw new Error("Workflow không ở trạng thái có thể bắt đầu.");
    }

    workflow.status = WORKFLOW_STATUS.RUNNING;
    workflow.startedAt = timestamp();
    workflow.updatedAt = timestamp();

    addLog("WORKFLOW_STARTED", {
        workflowId
    });

    return cloneData(workflow);
}

/* =====================================================
   12. HOÀN TẤT WORKFLOW
===================================================== */

function completeWorkflow(workflowId, result = {}) {
    const workflow = workflows.get(workflowId);

    if (!workflow) {
        throw new Error("Không tìm thấy workflow.");
    }

    if (workflow.status !== WORKFLOW_STATUS.RUNNING) {
        throw new Error("Workflow chưa được bắt đầu.");
    }

    workflow.status = WORKFLOW_STATUS.COMPLETED;
    workflow.result = cloneData(result);
    workflow.completedAt = timestamp();
    workflow.updatedAt = timestamp();

    addLog("WORKFLOW_COMPLETED", {
        workflowId
    });

    return cloneData(workflow);
}

/* =====================================================
   13. HỦY WORKFLOW
===================================================== */

function cancelWorkflow(workflowId) {
    const workflow = workflows.get(workflowId);

    if (!workflow) {
        throw new Error("Không tìm thấy workflow.");
    }

    if (
        workflow.status === WORKFLOW_STATUS.COMPLETED ||
        workflow.status === WORKFLOW_STATUS.FAILED
    ) {
        throw new Error("Workflow đã kết thúc.");
    }

    workflow.status = WORKFLOW_STATUS.CANCELLED;
    workflow.updatedAt = timestamp();

    for (const step of workflow.steps) {
        if (step.status === STEP_STATUS.PENDING) {
            step.status = STEP_STATUS.SKIPPED;
        }
    }

    addLog("WORKFLOW_CANCELLED", {
        workflowId
    });

    return cloneData(workflow);
}

/* =====================================================
   14. DANH SÁCH WORKFLOW
===================================================== */

function listWorkflows({
    limit = 50,
    status = null
} = {}) {
    return Array.from(workflows.values())
        .filter(workflow => {
            return !status || workflow.status === status;
        })
        .sort((a, b) => {
            return new Date(b.createdAt) - new Date(a.createdAt);
        })
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_WORKFLOWS)))
        .map(cloneData);
}

/* =====================================================
   15. THỐNG KÊ
===================================================== */

function getOrchestratorStats() {
    const all = Array.from(workflows.values());

    return {
        totalWorkflows: all.length,

        planned: all.filter(
            item => item.status === WORKFLOW_STATUS.PLANNED
        ).length,

        running: all.filter(
            item => item.status === WORKFLOW_STATUS.RUNNING
        ).length,

        completed: all.filter(
            item => item.status === WORKFLOW_STATUS.COMPLETED
        ).length,

        failed: all.filter(
            item => item.status === WORKFLOW_STATUS.FAILED
        ).length,

        cancelled: all.filter(
            item => item.status === WORKFLOW_STATUS.CANCELLED
        ).length,

        totalLogs: workflowLogs.length
    };
}

/* =====================================================
   16. NHẬT KÝ
===================================================== */

function getWorkflowLogs(limit = 100) {
    return workflowLogs
        .slice(0, Math.max(1, Math.min(limit, 2000)))
        .map(cloneData);
}

/* =====================================================
   17. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getOrchestratorStatus() {
    return {
        name: "AI UNIVERSE Orchestrator",
        version: "1.0.0",
        status: "ready",

        components: {
            router: true,
            reasoning: true,
            taskManager: Boolean(taskManager),
            communication: Boolean(communication)
        },

        automaticExecution: false,
        stats: getOrchestratorStats()
    };
}

/* =====================================================
   18. XUẤT MODULE
===================================================== */

module.exports = {
    WORKFLOW_STATUS,
    STEP_STATUS,

    validateInput,
    identifyModules,

    planWorkflow,
    getWorkflow,
    updateWorkflowStatus,
    updateWorkflowStep,

    startWorkflow,
    completeWorkflow,
    cancelWorkflow,

    listWorkflows,
    getWorkflowLogs,

    getOrchestratorStats,
    getOrchestratorStatus
};