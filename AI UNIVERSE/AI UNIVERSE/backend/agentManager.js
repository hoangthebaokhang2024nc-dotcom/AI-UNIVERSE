"use strict";

/* =====================================================
   AI UNIVERSE - AGENT MANAGER
   Bộ quản lý tác nhân chuyên môn
   Version: 1.0.0
===================================================== */

const crypto = require("crypto");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_AGENTS: 100,
    MAX_TASKS: 2000,
    MAX_LOGS: 2000,
    MAX_DESCRIPTION: 2000
};

const AGENT_STATUS = {
    ACTIVE: "active",
    DISABLED: "disabled",
    BUSY: "busy",
    ERROR: "error"
};

const TASK_STATUS = {
    PENDING: "pending",
    ASSIGNED: "assigned",
    COMPLETED: "completed",
    FAILED: "failed",
    CANCELLED: "cancelled"
};

/* =====================================================
   2. BỘ LƯU TRỮ
===================================================== */

const agents = new Map();
const tasks = new Map();
const logs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId(prefix) {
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

function validateText(value, field, max = 500) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${field} không hợp lệ.`);
    }

    if (value.trim().length > max) {
        throw new Error(`${field} quá dài.`);
    }

    return value.trim();
}

/* =====================================================
   4. ĐĂNG KÝ AGENT
===================================================== */

function registerAgent({
    name,
    description,
    domain,
    capabilities = [],
    priority = 1,
    handler = null
} = {}) {
    name = validateText(name, "Tên Agent", 100);
    description = validateText(
        description,
        "Mô tả",
        CONFIG.MAX_DESCRIPTION
    );

    domain = validateText(domain, "Lĩnh vực", 100);

    if (!Array.isArray(capabilities)) {
        throw new Error("Capabilities phải là một mảng.");
    }

    if (agents.size >= CONFIG.MAX_AGENTS) {
        throw new Error("Đã đạt giới hạn Agent.");
    }

    if (
        !Number.isInteger(priority) ||
        priority < 1 ||
        priority > 10
    ) {
        throw new Error("Priority phải từ 1 đến 10.");
    }

    if (handler !== null && typeof handler !== "function") {
        throw new Error("Handler phải là một function.");
    }

    const id = createId("agent");

    const agent = {
        id,
        name,
        description,
        domain,

        capabilities: capabilities.map(item =>
            validateText(item, "Capability", 100)
        ),

        priority,
        status: AGENT_STATUS.ACTIVE,

        handler,

        statistics: {
            assigned: 0,
            completed: 0,
            failed: 0
        },

        createdAt: now(),
        updatedAt: now()
    };

    agents.set(id, agent);

    addLog("AGENT_REGISTERED", {
        id,
        name,
        domain
    });

    return publicAgent(agent);
}

/* =====================================================
   5. DỮ LIỆU AGENT AN TOÀN
===================================================== */

function publicAgent(agent) {
    return {
        id: agent.id,
        name: agent.name,
        description: agent.description,
        domain: agent.domain,
        capabilities: clone(agent.capabilities),
        priority: agent.priority,
        status: agent.status,
        hasHandler: typeof agent.handler === "function",
        statistics: clone(agent.statistics),
        createdAt: agent.createdAt,
        updatedAt: agent.updatedAt
    };
}

/* =====================================================
   6. LẤY AGENT
===================================================== */

function getAgent(id) {
    const agent = agents.get(id);

    return agent ? publicAgent(agent) : null;
}

function listAgents({
    domain = null,
    status = null
} = {}) {
    return Array.from(agents.values())
        .filter(agent => !domain || agent.domain === domain)
        .filter(agent => !status || agent.status === status)
        .sort((a, b) => b.priority - a.priority)
        .map(publicAgent);
}

/* =====================================================
   7. CẬP NHẬT AGENT
===================================================== */

function updateAgent(id, updates = {}) {
    const agent = agents.get(id);

    if (!agent) {
        throw new Error("Không tìm thấy Agent.");
    }

    if (updates.name !== undefined) {
        agent.name = validateText(
            updates.name,
            "Tên Agent",
            100
        );
    }

    if (updates.description !== undefined) {
        agent.description = validateText(
            updates.description,
            "Mô tả",
            CONFIG.MAX_DESCRIPTION
        );
    }

    if (updates.domain !== undefined) {
        agent.domain = validateText(
            updates.domain,
            "Lĩnh vực",
            100
        );
    }

    if (updates.capabilities !== undefined) {
        if (!Array.isArray(updates.capabilities)) {
            throw new Error("Capabilities không hợp lệ.");
        }

        agent.capabilities = updates.capabilities.map(item =>
            validateText(item, "Capability", 100)
        );
    }

    if (updates.priority !== undefined) {
        if (
            !Number.isInteger(updates.priority) ||
            updates.priority < 1 ||
            updates.priority > 10
        ) {
            throw new Error("Priority phải từ 1 đến 10.");
        }

        agent.priority = updates.priority;
    }

    agent.updatedAt = now();

    addLog("AGENT_UPDATED", { id });

    return publicAgent(agent);
}

/* =====================================================
   8. BẬT / TẮT AGENT
===================================================== */

function setAgentEnabled(id, enabled) {
    const agent = agents.get(id);

    if (!agent) {
        throw new Error("Không tìm thấy Agent.");
    }

    if (typeof enabled !== "boolean") {
        throw new Error("Enabled phải là boolean.");
    }

    if (agent.status === AGENT_STATUS.BUSY && !enabled) {
        throw new Error("Không thể tắt Agent đang xử lý.");
    }

    agent.status = enabled
        ? AGENT_STATUS.ACTIVE
        : AGENT_STATUS.DISABLED;

    agent.updatedAt = now();

    addLog("AGENT_STATUS_CHANGED", {
        id,
        status: agent.status
    });

    return publicAgent(agent);
}

/* =====================================================
   9. TÌM AGENT THEO NĂNG LỰC
===================================================== */

function findAgentsByCapability(capability) {
    capability = validateText(
        capability,
        "Capability",
        100
    ).toLowerCase();

    return Array.from(agents.values())
        .filter(agent =>
            agent.status === AGENT_STATUS.ACTIVE &&
            agent.capabilities.some(item =>
                item.toLowerCase() === capability
            )
        )
        .sort((a, b) => b.priority - a.priority)
        .map(publicAgent);
}

/* =====================================================
   10. TẠO NHIỆM VỤ
===================================================== */

function createAgentTask({
    title,
    description,
    domain,
    capability = null,
    priority = 1,
    context = {}
} = {}) {
    title = validateText(title, "Tên nhiệm vụ", 200);

    description = validateText(
        description,
        "Nội dung nhiệm vụ",
        12000
    );

    domain = validateText(domain, "Lĩnh vực", 100);

    if (tasks.size >= CONFIG.MAX_TASKS) {
        throw new Error("Đã đạt giới hạn nhiệm vụ.");
    }

    if (!Number.isInteger(priority) || priority < 1 || priority > 10) {
        throw new Error("Priority phải từ 1 đến 10.");
    }

    if (
        context === null ||
        typeof context !== "object" ||
        Array.isArray(context)
    ) {
        throw new Error("Context không hợp lệ.");
    }

    const task = {
        id: createId("agent_task"),
        title,
        description,
        domain,
        capability,
        priority,
        context: clone(context),

        agentId: null,
        status: TASK_STATUS.PENDING,

        result: null,
        error: null,

        createdAt: now(),
        updatedAt: now()
    };

    tasks.set(task.id, task);

    addLog("TASK_CREATED", {
        taskId: task.id,
        domain
    });

    return clone(task);
}

/* =====================================================
   11. PHÂN CÔNG NHIỆM VỤ
===================================================== */

function assignTask(taskId, agentId = null) {
    const task = tasks.get(taskId);

    if (!task) {
        throw new Error("Không tìm thấy nhiệm vụ.");
    }

    if (task.status !== TASK_STATUS.PENDING) {
        throw new Error("Nhiệm vụ không còn ở trạng thái chờ.");
    }

    let selectedAgent = null;

    if (agentId) {
        selectedAgent = agents.get(agentId);

        if (!selectedAgent) {
            throw new Error("Không tìm thấy Agent.");
        }

        if (selectedAgent.status !== AGENT_STATUS.ACTIVE) {
            throw new Error("Agent không sẵn sàng.");
        }

        if (selectedAgent.domain !== task.domain) {
            throw new Error("Agent không đúng lĩnh vực.");
        }

        if (
            task.capability &&
            !selectedAgent.capabilities.includes(task.capability)
        ) {
            throw new Error("Agent không có năng lực yêu cầu.");
        }
    } else {
        selectedAgent = Array.from(agents.values())
            .filter(agent =>
                agent.status === AGENT_STATUS.ACTIVE &&
                agent.domain === task.domain &&
                (!task.capability ||
                    agent.capabilities.includes(task.capability))
            )
            .sort((a, b) => b.priority - a.priority)[0];
    }

    if (!selectedAgent) {
        throw new Error("Không tìm thấy Agent phù hợp.");
    }

    task.agentId = selectedAgent.id;
    task.status = TASK_STATUS.ASSIGNED;
    task.updatedAt = now();

    selectedAgent.statistics.assigned++;

    addLog("TASK_ASSIGNED", {
        taskId,
        agentId: selectedAgent.id
    });

    return clone(task);
}

/* =====================================================
   12. HOÀN THÀNH NHIỆM VỤ
===================================================== */

function completeTask(taskId, result) {
    const task = tasks.get(taskId);

    if (!task) {
        throw new Error("Không tìm thấy nhiệm vụ.");
    }

    if (task.status !== TASK_STATUS.ASSIGNED) {
        throw new Error("Nhiệm vụ chưa được phân công.");
    }

    if (typeof result !== "string") {
        throw new Error("Kết quả phải là văn bản.");
    }

    task.result = result.slice(0, 20000);
    task.status = TASK_STATUS.COMPLETED;
    task.updatedAt = now();

    const agent = agents.get(task.agentId);

    if (agent) {
        agent.statistics.completed++;
        agent.updatedAt = now();
    }

    addLog("TASK_COMPLETED", { taskId });

    return clone(task);
}

/* =====================================================
   13. THẤT BẠI NHIỆM VỤ
===================================================== */

function failTask(taskId, error) {
    const task = tasks.get(taskId);

    if (!task) {
        throw new Error("Không tìm thấy nhiệm vụ.");
    }

    if (task.status !== TASK_STATUS.ASSIGNED) {
        throw new Error("Nhiệm vụ chưa được phân công.");
    }

    task.error = String(error || "Unknown error").slice(0, 2000);
    task.status = TASK_STATUS.FAILED;
    task.updatedAt = now();

    const agent = agents.get(task.agentId);

    if (agent) {
        agent.statistics.failed++;
        agent.updatedAt = now();
    }

    addLog("TASK_FAILED", { taskId });

    return clone(task);
}

/* =====================================================
   14. LẤY NHIỆM VỤ
===================================================== */

function getTask(taskId) {
    const task = tasks.get(taskId);

    return task ? clone(task) : null;
}

function listTasks({
    status = null,
    agentId = null,
    limit = 100
} = {}) {
    return Array.from(tasks.values())
        .filter(task => !status || task.status === status)
        .filter(task => !agentId || task.agentId === agentId)
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        )
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_TASKS)))
        .map(clone);
}

/* =====================================================
   15. HỦY NHIỆM VỤ
===================================================== */

function cancelTask(taskId) {
    const task = tasks.get(taskId);

    if (!task) {
        throw new Error("Không tìm thấy nhiệm vụ.");
    }

    if (
        task.status === TASK_STATUS.COMPLETED ||
        task.status === TASK_STATUS.FAILED
    ) {
        throw new Error("Không thể hủy nhiệm vụ đã kết thúc.");
    }

    task.status = TASK_STATUS.CANCELLED;
    task.updatedAt = now();

    addLog("TASK_CANCELLED", { taskId });

    return clone(task);
}

/* =====================================================
   16. XÓA AGENT
===================================================== */

function deleteAgent(id) {
    const agent = agents.get(id);

    if (!agent) return false;

    const hasAssignedTasks = Array.from(tasks.values()).some(
        task =>
            task.agentId === id &&
            task.status === TASK_STATUS.ASSIGNED
    );

    if (hasAssignedTasks) {
        throw new Error("Agent vẫn còn nhiệm vụ đang xử lý.");
    }

    agents.delete(id);

    addLog("AGENT_DELETED", { id });

    return true;
}

/* =====================================================
   17. THỐNG KÊ
===================================================== */

function getAgentManagerStats() {
    const agentList = Array.from(agents.values());
    const taskList = Array.from(tasks.values());

    return {
        totalAgents: agentList.length,

        activeAgents: agentList.filter(
            item => item.status === AGENT_STATUS.ACTIVE
        ).length,

        disabledAgents: agentList.filter(
            item => item.status === AGENT_STATUS.DISABLED
        ).length,

        totalTasks: taskList.length,

        pendingTasks: taskList.filter(
            item => item.status === TASK_STATUS.PENDING
        ).length,

        assignedTasks: taskList.filter(
            item => item.status === TASK_STATUS.ASSIGNED
        ).length,

        completedTasks: taskList.filter(
            item => item.status === TASK_STATUS.COMPLETED
        ).length,

        failedTasks: taskList.filter(
            item => item.status === TASK_STATUS.FAILED
        ).length
    };
}

/* =====================================================
   18. NHẬT KÝ
===================================================== */

function getAgentLogs(limit = 100) {
    return logs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(clone);
}

/* =====================================================
   19. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getAgentManagerStatus() {
    return {
        name: "AI UNIVERSE Agent Manager",
        version: "1.0.0",
        status: "ready",

        automaticAgentExecution: false,
        modelConnection: false,

        storage: "in-memory",

        stats: getAgentManagerStats()
    };
}

/* =====================================================
   20. EXPORT
===================================================== */

module.exports = {
    AGENT_STATUS,
    TASK_STATUS,

    registerAgent,
    getAgent,
    listAgents,
    updateAgent,
    setAgentEnabled,
    findAgentsByCapability,
    deleteAgent,

    createAgentTask,
    assignTask,
    completeTask,
    failTask,
    getTask,
    listTasks,
    cancelTask,

    getAgentManagerStats,
    getAgentLogs,
    getAgentManagerStatus
};