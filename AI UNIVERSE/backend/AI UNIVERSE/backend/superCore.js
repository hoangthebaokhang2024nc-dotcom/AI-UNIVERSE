"use strict";

/* =========================================================
   AI UNIVERSE - SUPER AI CORE
   Version: 2.0.0

   CENTRAL INTELLIGENCE COORDINATION SYSTEM
========================================================= */

const CONFIG = {
    NAME: "AI UNIVERSE SUPER CORE",
    VERSION: "2.0.0",
    MAX_REQUEST_LENGTH: 12000,
    MAX_MODULES: 100,
    AUTO_INITIALIZE_STORAGE: true,
    DEBUG: true
};

/* =========================================================
   1. CENTRAL STORAGE
========================================================= */

const modules = new Map();
const moduleErrors = [];
const coreLogs = [];

let initialized = false;
let initializing = false;
let initializationPromise = null;
let systemStatus = "starting";

/* =========================================================
   2. UTILITIES
========================================================= */

function createId(prefix = "core") {
    return `${prefix}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function clone(data) {
    if (data === undefined) return undefined;

    try {
        return JSON.parse(JSON.stringify(data));
    } catch {
        return data;
    }
}

function log(action, details = {}) {
    const record = {
        id: createId("log"),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    };

    coreLogs.unshift(record);

    if (coreLogs.length > 3000) {
        coreLogs.pop();
    }

    if (CONFIG.DEBUG) {
        console.log(`[SUPER CORE] ${action}`, details);
    }

    return record;
}

function recordError(moduleName, error) {
    const record = {
        module: moduleName,
        message: error?.message || String(error),
        timestamp: new Date().toISOString()
    };

    moduleErrors.unshift(record);

    if (moduleErrors.length > 1000) {
        moduleErrors.pop();
    }

    log("MODULE_ERROR", record);
}

/* =========================================================
   3. MODULE REGISTRY
========================================================= */

function registerModule(name, instance, category = "general") {
    if (!name || !instance) {
        throw new Error("Module không hợp lệ.");
    }

    if (!modules.has(name) && modules.size >= CONFIG.MAX_MODULES) {
        throw new Error("Đã đạt giới hạn module.");
    }

    modules.set(name, {
        name,
        category,
        instance,
        status: "active",
        registeredAt: new Date().toISOString()
    });

    log("MODULE_REGISTERED", {
        name,
        category
    });

    return true;
}

function getModule(name) {
    return modules.get(name)?.instance || null;
}

function listModules() {
    return Array.from(modules.values()).map(item => ({
        name: item.name,
        category: item.category,
        status: item.status,
        registeredAt: item.registeredAt
    }));
}

function setModuleStatus(name, status) {
    const module = modules.get(name);

    if (!module) return false;

    module.status = status;

    log("MODULE_STATUS_CHANGED", {
        name,
        status
    });

    return true;
}

/* =========================================================
   4. MODULE LOADER
========================================================= */

function loadModule(name, category = "general") {
    try {
        const instance = require(`./${name}`);

        registerModule(name, instance, category);

        return {
            success: true,
            name,
            category
        };

    } catch (error) {
        recordError(name, error);

        return {
            success: false,
            name,
            category,
            error: error.message
        };
    }
}

/* =========================================================
   5. MODULE GROUPS
========================================================= */

const MODULE_GROUPS = {

    intelligence: [
        "brain",
        "router",
        "reasoning",
        "verification"
    ],

    memory: [
        "memory",
        "contextManager",
        "knowledge",
        "learning"
    ],

    orchestration: [
        "orchestrator",
        "workflowEngine",
        "taskManager",
        "communication",
        "eventBus"
    ],

    agents: [
        "agentManager",
        "capabilityManager"
    ],

    tools: [
        "toolManager",
        "execution",
        "pluginManager"
    ],

    models: [
        "modelManager",
        "modelGateway",
        "promptEngine"
    ],

    security: [
        "security",
        "permissionManager"
    ],

    infrastructure: [
        "cacheManager",
        "storageManager",
        "systemMonitor"
    ],

    advanced: [
        "fileProcessor",
        "researchCore",
        "creationCore",
        "mathCore",
        "integrationCore",
        "upgradeCore",
        "mediaCore"
    ]
};

/* =========================================================
   6. LOAD ALL MODULES
========================================================= */

function loadAllModules() {
    const results = [];

    for (const [category, names] of Object.entries(MODULE_GROUPS)) {
        for (const name of names) {
            results.push(loadModule(name, category));
        }
    }

    const successful = results.filter(item => item.success).length;
    const failed = results.length - successful;

    log("MODULE_LOADING_COMPLETED", {
        total: results.length,
        successful,
        failed
    });

    return {
        total: results.length,
        successful,
        failed,
        results
    };
}

/* =========================================================
   7. MODULE INSPECTION
========================================================= */

function inspectModule(name) {
    const instance = getModule(name);

    if (!instance) {
        return {
            exists: false,
            name
        };
    }

    return {
        exists: true,
        name,
        functions: Object.keys(instance).filter(
            key => typeof instance[key] === "function"
        )
    };
}

/* =========================================================
   8. INITIALIZATION
========================================================= */

async function initialize() {
    if (initialized) {
        return getCoreStatus();
    }

    if (initializationPromise) {
        return initializationPromise;
    }

    initializing = true;
    systemStatus = "initializing";

    initializationPromise = (async () => {
        log("CORE_INITIALIZATION_STARTED");

        const loading = loadAllModules();

        const storage = getModule("storageManager");

        let storageInitialized = false;

        if (
            CONFIG.AUTO_INITIALIZE_STORAGE &&
            storage &&
            typeof storage.initializeStorage === "function"
        ) {
            try {
                await storage.initializeStorage();

                storageInitialized = true;

                log("STORAGE_INITIALIZED");

            } catch (error) {
                recordError("storageManager", error);
            }
        }

        initialized = true;
        initializing = false;

        systemStatus = loading.successful > 0
            ? "active"
            : "degraded";

        log("CORE_INITIALIZATION_COMPLETED", {
            modulesLoaded: loading.successful,
            modulesFailed: loading.failed,
            storageInitialized
        });

        return {
            success: true,
            status: systemStatus,
            loading,
            storageInitialized
        };
    })();

    try {
        return await initializationPromise;
    } finally {
        initializationPromise = null;
    }
}

/* =========================================================
   9. REQUEST VALIDATION
========================================================= */

function validateRequest(message) {
    if (typeof message !== "string") {
        throw new Error("Yêu cầu phải là văn bản.");
    }

    message = message.trim();

    if (!message) {
        throw new Error("Nội dung yêu cầu đang trống.");
    }

    if (message.length > CONFIG.MAX_REQUEST_LENGTH) {
        throw new Error("Yêu cầu vượt quá giới hạn.");
    }

    return message;
}

/* =========================================================
   10. REQUEST ANALYSIS
========================================================= */

function analyzeRequest(message, mode = "general") {
    const router = getModule("router");

    if (
        router &&
        typeof router.analyzeTasks === "function"
    ) {
        return router.analyzeTasks(message, mode);
    }

    if (
        router &&
        typeof router.detectTasks === "function"
    ) {
        return router.detectTasks(message);
    }

    if (
        router &&
        typeof router.detectTask === "function"
    ) {
        return router.detectTask(message);
    }

    return {
        primaryTask: mode || "general",
        tasks: [],
        fallback: true
    };
}

/* =========================================================
   11. REASONING PLAN
========================================================= */

function createReasoningPlan(message, analysis) {
    const reasoning = getModule("reasoning");

    if (
        !reasoning ||
        typeof reasoning.buildReasoningPlan !== "function"
    ) {
        return null;
    }

    try {
        return reasoning.buildReasoningPlan({
            message,
            primaryTask: analysis?.primaryTask || "general"
        });
    } catch (error) {
        recordError("reasoning", error);
        return null;
    }
}

/* =========================================================
   12. KNOWLEDGE SEARCH
========================================================= */

function searchKnowledge(message, category = null) {
    const knowledge = getModule("knowledge");

    if (
        !knowledge ||
        typeof knowledge.searchKnowledge !== "function"
    ) {
        return [];
    }

    try {
        return knowledge.searchKnowledge(message, {
            category,
            limit: 10
        });
    } catch (error) {
        recordError("knowledge", error);
        return [];
    }
}

/* =========================================================
   13. CENTRAL BRAIN
========================================================= */

async function processRequest({
    message,
    mode = "general",
    conversationId = null
} = {}) {
    message = validateRequest(message);

    if (!initialized) {
        await initialize();
    }

    const brain = getModule("brain");

    if (
        !brain ||
        typeof brain.processRequest !== "function"
    ) {
        throw new Error("Không tìm thấy brain.js.");
    }

    const requestId = createId("request");
    const startTime = Date.now();

    log("REQUEST_RECEIVED", {
        requestId,
        mode,
        conversationId
    });

    try {
        const analysis = analyzeRequest(message, mode);

        const reasoningPlan = createReasoningPlan(
            message,
            analysis
        );

        const knowledgeResults = searchKnowledge(
            message,
            analysis?.primaryTask
        );

        const result = await brain.processRequest({
            message,
            mode,
            conversationId
        });

        const output = {
            success: true,
            requestId,

            conversationId:
                result?.conversationId || conversationId,

            mode,
            analysis,
            reasoningPlan,
            knowledgeResults,

            result,

            processingTime: Date.now() - startTime,
            timestamp: new Date().toISOString()
        };

        log("REQUEST_COMPLETED", {
            requestId,
            processingTime: output.processingTime
        });

        return output;

    } catch (error) {
        recordError("processRequest", error);

        log("REQUEST_FAILED", {
            requestId,
            message: error.message
        });

        throw error;
    }
}

/* =========================================================
   14. UNIVERSAL MODULE FUNCTION GATEWAY
========================================================= */

async function callModuleFunction(
    moduleName,
    functionName,
    ...args
) {
    const instance = getModule(moduleName);

    if (!instance) {
        throw new Error(
            `Module "${moduleName}" chưa được nạp.`
        );
    }

    if (typeof instance[functionName] !== "function") {
        throw new Error(
            `Module "${moduleName}" không có hàm "${functionName}".`
        );
    }

    log("MODULE_FUNCTION_CALLED", {
        moduleName,
        functionName
    });

    try {
        return await instance[functionName](...args);
    } catch (error) {
        recordError(moduleName, error);
        throw error;
    }
}

/* =========================================================
   15. ADVANCED MODULE ACCESS
========================================================= */

function getAdvancedModules() {
    const names = MODULE_GROUPS.advanced;

    const result = {};

    for (const name of names) {
        result[name] = {
            available: !!getModule(name),
            functions: inspectModule(name).functions || []
        };
    }

    return result;
}

/* =========================================================
   16. FILE PROCESSING
========================================================= */

async function processFile(file, options = {}) {
    const processor = getModule("fileProcessor");

    if (!processor) {
        throw new Error("File Processor chưa sẵn sàng.");
    }

    if (typeof processor.extractFileContent !== "function") {
        throw new Error(
            "File Processor chưa có extractFileContent."
        );
    }

    return processor.extractFileContent(file, options);
}

/* =========================================================
   17. RESEARCH
========================================================= */

async function research(query, options = {}) {
    const researchModule = getModule("researchCore");

    if (!researchModule) {
        throw new Error("Research Core chưa sẵn sàng.");
    }

    const functionName = options.functionName || "search";

    if (typeof researchModule[functionName] !== "function") {
        throw new Error(
            `Research Core không có hàm ${functionName}.`
        );
    }

    return researchModule[functionName](
        query,
        options
    );
}

/* =========================================================
   18. CONTENT CREATION
========================================================= */

async function createContent(request, options = {}) {
    const creation = getModule("creationCore");

    if (!creation) {
        throw new Error("Creation Core chưa sẵn sàng.");
    }

    const functionName = options.functionName || "createContent";

    if (typeof creation[functionName] !== "function") {
        throw new Error(
            `Creation Core không có hàm ${functionName}.`
        );
    }

    return creation[functionName](
        request,
        options
    );
}

/* =========================================================
   19. MATHEMATICS
========================================================= */

async function processMath(question, options = {}) {
    const math = getModule("mathCore");

    if (!math) {
        throw new Error("Math Core chưa sẵn sàng.");
    }

    const functionName = options.functionName || "analyzeQuestion";

    if (typeof math[functionName] !== "function") {
        throw new Error(
            `Math Core không có hàm ${functionName}.`
        );
    }

    return math[functionName](
        question,
        options
    );
}

/* =========================================================
   20. MEDIA
========================================================= */

async function processMedia(options = {}) {
    const media = getModule("mediaCore");

    if (!media) {
        throw new Error("Media Core chưa sẵn sàng.");
    }

    const functionName = options.functionName || "createMediaJob";

    if (typeof media[functionName] !== "function") {
        throw new Error(
            `Media Core không có hàm ${functionName}.`
        );
    }

    return media[functionName](options);
}

/* =========================================================
   21. SYSTEM INTEGRATION
========================================================= */

async function integrateSystem(options = {}) {
    const integration = getModule("integrationCore");

    if (!integration) {
        throw new Error("Integration Core chưa sẵn sàng.");
    }

    const functionName = options.functionName;

    if (!functionName) {
        throw new Error("Thiếu functionName.");
    }

    if (typeof integration[functionName] !== "function") {
        throw new Error(
            `Integration Core không có hàm ${functionName}.`
        );
    }

    return integration[functionName](options);
}

/* =========================================================
   22. UPGRADE MANAGEMENT
========================================================= */

async function manageUpgrade(options = {}) {
    const upgrade = getModule("upgradeCore");

    if (!upgrade) {
        throw new Error("Upgrade Core chưa sẵn sàng.");
    }

    const functionName = options.functionName;

    if (!functionName) {
        throw new Error("Thiếu functionName.");
    }

    if (typeof upgrade[functionName] !== "function") {
        throw new Error(
            `Upgrade Core không có hàm ${functionName}.`
        );
    }

    return upgrade[functionName](options.data || {});
}

/* =========================================================
   23. AGENTS
========================================================= */

function getAgents() {
    const manager = getModule("agentManager");

    if (!manager) return [];

    if (typeof manager.listAgents === "function") {
        return manager.listAgents();
    }

    return [];
}

function findAgent(capability) {
    const manager = getModule("agentManager");

    if (
        manager &&
        typeof manager.findAgentsByCapability === "function"
    ) {
        return manager.findAgentsByCapability(capability);
    }

    return [];
}

/* =========================================================
   24. TOOLS
========================================================= */

function getTools() {
    const manager = getModule("toolManager");

    if (
        manager &&
        typeof manager.listTools === "function"
    ) {
        return manager.listTools();
    }

    return [];
}

/* =========================================================
   25. PLUGINS
========================================================= */

function getPlugins() {
    const manager = getModule("pluginManager");

    if (
        manager &&
        typeof manager.listPlugins === "function"
    ) {
        return manager.listPlugins();
    }

    return [];
}

/* =========================================================
   26. AI MODELS
========================================================= */

function getModels() {
    const manager = getModule("modelManager");

    if (
        manager &&
        typeof manager.listModels === "function"
    ) {
        return manager.listModels();
    }

    return [];
}

function getProviders() {
    const gateway = getModule("modelGateway");

    if (
        gateway &&
        typeof gateway.listProviders === "function"
    ) {
        return gateway.listProviders();
    }

    return [];
}

/* =========================================================
   27. WORKFLOW
========================================================= */

function createWorkflow(options) {
    const orchestrator = getModule("orchestrator");

    if (
        !orchestrator ||
        typeof orchestrator.planWorkflow !== "function"
    ) {
        throw new Error("Workflow Engine chưa sẵn sàng.");
    }

    return orchestrator.planWorkflow(options);
}

async function executeWorkflow(workflowId) {
    const engine = getModule("workflowEngine");

    if (
        !engine ||
        typeof engine.createExecution !== "function"
    ) {
        throw new Error("Workflow Engine chưa sẵn sàng.");
    }

    return engine.createExecution(workflowId);
}

/* =========================================================
   28. MEMORY
========================================================= */

function getConversation(conversationId) {
    const memory = getModule("memory");

    if (
        memory &&
        typeof memory.getConversation === "function"
    ) {
        return memory.getConversation(conversationId);
    }

    return null;
}

function getMemoryStatus() {
    const memory = getModule("memory");

    if (
        memory &&
        typeof memory.getMemoryStatus === "function"
    ) {
        return memory.getMemoryStatus();
    }

    return null;
}

/* =========================================================
   29. STORAGE
========================================================= */

async function saveData(collection, data) {
    return callModuleFunction(
        "storageManager",
        "writeCollection",
        collection,
        data
    );
}

async function readData(collection) {
    return callModuleFunction(
        "storageManager",
        "readCollection",
        collection
    );
}

async function backupData(collection) {
    return callModuleFunction(
        "storageManager",
        "backupCollection",
        collection
    );
}

/* =========================================================
   30. CACHE
========================================================= */

function cacheSet(key, value, options = {}) {
    return callModuleFunction(
        "cacheManager",
        "set",
        key,
        value,
        options
    );
}

function cacheGet(key) {
    return callModuleFunction(
        "cacheManager",
        "get",
        key
    );
}

/* =========================================================
   31. PERMISSIONS
========================================================= */

function checkPermission(options) {
    const permissions = getModule("permissionManager");

    if (
        !permissions ||
        typeof permissions.checkPermission !== "function"
    ) {
        return {
            allowed: false,
            reason: "PERMISSION_MODULE_UNAVAILABLE"
        };
    }

    return permissions.checkPermission(options);
}

/* =========================================================
   32. SYSTEM HEALTH
========================================================= */

function getSystemHealth() {
    const monitor = getModule("systemMonitor");

    if (
        monitor &&
        typeof monitor.getSystemHealth === "function"
    ) {
        return monitor.getSystemHealth();
    }

    return {
        status: "unknown",
        reason: "MONITOR_UNAVAILABLE"
    };
}

/* =========================================================
   33. CORE STATUS
========================================================= */

function getCoreStatus() {
    const moduleList = listModules();

    const active = moduleList.filter(
        item => item.status === "active"
    ).length;

    return {
        name: CONFIG.NAME,
        version: CONFIG.VERSION,
        initialized,
        initializing,
        status: systemStatus,

        modules: {
            total: moduleList.length,
            active,
            errors: moduleErrors.length,
            list: moduleList
        },

        intelligence: {
            brain: !!getModule("brain"),
            reasoning: !!getModule("reasoning"),
            router: !!getModule("router"),
            verification: !!getModule("verification")
        },

        infrastructure: {
            memory: !!getModule("memory"),
            knowledge: !!getModule("knowledge"),
            storage: !!getModule("storageManager"),
            cache: !!getModule("cacheManager")
        },

        advanced: getAdvancedModules(),

        agents: {
            manager: !!getModule("agentManager"),
            tools: !!getModule("toolManager"),
            plugins: !!getModule("pluginManager")
        },

        models: {
            manager: !!getModule("modelManager"),
            gateway: !!getModule("modelGateway")
        },

        timestamp: new Date().toISOString()
    };
}

/* =========================================================
   34. LOGS
========================================================= */

function getLogs(limit = 100) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 100, 3000)
    );

    return coreLogs.slice(0, limit).map(clone);
}

function getErrors(limit = 100) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 100, 1000)
    );

    return moduleErrors.slice(0, limit).map(clone);
}

/* =========================================================
   35. STATISTICS
========================================================= */

function getStatistics() {
    const moduleList = listModules();

    return {
        totalModules: moduleList.length,

        activeModules: moduleList.filter(
            item => item.status === "active"
        ).length,

        totalErrors: moduleErrors.length,
        totalLogs: coreLogs.length,

        initialized,
        status: systemStatus
    };
}

/* =========================================================
   36. EXPORT
========================================================= */

module.exports = {
    CONFIG,

    initialize,

    registerModule,
    getModule,
    listModules,
    setModuleStatus,
    inspectModule,
    loadAllModules,

    processRequest,
    analyzeRequest,
    createReasoningPlan,
    searchKnowledge,

    callModuleFunction,
    getAdvancedModules,

    processFile,
    research,
    createContent,
    processMath,
    processMedia,
    integrateSystem,
    manageUpgrade,

    getAgents,
    findAgent,
    getTools,
    getPlugins,
    getModels,
    getProviders,

    createWorkflow,
    executeWorkflow,

    getConversation,
    getMemoryStatus,

    saveData,
    readData,
    backupData,

    cacheSet,
    cacheGet,

    checkPermission,
    getSystemHealth,

    getCoreStatus,
    getStatistics,
    getLogs,
    getErrors
};