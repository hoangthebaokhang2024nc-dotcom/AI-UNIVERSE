"use strict";

/* =====================================================
   AI UNIVERSE
   TASK MANAGER
   Version 1.0.0

   Bộ quản lý và điều phối nhiệm vụ.
===================================================== */

const router = require("./router");
const reasoning = require("./reasoning");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    maxTasks: 5000,
    maxSubtasks: 20,
    maxInputLength: 12000
};

/* =====================================================
   2. BỘ LƯU NHIỆM VỤ
===================================================== */

const taskStore = new Map();

/* =====================================================
   3. CÁC TRẠNG THÁI
===================================================== */

const TASK_STATUS = {
    PENDING: "pending",
    RUNNING: "running",
    COMPLETED: "completed",
    FAILED: "failed",
    CANCELLED: "cancelled"
};

/* =====================================================
   4. TẠO ID
===================================================== */

function createId() {
    return (
        "task_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 9)
    );
}

/* =====================================================
   5. CHUẨN HÓA ĐẦU VÀO
===================================================== */

function normalizeInput(message) {
    if (typeof message !== "string") {
        throw new Error("Nội dung nhiệm vụ phải là văn bản.");
    }

    const normalized = message.trim();

    if (!normalized) {
        throw new Error("Nội dung nhiệm vụ không được để trống.");
    }

    if (normalized.length > CONFIG.maxInputLength) {
        throw new Error("Nội dung nhiệm vụ vượt quá giới hạn.");
    }

    return normalized;
}

/* =====================================================
   6. XÁC ĐỊNH ĐỘ ƯU TIÊN
===================================================== */

function detectPriority(message) {
    const text = message.toLowerCase();

    if (
        text.includes("khẩn cấp") ||
        text.includes("ngay lập tức") ||
        text.includes("cấp bách")
    ) {
        return "high";
    }

    if (
        text.includes("quan trọng") ||
        text.includes("ưu tiên")
    ) {
        return "medium";
    }

    return "normal";
}

/* =====================================================
   7. TẠO NHIỆM VỤ CON
===================================================== */

function createSubtasks(message, analysis) {
    const tasks = Array.isArray(analysis.tasks)
        ? analysis.tasks
        : [];

    const uniqueTasks = [
        ...new Set(tasks)
    ].slice(0, CONFIG.maxSubtasks);

    if (uniqueTasks.length === 0) {
        return [{
            id: createId(),
            name: "general",
            description: message,
            status: TASK_STATUS.PENDING,
            order: 1
        }];
    }

    return uniqueTasks.map((task, index) => ({
        id: createId(),

        name: task,

        description:
            "Xử lý phần yêu cầu thuộc lĩnh vực: " +
            task,

        status: TASK_STATUS.PENDING,

        order: index + 1,

        result: null
    }));
}

/* =====================================================
   8. TẠO KẾ HOẠCH NHIỆM VỤ
===================================================== */

function createTaskPlan(message, mode = "auto") {
    const input = normalizeInput(message);

    const analysis = router.analyzeTasks(
        input,
        mode
    );

    const reasoningPlan = reasoning.buildReasoningPlan({
        message: input,
        primaryTask: analysis.primaryTask
    });

    return {
        analysis,
        reasoningPlan,

        subtasks: createSubtasks(
            input,
            analysis
        ),

        priority: detectPriority(input)
    };
}

/* =====================================================
   9. TẠO NHIỆM VỤ MỚI
===================================================== */

function createTask({
    message,
    mode = "auto",
    conversationId = null
} = {}) {
    let plan;

    try {
        plan = createTaskPlan(message, mode);
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }

    if (taskStore.size >= CONFIG.maxTasks) {
        return {
            success: false,
            error: "Bộ nhớ nhiệm vụ đã đạt giới hạn."
        };
    }

    const id = createId();

    const task = {
        id,

        conversationId,

        message: String(message).trim(),

        mode,

        status: TASK_STATUS.PENDING,

        priority: plan.priority,

        analysis: plan.analysis,

        reasoningPlan: plan.reasoningPlan,

        subtasks: plan.subtasks,

        totalSubtasks: plan.subtasks.length,

        completedSubtasks: 0,

        failedSubtasks: 0,

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString(),

        completedAt: null
    };

    taskStore.set(id, task);

    return {
        success: true,
        task
    };
}

/* =====================================================
   10. LẤY NHIỆM VỤ
===================================================== */

function getTask(id) {
    return taskStore.get(id) || null;
}

/* =====================================================
   11. DANH SÁCH NHIỆM VỤ
===================================================== */

function listTasks(options = {}) {
    const limit = Math.max(
        1,
        Math.min(Number(options.limit) || 50, 500)
    );

    let tasks = [
        ...taskStore.values()
    ];

    if (options.status) {
        tasks = tasks.filter(
            task => task.status === options.status
        );
    }

    if (options.priority) {
        tasks = tasks.filter(
            task => task.priority === options.priority
        );
    }

    if (options.conversationId) {
        tasks = tasks.filter(
            task =>
                task.conversationId ===
                options.conversationId
        );
    }

    return tasks
        .sort((a, b) =>
            new Date(b.createdAt) -
            new Date(a.createdAt)
        )
        .slice(0, limit);
}

/* =====================================================
   12. CẬP NHẬT TRẠNG THÁI
===================================================== */

function updateTaskStatus(id, status) {
    const task = taskStore.get(id);

    if (!task) {
        return {
            success: false,
            error: "Không tìm thấy nhiệm vụ."
        };
    }

    const allowedStatuses = Object.values(TASK_STATUS);

    if (!allowedStatuses.includes(status)) {
        return {
            success: false,
            error: "Trạng thái nhiệm vụ không hợp lệ."
        };
    }

    task.status = status;

    task.updatedAt = new Date().toISOString();

    if (
        status === TASK_STATUS.COMPLETED ||
        status === TASK_STATUS.FAILED ||
        status === TASK_STATUS.CANCELLED
    ) {
        task.completedAt = new Date().toISOString();
    }

    return {
        success: true,
        task
    };
}

/* =====================================================
   13. CẬP NHẬT NHIỆM VỤ CON
===================================================== */

function updateSubtask(id, subtaskId, status, result = null) {
    const task = taskStore.get(id);

    if (!task) {
        return {
            success: false,
            error: "Không tìm thấy nhiệm vụ chính."
        };
    }

    const subtask = task.subtasks.find(
        item => item.id === subtaskId
    );

    if (!subtask) {
        return {
            success: false,
            error: "Không tìm thấy nhiệm vụ con."
        };
    }

    if (!Object.values(TASK_STATUS).includes(status)) {
        return {
            success: false,
            error: "Trạng thái không hợp lệ."
        };
    }

    subtask.status = status;
    subtask.result = result;

    task.completedSubtasks = task.subtasks.filter(
        item => item.status === TASK_STATUS.COMPLETED
    ).length;

    task.failedSubtasks = task.subtasks.filter(
        item => item.status === TASK_STATUS.FAILED
    ).length;

    task.updatedAt = new Date().toISOString();

    if (
        task.completedSubtasks === task.totalSubtasks
    ) {
        task.status = TASK_STATUS.COMPLETED;
        task.completedAt = new Date().toISOString();
    }

    return {
        success: true,
        task,
        subtask
    };
}

/* =====================================================
   14. XÓA NHIỆM VỤ
===================================================== */

function deleteTask(id) {
    return taskStore.delete(id);
}

/* =====================================================
   15. HỦY NHIỆM VỤ
===================================================== */

function cancelTask(id) {
    const task = taskStore.get(id);

    if (!task) {
        return {
            success: false,
            error: "Không tìm thấy nhiệm vụ."
        };
    }

    if (
        task.status === TASK_STATUS.COMPLETED ||
        task.status === TASK_STATUS.FAILED
    ) {
        return {
            success: false,
            error: "Nhiệm vụ đã kết thúc."
        };
    }

    return updateTaskStatus(
        id,
        TASK_STATUS.CANCELLED
    );
}

/* =====================================================
   16. THỐNG KÊ
===================================================== */

function getTaskStats() {
    const tasks = [
        ...taskStore.values()
    ];

    return {
        total: tasks.length,

        pending: tasks.filter(
            task => task.status === TASK_STATUS.PENDING
        ).length,

        running: tasks.filter(
            task => task.status === TASK_STATUS.RUNNING
        ).length,

        completed: tasks.filter(
            task => task.status === TASK_STATUS.COMPLETED
        ).length,

        failed: tasks.filter(
            task => task.status === TASK_STATUS.FAILED
        ).length,

        cancelled: tasks.filter(
            task => task.status === TASK_STATUS.CANCELLED
        ).length
    };
}

/* =====================================================
   17. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getTaskManagerStatus() {
    return {
        name: "AI UNIVERSE Task Manager",

        version: "1.0.0",

        active: true,

        capabilities: {
            taskCreation: true,
            taskClassification: true,
            taskDecomposition: true,
            priorityDetection: true,
            taskTracking: true,
            subtaskManagement: true
        },

        executionEngine: false,

        storage: "memory",

        note:
            "Hiện tại hệ thống có thể lập kế hoạch và " +
            "theo dõi nhiệm vụ, chưa tự thực thi các nhiệm vụ."
    };
}

/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {
    TASK_STATUS,

    createTask,
    createTaskPlan,

    getTask,
    listTasks,

    updateTaskStatus,
    updateSubtask,

    deleteTask,
    cancelTask,

    getTaskStats,
    getTaskManagerStatus
};