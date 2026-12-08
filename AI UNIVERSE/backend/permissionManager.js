"use strict";

/* =====================================================
   AI UNIVERSE
   PERMISSION MANAGER
   Version: 1.0.0

   Quản lý quyền hạn tập trung cho hệ thống.
   Lưu ý: Đây chưa phải hệ thống xác thực tài khoản.
===================================================== */

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    MAX_ROLES: 200,
    MAX_PERMISSIONS: 2000,
    MAX_LOGS: 5000,
    MAX_OVERRIDES: 5000
};

/* =====================================================
   2. KHO DỮ LIỆU
===================================================== */

const roleStore = new Map();
const permissionStore = new Map();
const userRoleStore = new Map();
const overrideStore = new Map();
const auditLogs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId(prefix = "perm") {
    return `${prefix}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function clone(data) {
    return JSON.parse(JSON.stringify(data));
}

function normalize(value) {
    return String(value || "").trim().toLowerCase();
}

function addLog(action, details = {}) {
    auditLogs.unshift({
        id: createId("audit"),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    });

    if (auditLogs.length > CONFIG.MAX_LOGS) {
        auditLogs.pop();
    }
}

function validateName(value, label = "Tên") {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${label} không hợp lệ.`);
    }

    if (value.length > 100) {
        throw new Error(`${label} quá dài.`);
    }

    return value.trim();
}

/* =====================================================
   4. KHỞI TẠO QUYỀN MẶC ĐỊNH
===================================================== */

const DEFAULT_PERMISSIONS = [
    {
        resource: "chat",
        actions: ["read", "write"]
    },
    {
        resource: "memory",
        actions: ["read", "write"]
    },
    {
        resource: "knowledge",
        actions: ["read", "write", "delete"]
    },
    {
        resource: "agents",
        actions: ["read", "execute", "manage"]
    },
    {
        resource: "tools",
        actions: ["read", "execute", "manage"]
    },
    {
        resource: "plugins",
        actions: ["read", "execute", "manage"]
    },
    {
        resource: "system",
        actions: ["read", "manage"]
    },
    {
        resource: "settings",
        actions: ["read", "write"]
    }
];

for (const item of DEFAULT_PERMISSIONS) {
    const key = normalize(item.resource);

    permissionStore.set(key, {
        id: createId("resource"),
        resource: key,
        actions: [...item.actions],
        createdAt: new Date().toISOString()
    });
}

/* =====================================================
   5. QUẢN LÝ TÀI NGUYÊN VÀ QUYỀN
===================================================== */

function registerPermission({
    resource,
    actions = []
} = {}) {
    resource = normalize(
        validateName(resource, "Resource")
    );

    if (!Array.isArray(actions) || actions.length === 0) {
        throw new Error("Phải cung cấp ít nhất một action.");
    }

    if (
        !permissionStore.has(resource) &&
        permissionStore.size >= CONFIG.MAX_PERMISSIONS
    ) {
        throw new Error("Đã đạt giới hạn tài nguyên.");
    }

    const normalizedActions = [
        ...new Set(actions.map(normalize))
    ];

    if (normalizedActions.some(action => !action)) {
        throw new Error("Action không hợp lệ.");
    }

    const existing = permissionStore.get(resource);

    const record = {
        id: existing?.id || createId("resource"),
        resource,
        actions: normalizedActions,
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    permissionStore.set(resource, record);

    addLog("REGISTER_PERMISSION", {
        resource,
        actions: normalizedActions
    });

    return clone(record);
}

function getPermission(resource) {
    const record = permissionStore.get(normalize(resource));

    return record ? clone(record) : null;
}

function listPermissions() {
    return Array.from(permissionStore.values()).map(clone);
}

function deletePermission(resource) {
    resource = normalize(resource);

    if (!permissionStore.has(resource)) {
        return false;
    }

    permissionStore.delete(resource);

    addLog("DELETE_PERMISSION", { resource });

    return true;
}

/* =====================================================
   6. QUẢN LÝ ROLE
===================================================== */

function createRole({
    name,
    description = "",
    permissions = []
} = {}) {
    name = validateName(name, "Tên role");

    const normalizedName = normalize(name);

    if (Array.from(roleStore.values()).some(
        role => normalize(role.name) === normalizedName
    )) {
        throw new Error("Role này đã tồn tại.");
    }

    if (roleStore.size >= CONFIG.MAX_ROLES) {
        throw new Error("Đã đạt giới hạn role.");
    }

    const rolePermissions = normalizePermissionList(permissions);

    const role = {
        id: createId("role"),
        name,
        description: String(description).slice(0, 500),
        permissions: rolePermissions,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    roleStore.set(role.id, role);

    addLog("CREATE_ROLE", {
        roleId: role.id,
        name: role.name
    });

    return clone(role);
}

function getRole(roleId) {
    const role = roleStore.get(roleId);

    return role ? clone(role) : null;
}

function getRoleByName(name) {
    const target = normalize(name);

    const role = Array.from(roleStore.values()).find(
        item => normalize(item.name) === target
    );

    return role ? clone(role) : null;
}

function listRoles() {
    return Array.from(roleStore.values()).map(clone);
}

function updateRole(roleId, updates = {}) {
    const role = roleStore.get(roleId);

    if (!role) {
        throw new Error("Không tìm thấy role.");
    }

    if (updates.name !== undefined) {
        role.name = validateName(updates.name, "Tên role");
    }

    if (updates.description !== undefined) {
        role.description = String(updates.description).slice(0, 500);
    }

    if (updates.permissions !== undefined) {
        role.permissions = normalizePermissionList(
            updates.permissions
        );
    }

    role.updatedAt = new Date().toISOString();

    addLog("UPDATE_ROLE", { roleId });

    return clone(role);
}

function deleteRole(roleId) {
    if (!roleStore.has(roleId)) {
        return false;
    }

    roleStore.delete(roleId);

    for (const [userId, roleIds] of userRoleStore.entries()) {
        userRoleStore.set(
            userId,
            roleIds.filter(id => id !== roleId)
        );
    }

    addLog("DELETE_ROLE", { roleId });

    return true;
}

/* =====================================================
   7. CHUẨN HÓA DANH SÁCH QUYỀN
===================================================== */

function normalizePermissionList(permissions) {
    if (!Array.isArray(permissions)) {
        throw new Error("Danh sách quyền phải là một mảng.");
    }

    return permissions.map(item => {
        if (!item || typeof item !== "object") {
            throw new Error("Cấu trúc quyền không hợp lệ.");
        }

        const resource = normalize(item.resource);

        if (!permissionStore.has(resource)) {
            throw new Error(`Resource không tồn tại: ${resource}`);
        }

        const available = permissionStore.get(resource).actions;

        const actions = [...new Set(
            (Array.isArray(item.actions) ? item.actions : [])
                .map(normalize)
        )];

        for (const action of actions) {
            if (!available.includes(action) && action !== "*") {
                throw new Error(
                    `Action "${action}" không tồn tại trong ${resource}.`
                );
            }
        }

        return {
            resource,
            actions
        };
    });
}

/* =====================================================
   8. GÁN ROLE CHO NGƯỜI DÙNG
===================================================== */

function assignRole(userId, roleId) {
    userId = validateName(String(userId), "User ID");

    if (!roleStore.has(roleId)) {
        throw new Error("Role không tồn tại.");
    }

    const currentRoles = userRoleStore.get(userId) || [];

    if (currentRoles.includes(roleId)) {
        return false;
    }

    currentRoles.push(roleId);

    userRoleStore.set(userId, currentRoles);

    addLog("ASSIGN_ROLE", {
        userId,
        roleId
    });

    return true;
}

function revokeRole(userId, roleId) {
    userId = String(userId);

    const currentRoles = userRoleStore.get(userId) || [];

    const updatedRoles = currentRoles.filter(
        id => id !== roleId
    );

    userRoleStore.set(userId, updatedRoles);

    addLog("REVOKE_ROLE", {
        userId,
        roleId
    });

    return updatedRoles.length !== currentRoles.length;
}

function getUserRoles(userId) {
    const roleIds = userRoleStore.get(String(userId)) || [];

    return roleIds
        .map(id => roleStore.get(id))
        .filter(Boolean)
        .map(clone);
}

/* =====================================================
   9. QUYỀN RIÊNG CỦA NGƯỜI DÙNG
===================================================== */

function setUserOverride({
    userId,
    resource,
    actions = [],
    effect = "allow"
} = {}) {
    userId = validateName(String(userId), "User ID");
    resource = normalize(resource);

    if (!permissionStore.has(resource)) {
        throw new Error("Resource không tồn tại.");
    }

    if (!["allow", "deny"].includes(effect)) {
        throw new Error("Effect phải là allow hoặc deny.");
    }

    if (!Array.isArray(actions) || actions.length === 0) {
        throw new Error("Phải cung cấp action.");
    }

    const available = permissionStore.get(resource).actions;

    const normalizedActions = [...new Set(
        actions.map(normalize)
    )];

    for (const action of normalizedActions) {
        if (!available.includes(action) && action !== "*") {
            throw new Error(`Action không hợp lệ: ${action}`);
        }
    }

    const key = `${userId}:${resource}`;

    if (
        !overrideStore.has(key) &&
        overrideStore.size >= CONFIG.MAX_OVERRIDES
    ) {
        throw new Error("Đã đạt giới hạn override.");
    }

    const record = {
        userId,
        resource,
        actions: normalizedActions,
        effect,
        updatedAt: new Date().toISOString()
    };

    overrideStore.set(key, record);

    addLog("SET_USER_OVERRIDE", {
        userId,
        resource,
        actions: normalizedActions,
        effect
    });

    return clone(record);
}

function removeUserOverride(userId, resource) {
    const key = `${userId}:${normalize(resource)}`;

    const removed = overrideStore.delete(key);

    if (removed) {
        addLog("REMOVE_USER_OVERRIDE", {
            userId,
            resource
        });
    }

    return removed;
}

/* =====================================================
   10. KIỂM TRA QUYỀN
===================================================== */

function hasAction(actions, requestedAction) {
    return actions.includes("*") ||
        actions.includes(requestedAction);
}

function checkPermission({
    userId,
    resource,
    action
} = {}) {
    userId = String(userId || "");
    resource = normalize(resource);
    action = normalize(action);

    const result = {
        allowed: false,
        userId,
        resource,
        action,
        reason: ""
    };

    const resourceRecord = permissionStore.get(resource);

    if (!resourceRecord) {
        result.reason = "RESOURCE_NOT_FOUND";
        addLog("PERMISSION_DENIED", result);
        return result;
    }

    if (!resourceRecord.actions.includes(action)) {
        result.reason = "ACTION_NOT_REGISTERED";
        addLog("PERMISSION_DENIED", result);
        return result;
    }

    const override = overrideStore.get(
        `${userId}:${resource}`
    );

    // Quyền từ chối riêng được ưu tiên cao nhất.
    if (
        override &&
        override.effect === "deny" &&
        hasAction(override.actions, action)
    ) {
        result.reason = "USER_OVERRIDE_DENY";
        addLog("PERMISSION_DENIED", result);
        return result;
    }

    // Quyền cho phép riêng của người dùng.
    if (
        override &&
        override.effect === "allow" &&
        hasAction(override.actions, action)
    ) {
        result.allowed = true;
        result.reason = "USER_OVERRIDE_ALLOW";
        addLog("PERMISSION_GRANTED", result);
        return result;
    }

    // Kiểm tra quyền từ các role được gán.
    const roles = getUserRoles(userId);

    for (const role of roles) {
        const permission = role.permissions.find(
            item => item.resource === resource
        );

        if (
            permission &&
            hasAction(permission.actions, action)
        ) {
            result.allowed = true;
            result.reason = `ROLE:${role.name}`;
            addLog("PERMISSION_GRANTED", result);
            return result;
        }
    }

    result.reason = "NO_PERMISSION";

    addLog("PERMISSION_DENIED", result);

    return result;
}

function requirePermission(options) {
    const result = checkPermission(options);

    if (!result.allowed) {
        const error = new Error(
            `Không đủ quyền: ${result.resource}.${result.action}`
        );

        error.code = "PERMISSION_DENIED";
        error.details = result;

        throw error;
    }

    return true;
}

/* =====================================================
   11. KIỂM TRA TOÀN BỘ QUYỀN NGƯỜI DÙNG
===================================================== */

function getUserPermissions(userId) {
    const result = {};

    const roles = getUserRoles(userId);

    for (const role of roles) {
        for (const permission of role.permissions) {
            if (!result[permission.resource]) {
                result[permission.resource] = [];
            }

            result[permission.resource] = [
                ...new Set([
                    ...result[permission.resource],
                    ...permission.actions
                ])
            ];
        }
    }

    for (const override of overrideStore.values()) {
        if (override.userId !== String(userId)) {
            continue;
        }

        if (!result[override.resource]) {
            result[override.resource] = [];
        }

        if (override.effect === "deny") {
            if (override.actions.includes("*")) {
                result[override.resource] = [];
            } else {
                result[override.resource] =
                    result[override.resource].filter(
                        action => !override.actions.includes(action)
                    );
            }
        } else {
            result[override.resource] = [
                ...new Set([
                    ...result[override.resource],
                    ...override.actions
                ])
            ];
        }
    }

    return result;
}

/* =====================================================
   12. NHẬT KÝ KIỂM SOÁT
===================================================== */

function getAuditLogs({
    limit = 100,
    action = null
} = {}) {
    let logs = [...auditLogs];

    if (action) {
        logs = logs.filter(
            item => item.action === action
        );
    }

    return logs
        .slice(0, Math.max(1, Math.min(limit, CONFIG.MAX_LOGS)))
        .map(clone);
}

function clearAuditLogs() {
    auditLogs.length = 0;

    addLog("CLEAR_AUDIT_LOGS");

    return true;
}

/* =====================================================
   13. THỐNG KÊ
===================================================== */

function getPermissionStats() {
    let assignedRoles = 0;

    for (const roles of userRoleStore.values()) {
        assignedRoles += roles.length;
    }

    return {
        totalResources: permissionStore.size,
        totalRoles: roleStore.size,
        totalUsersWithRoles: userRoleStore.size,
        totalRoleAssignments: assignedRoles,
        totalOverrides: overrideStore.size,
        totalAuditLogs: auditLogs.length
    };
}

function getPermissionManagerStatus() {
    return {
        name: "Permission Manager",
        version: "1.0.0",
        status: "active",
        storage: "memory",
        authenticationEnabled: false,
        authorizationEngine: true,
        permissions: permissionStore.size,
        roles: roleStore.size,
        stats: getPermissionStats()
    };
}

/* =====================================================
   14. EXPORT
===================================================== */

module.exports = {
    registerPermission,
    getPermission,
    listPermissions,
    deletePermission,

    createRole,
    getRole,
    getRoleByName,
    listRoles,
    updateRole,
    deleteRole,

    assignRole,
    revokeRole,
    getUserRoles,

    setUserOverride,
    removeUserOverride,

    checkPermission,
    requirePermission,
    getUserPermissions,

    getAuditLogs,
    clearAuditLogs,

    getPermissionStats,
    getPermissionManagerStatus
};