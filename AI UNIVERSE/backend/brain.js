"use strict";

/* =========================================================
   AI UNIVERSE
   CENTRAL BRAIN MAX
   Version 4.0.0

   CENTRAL ORCHESTRATION ENGINE

   - Module management
   - Request processing
   - Intent analysis
   - Task routing
   - Memory retrieval
   - Knowledge retrieval
   - Reasoning orchestration
   - Mathematics integration
   - Learning and feedback
   - Runtime diagnostics
   - Timeout protection
   - Error isolation
   - Performance monitoring
   - Response validation

   IMPORTANT:
   This is an offline orchestration engine.
   It does not pretend to be an external AI model.
========================================================= */

const crypto = require("crypto");


/* =========================================================
   1. MODULE LOADER
========================================================= */

function loadModule(name) {

    try {

        return require(`./${name}`);

    } catch (error) {

        console.error(
            `[BRAIN] Cannot load "${name}":`,
            error.message
        );

        return null;

    }

}

const router = loadModule("router");
const memory = loadModule("memory");
const knowledge = loadModule("knowledge");
const reasoning = loadModule("reasoning");
const learning = loadModule("learning");
const mathIntegration = loadModule("mathIntegration");


/* =========================================================
   2. VERSION AND CONFIGURATION
========================================================= */

const VERSION = "4.0.0";

const CONFIG = Object.freeze({

    version: VERSION,

    maxMessageLength: 30000,

    maxResponseLength: 50000,

    maxHistory: 100,

    maxKnowledgeResults: 20,

    maxReasoningTasks: 200,

    maxExecutionSteps: 200,

    maxErrorLength: 2000,

    maxSerializedLength: 15000,

    maxFeedbackLength: 10000,

    maxConversationIdLength: 200,

    defaultMode: "auto",

    timeout: 30000,

    moduleTimeout: 15000,

    routingTimeout: 10000,

    memoryTimeout: 10000,

    knowledgeTimeout: 12000,

    reasoningTimeout: 15000,

    mathTimeout: 20000,

    learningTimeout: 10000,

    features: Object.freeze({

        routing: true,

        memory: true,

        knowledge: true,

        reasoning: true,

        mathematics: true,

        learning: true,

        feedback: true,

        diagnostics: true,

        performanceMonitoring: true,

        timeoutProtection: true

    })

});


/* =========================================================
   3. CORE STATE
========================================================= */

const CORE = {

    initialized: false,

    status: "initializing",

    providerConnected: false,

    mathConnected: false,

    lastRequestAt: null,

    lastError: null,

    startedAt: Date.now(),

    modules: {},

    activeRequests: 0,

    lastRequestId: null,

    errors: [],

    maxStoredErrors: 50

};


/* =========================================================
   4. CAPABILITIES
========================================================= */

const capabilities = Object.freeze({

    orchestration: true,

    taskRouting: true,

    memoryManagement: Boolean(memory),

    knowledgeRetrieval: Boolean(knowledge),

    reasoningEngine: Boolean(reasoning),

    mathematics: Boolean(mathIntegration),

    learningSystem: Boolean(learning),

    timeoutProtection: true,

    diagnostics: true,

    externalModel: false,

    externalSearch: false,

    multimodalModel: false,

    autonomousExecution: false

});


/* =========================================================
   5. STATISTICS
========================================================= */

const statistics = {

    totalRequests: 0,

    successfulRequests: 0,

    failedRequests: 0,

    invalidRequests: 0,

    timedOutRequests: 0,

    mathRequests: 0,

    generalRequests: 0,

    multiDomainRequests: 0,

    memoryOperations: 0,

    memoryFailures: 0,

    knowledgeOperations: 0,

    knowledgeFailures: 0,

    reasoningOperations: 0,

    reasoningFailures: 0,

    mathOperations: 0,

    mathFailures: 0,

    learningOperations: 0,

    feedbackOperations: 0,

    totalProcessingTime: 0,

    averageProcessingTime: 0,

    lastProcessingTime: 0,

    lastRequestId: null,

    lastRequestMode: null,

    lastRequestType: null,

    lastSuccessfulRequest: null,

    lastFailedRequest: null,

    lastTimeoutAt: null

};


function updateStatistics(duration, success, type) {

    statistics.totalRequests++;

    statistics.totalProcessingTime += duration;

    statistics.lastProcessingTime = duration;

    statistics.averageProcessingTime =
        statistics.totalProcessingTime /
        statistics.totalRequests;

    if (success) {

        statistics.successfulRequests++;

        statistics.lastSuccessfulRequest = Date.now();

    } else {

        statistics.failedRequests++;

        statistics.lastFailedRequest = Date.now();

    }

    if (type === "math") {

        statistics.mathRequests++;

    } else {

        statistics.generalRequests++;

    }

}


/* =========================================================
   6. ERROR MANAGEMENT
========================================================= */

function recordError(error, moduleName = "core") {

    const message = safeError(error);

    CORE.lastError = message;

    CORE.errors.push({

        module: moduleName,

        message,

        timestamp: Date.now()

    });

    if (
        CORE.errors.length >
        CORE.maxStoredErrors
    ) {

        CORE.errors.shift();

    }

    return message;

}


function getRecentErrors(limit = 20) {

    const safeLimit = Math.max(
        0,
        Math.min(Number(limit) || 20, CORE.maxStoredErrors)
    );

    return CORE.errors.slice(-safeLimit);

}


function clearErrors() {

    CORE.errors = [];

    CORE.lastError = null;

    return true;

}


/* =========================================================
   7. UTILITIES
========================================================= */

function createId(prefix = "req") {

    let id;

    if (
        crypto &&
        typeof crypto.randomUUID === "function"
    ) {

        id = crypto.randomUUID();

    } else {

        id =
            Date.now().toString(36) +
            Math.random().toString(36).slice(2);

    }

    return `${prefix}_${id}`;

}


function safeError(error) {

    if (!error) {
        return "Unknown error";
    }

    const message =
        error.message ||
        String(error);

    return String(message).slice(
        0,
        CONFIG.maxErrorLength
    );

}


function safeString(value) {

    if (typeof value === "string") {
        return value;
    }

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }

    try {

        return JSON.stringify(value);

    } catch {

        return String(value);

    }

}


function safeSerialize(
    value,
    maxLength = CONFIG.maxSerializedLength
) {

    let result;

    try {

        const seen = new WeakSet();

        result = JSON.stringify(
            value,
            (key, item) => {

                if (
                    item !== null &&
                    typeof item === "object"
                ) {

                    if (seen.has(item)) {
                        return "[Circular]";
                    }

                    seen.add(item);

                }

                if (typeof item === "function") {
                    return "[Function]";
                }

                if (typeof item === "bigint") {
                    return String(item);
                }

                return item;

            }
        );

    } catch (error) {

        result =
            `[Serialization error: ${safeError(error)}]`;

    }

    if (!result) {
        return "";
    }

    if (result.length > maxLength) {

        return (
            result.slice(0, maxLength) +
            "\n...[TRUNCATED]"
        );

    }

    return result;

}


function normalizeText(value) {

    return String(value || "")
        .trim()
        .replace(/\r\n/g, "\n");

}


function limitArray(value, max) {

    if (!Array.isArray(value)) {
        return [];
    }

    return value.slice(0, max);

}


function normalizeMode(mode) {

    const allowed = [

        "auto",
        "math",
        "reasoning",
        "knowledge",
        "writing",
        "coding",
        "general"

    ];

    const normalized = String(
        mode || CONFIG.defaultMode
    ).toLowerCase().trim();

    return allowed.includes(normalized)
        ? normalized
        : CONFIG.defaultMode;

}


function normalizeConversationId(value) {

    if (
        typeof value !== "string" &&
        typeof value !== "number"
    ) {

        return null;

    }

    const normalized = String(value).trim();

    if (!normalized) {
        return null;
    }

    return normalized.slice(
        0,
        CONFIG.maxConversationIdLength
    );

}


/* =========================================================
   8. TIMEOUT MANAGEMENT
========================================================= */

/*
   Promise.race protects the caller from waiting forever.

   IMPORTANT:
   A timeout does not forcibly terminate the underlying
   module operation. It only stops waiting for its result.
*/

function withTimeout(
    promise,
    timeout = CONFIG.moduleTimeout,
    moduleName = "unknown"
) {

    const duration = Math.max(
        1,
        Number(timeout) || CONFIG.moduleTimeout
    );

    let timer;

    const timeoutPromise = new Promise(
        (resolve, reject) => {

            timer = setTimeout(() => {

                const error = new Error(
                    `${moduleName} timed out after ${duration}ms.`
                );

                error.code = "MODULE_TIMEOUT";

                reject(error);

            }, duration);

        }
    );

    return Promise.race([

        Promise.resolve(promise),

        timeoutPromise

    ]).finally(() => {

        clearTimeout(timer);

    });

}


async function safeAsyncCall(
    fn,
    fallback = null,
    moduleName = "unknown",
    timeout = CONFIG.moduleTimeout
) {

    try {

        if (typeof fn !== "function") {
            return fallback;
        }

        const result = await withTimeout(
            Promise.resolve().then(fn),
            timeout,
            moduleName
        );

        return result === undefined
            ? fallback
            : result;

    } catch (error) {

        recordError(error, moduleName);

        if (error.code === "MODULE_TIMEOUT") {

            statistics.timedOutRequests++;

            statistics.lastTimeoutAt = Date.now();

        }

        console.error(
            `[BRAIN] ${moduleName}:`,
            safeError(error)
        );

        return fallback;

    }

}


function safeCall(fn, fallback = null) {

    try {

        if (typeof fn !== "function") {
            return fallback;
        }

        const result = fn();

        return result === undefined
            ? fallback
            : result;

    } catch (error) {

        recordError(error);

        return fallback;

    }

}


/* =========================================================
   9. MODULE FUNCTION RESOLUTION
========================================================= */

function getModuleFunction(moduleObject, names) {

    if (!moduleObject) {
        return null;
    }

    for (const name of names) {

        if (
            typeof moduleObject[name] === "function"
        ) {

            return moduleObject[name];

        }

    }

    return null;

}


function moduleHasFunction(moduleObject, names) {

    return Boolean(
        getModuleFunction(moduleObject, names)
    );

}


/* =========================================================
   10. MODULE HEALTH
========================================================= */

function refreshModuleHealth() {

    CORE.modules = {

        router: {

            loaded: Boolean(router),

            available: moduleHasFunction(
                router,
                ["analyzeTasks", "routeRequest"]
            )

        },

        memory: {

            loaded: Boolean(memory),

            available: moduleHasFunction(
                memory,
                [
                    "retrieveMemory",
                    "getRelevantMemory",
                    "searchMemory"
                ]
            ),

            writable: moduleHasFunction(
                memory,
                [
                    "addMessage",
                    "saveMessage",
                    "storeMessage"
                ]
            )

        },

        knowledge: {

            loaded: Boolean(knowledge),

            available: moduleHasFunction(
                knowledge,
                [
                    "searchKnowledge",
                    "retrieveKnowledge"
                ]
            )

        },

        reasoning: {

            loaded: Boolean(reasoning),

            available: moduleHasFunction(
                reasoning,
                [
                    "buildReasoningPlan",
                    "analyzeReasoning"
                ]
            ),

            validation: moduleHasFunction(
                reasoning,
                ["validateReasoningPlan"]
            )

        },

        learning: {

            loaded: Boolean(learning),

            available: Boolean(learning),

            feedback: moduleHasFunction(
                learning,
                [
                    "submitFeedback",
                    "addFeedback",
                    "recordFeedback"
                ]
            ),

            submission: moduleHasFunction(
                learning,
                [
                    "submitLearning",
                    "addLearning",
                    "learn"
                ]
            )

        },

        mathematics: {

            loaded: Boolean(mathIntegration),

            available: moduleHasFunction(
                mathIntegration,
                [
                    "solveMath",
                    "solveMathQuestion"
                ]
            )

        }

    };

    CORE.mathConnected =
        CORE.modules.mathematics.available;

    CORE.initialized = true;

    const modules = Object.values(CORE.modules);

    const availableCount = modules.filter(
        item => item.available
    ).length;

    CORE.status =
        availableCount === modules.length
            ? "operational"
            : availableCount > 0
                ? "degraded"
                : "unavailable";

    return CORE.modules;

}


/* =========================================================
   11. INPUT VALIDATION
========================================================= */

function validateInput(message) {

    if (
        typeof message !== "string" &&
        typeof message !== "number"
    ) {

        return {

            valid: false,

            error: "Invalid message type."

        };

    }

    const normalized = normalizeText(message);

    if (!normalized) {

        return {

            valid: false,

            error: "Message cannot be empty."

        };

    }

    if (
        normalized.length >
        CONFIG.maxMessageLength
    ) {

        return {

            valid: false,

            error:
                `Message exceeds ${CONFIG.maxMessageLength} characters.`

        };

    }

    return {

        valid: true,

        message: normalized

    };

}


/* =========================================================
   12. REQUEST ANALYSIS
========================================================= */

const MATH_KEYWORDS = [

    "toán",
    "tính",
    "giải toán",
    "phương trình",
    "bất phương trình",
    "đạo hàm",
    "nguyên hàm",
    "tích phân",
    "giới hạn",
    "lượng giác",
    "sin",
    "cos",
    "tan",
    "logarit",
    "hàm số",
    "vectơ",
    "vector",
    "tọa độ",
    "oxyz",
    "xác suất",
    "thống kê",
    "hình học",
    "đại số",
    "ma trận",
    "định thức",
    "hệ phương trình",
    "đa thức"

];


function isMathRequest(message) {

    const text = normalizeText(message)
        .toLowerCase();

    if (!text) {
        return false;
    }

    const hasKeyword = MATH_KEYWORDS.some(
        keyword => text.includes(keyword)
    );

    const hasExpression =
        /[0-9]\s*[\+\-*/^=]\s*[0-9]/.test(text) ||
        /\b[xy]\s*[\+\-=<>]/i.test(text) ||
        /\bsolve\b|\bcalculate\b|\bintegral\b|\bderivative\b/i.test(text);

    return hasKeyword || hasExpression;

}


function analyzeRequest(message, mode = "auto") {

    const normalizedMode = normalizeMode(mode);

    const math = isMathRequest(message);

    return {

        message,

        mode: normalizedMode,

        isMath: math,

        isMultiDomain: false,

        primaryTask:
            normalizedMode === "auto"
                ? math
                    ? "mathematics"
                    : "general"
                : normalizedMode,

        timestamp: Date.now()

    };

}


/* =========================================================
   13. TASK ROUTING
========================================================= */

async function routeRequest(
    message,
    mode = "auto"
) {

    const selectedMode = normalizeMode(mode);

    const analyzeTasks = getModuleFunction(
        router,
        ["analyzeTasks", "routeRequest"]
    );

    if (!analyzeTasks) {

        const fallback = analyzeRequest(
            message,
            selectedMode
        );

        return {

            ...fallback,

            tasks: [fallback.primaryTask],

            totalTasks: 1,

            confidence: 0.3,

            routingMode: "fallback",

            status: "fallback"

        };

    }

    const result = await safeAsyncCall(

        () => analyzeTasks(
            message,
            selectedMode
        ),

        null,

        "router",

        CONFIG.routingTimeout

    );

    if (
        !result ||
        typeof result !== "object"
    ) {

        const fallback = analyzeRequest(
            message,
            selectedMode
        );

        return {

            ...fallback,

            tasks: [fallback.primaryTask],

            totalTasks: 1,

            confidence: 0.2,

            routingMode: "fallback",

            status: "fallback"

        };

    }

    const tasks = limitArray(
        result.tasks,
        CONFIG.maxReasoningTasks
    );

    return {

        ...result,

        primaryTask:
            result.primaryTask ||
            analyzeRequest(
                message,
                selectedMode
            ).primaryTask,

        tasks,

        totalTasks: tasks.length,

        isMultiDomain:
            Boolean(result.isMultiDomain),

        selectedMode,

        status: result.status || "completed"

    };

}


/* =========================================================
   14. MEMORY RETRIEVAL
========================================================= */

async function retrieveMemory(
    message,
    conversationId = null,
    options = {}
) {

    if (
        !CONFIG.features.memory ||
        !memory
    ) {

        return [];

    }

    const retrieve = getModuleFunction(
        memory,
        [
            "retrieveMemory",
            "getRelevantMemory",
            "searchMemory"
        ]
    );

    if (!retrieve) {
        return [];
    }

    const result = await safeAsyncCall(

        () => retrieve(
            message,
            conversationId,
            options
        ),

        [],

        "memory",

        CONFIG.memoryTimeout

    );

    if (result === null) {

        statistics.memoryFailures++;

        return [];

    }

    statistics.memoryOperations++;

    return result;

}


/* =========================================================
   15. MEMORY WRITING
========================================================= */

async function saveMessage(
    conversationId,
    role,
    content,
    metadata = {}
) {

    if (!memory) {
        return false;
    }

    const addMessage = getModuleFunction(
        memory,
        [
            "addMessage",
            "saveMessage",
            "storeMessage"
        ]
    );

    if (!addMessage) {
        return false;
    }

    const result = await safeAsyncCall(

        () => addMessage(
            conversationId,
            role,
            content,
            metadata
        ),

        false,

        "memory",

        CONFIG.memoryTimeout

    );

    return result !== false && result !== null;

}


/* =========================================================
   16. KNOWLEDGE RETRIEVAL
========================================================= */

async function retrieveKnowledge(
    message,
    options = {}
) {

    if (
        !CONFIG.features.knowledge ||
        !knowledge
    ) {

        return [];

    }

    const search = getModuleFunction(
        knowledge,
        [
            "searchKnowledge",
            "retrieveKnowledge"
        ]
    );

    if (!search) {
        return [];
    }

    const result = await safeAsyncCall(

        () => search(
            message,
            {
                ...options,
                limit: CONFIG.maxKnowledgeResults
            }
        ),

        [],

        "knowledge",

        CONFIG.knowledgeTimeout

    );

    if (result === null) {

        statistics.knowledgeFailures++;

        return [];

    }

    statistics.knowledgeOperations++;

    if (Array.isArray(result)) {

        return result.slice(
            0,
            CONFIG.maxKnowledgeResults
        );

    }

    return result;

}


/* =========================================================
   17. REASONING ENGINE
========================================================= */

async function processReasoning(
    message,
    routing = {}
) {

    if (
        !CONFIG.features.reasoning ||
        !reasoning
    ) {

        return null;

    }

    const buildPlan = getModuleFunction(
        reasoning,
        [
            "buildReasoningPlan",
            "analyzeReasoning"
        ]
    );

    if (!buildPlan) {
        return null;
    }

    const tasks = limitArray(
        routing.tasks,
        CONFIG.maxReasoningTasks
    );

    const input = {

        message,

        primaryTask:
            routing.primaryTask || "general",

        tasks,

        isMultiDomain:
            Boolean(routing.isMultiDomain)

    };

    const plan = await safeAsyncCall(

        () => buildPlan(input),

        null,

        "reasoning",

        CONFIG.reasoningTimeout

    );

    if (!plan) {

        statistics.reasoningFailures++;

        return null;

    }

    const validatePlan = getModuleFunction(
        reasoning,
        ["validateReasoningPlan"]
    );

    if (validatePlan) {

        const validation = await safeAsyncCall(

            () => validatePlan(plan),

            null,

            "reasoning-validation",

            CONFIG.reasoningTimeout

        );

        if (
            validation &&
            validation.valid === false
        ) {

            plan.validationWarning =
                validation.error ||
                "Reasoning plan validation failed.";

        }

        plan.validation = validation || null;

    }

    if (Array.isArray(plan.tasks)) {

        plan.tasks = plan.tasks.slice(
            0,
            CONFIG.maxReasoningTasks
        );

    }

    statistics.reasoningOperations++;

    return plan;

}


/* =========================================================
   18. EXECUTION PLAN
========================================================= */

function createExecutionPlan({

    routing = {},

    memoryContext = [],

    knowledgeContext = [],

    reasoningContext = null

} = {}) {

    const steps = [];

    function addStep(id, name, status = "completed") {

        if (
            steps.length >=
            CONFIG.maxExecutionSteps
        ) {

            return false;

        }

        steps.push({

            id,

            name,

            status

        });

        return true;

    }

    addStep(
        "input",
        "Input validation"
    );

    addStep(
        "routing",
        "Task routing",
        routing.status || "completed"
    );

    if (
        Array.isArray(memoryContext) &&
        memoryContext.length > 0
    ) {

        addStep(
            "memory",
            "Memory retrieval"
        );

    }

    if (
        Array.isArray(knowledgeContext) &&
        knowledgeContext.length > 0
    ) {

        addStep(
            "knowledge",
            "Knowledge retrieval"
        );

    }

    if (reasoningContext) {

        addStep(
            "reasoning",
            "Reasoning planning"
        );

        const reasoningTasks = Array.isArray(
            reasoningContext.tasks
        )
            ? reasoningContext.tasks
            : [];

        for (const task of reasoningTasks) {

            if (
                steps.length >=
                CONFIG.maxExecutionSteps
            ) {

                break;

            }

            const name =
                typeof task === "string"
                    ? task
                    : task.name ||
                      task.description ||
                      "Reasoning task";

            addStep(
                createId("step"),
                String(name).slice(0, 500),
                "pending"
            );

        }

    }

    return {

        steps,

        totalSteps: steps.length,

        createdAt: Date.now()

    };

}


/* =========================================================
   19. MATHEMATICS ENGINE
========================================================= */

function getMathSolver() {

    if (!mathIntegration) {
        return null;
    }

    if (
        typeof mathIntegration.solveMath === "function"
    ) {

        return {

            name: "solveMath",

            fn: mathIntegration.solveMath

        };

    }

    if (
        typeof mathIntegration.solveMathQuestion === "function"
    ) {

        return {

            name: "solveMathQuestion",

            fn: mathIntegration.solveMathQuestion

        };

    }

    return null;

}


async function solveMath(
    message,
    options = {}
) {

    if (!CONFIG.features.mathematics) {

        return {

            success: false,

            available: false,

            error: "Mathematics feature is disabled."

        };

    }

    const solver = getMathSolver();

    if (!solver) {

        return {

            success: false,

            available: false,

            error:
                "Mathematics solver is not connected."

        };

    }

    statistics.mathOperations++;

    const result = await safeAsyncCall(

        () => solver.fn(
            message,
            options
        ),

        null,

        "mathIntegration",

        CONFIG.mathTimeout

    );

    if (
        result === null ||
        result === undefined
    ) {

        statistics.mathFailures++;

        return {

            success: false,

            available: true,

            error:
                "Mathematics solver returned no result."

        };

    }

    if (
        typeof result === "object" &&
        !Array.isArray(result)
    ) {

        return {

            ...result,

            success:
                result.success !== undefined
                    ? Boolean(result.success)
                    : true,

            available: true,

            solver: solver.name

        };

    }

    return {

        success: true,

        available: true,

        result,

        solver: solver.name

    };

}


/* =========================================================
   20. MATHEMATICS RESPONSE FORMATTER
========================================================= */

function formatMathResponse(result) {

    if (!result) {

        return "Không nhận được kết quả từ bộ giải toán.";

    }

    if (typeof result === "string") {
        return result;
    }

    if (
        result.success === false &&
        result.error
    ) {

        return (

            "Bộ giải toán chưa thể xử lý yêu cầu.\n\n" +

            String(result.error)

        );

    }

    const sections = [];

    if (result.answer !== undefined) {

        sections.push(
            "KẾT QUẢ:\n" +
            safeString(result.answer)
        );

    }

    if (result.solution !== undefined) {

        sections.push(
            "LỜI GIẢI:\n" +
            safeString(result.solution)
        );

    }

    if (result.steps !== undefined) {

        sections.push(
            "CÁC BƯỚC:\n" +
            safeSerialize(result.steps)
        );

    }

    if (result.explanation !== undefined) {

        sections.push(
            "GIẢI THÍCH:\n" +
            safeString(result.explanation)
        );

    }

    if (result.result !== undefined) {

        sections.push(
            "DỮ LIỆU KẾT QUẢ:\n" +
            safeSerialize(result.result)
        );

    }

    if (sections.length === 0) {

        return safeSerialize(result);

    }

    return sections.join("\n\n").slice(
        0,
        CONFIG.maxResponseLength
    );

}


/* =========================================================
   21. OFFLINE RESPONSE
========================================================= */

function createOfflineResponse({

    message,

    routing,

    memoryContext,

    knowledgeContext,

    reasoningContext,

    executionPlan,

    mathResult

}) {

    if (mathResult) {

        return formatMathResponse(mathResult);

    }

    const task =
        routing.primaryTask || "general";

    const sections = [];

    sections.push(
        "AI UNIVERSE ĐÃ TIẾP NHẬN YÊU CẦU."
    );

    sections.push(
        `Lĩnh vực xử lý: ${task}`
    );

    sections.push(
        `Chế độ: ${routing.selectedMode || "auto"}`
    );

    if (routing.isMultiDomain) {

        sections.push(
            "Hệ thống nhận diện yêu cầu thuộc nhiều lĩnh vực."
        );

    }

    if (
        Array.isArray(memoryContext) &&
        memoryContext.length > 0
    ) {

        sections.push(
            `Bộ nhớ truy xuất được ${memoryContext.length} mục liên quan.`
        );

    }

    if (
        Array.isArray(knowledgeContext) &&
        knowledgeContext.length > 0
    ) {

        sections.push(
            `Kho tri thức tìm thấy ${knowledgeContext.length} kết quả.`
        );

    }

    if (reasoningContext) {

        sections.push(
            "Bộ lập kế hoạch suy luận đã tạo được kế hoạch xử lý."
        );

    }

    if (executionPlan) {

        sections.push(
            `Kế hoạch xử lý gồm ${executionPlan.totalSteps} bước.`
        );

    }

    sections.push(

        "Lưu ý: Bộ não điều phối và các module nội bộ đang hoạt động, nhưng hiện chưa kết nối mô hình ngôn ngữ AI bên ngoài. Vì vậy, hệ thống chưa thể tự tạo câu trả lời chuyên sâu như ChatGPT hoặc Claude."

    );

    sections.push(

        "Nội dung yêu cầu:\n" +
        message.slice(0, 5000)

    );

    return sections.join("\n\n").slice(
        0,
        CONFIG.maxResponseLength
    );

}


/* =========================================================
   22. RESPONSE VALIDATION
========================================================= */

function validateResponse(response) {

    if (
        response === null ||
        response === undefined
    ) {

        return {

            valid: false,

            response: "Không tạo được phản hồi."

        };

    }

    let normalized;

    if (typeof response === "string") {

        normalized = response;

    } else {

        normalized = safeSerialize(response);

    }

    normalized = String(normalized).trim();

    if (!normalized) {

        return {

            valid: false,

            response: "Phản hồi rỗng."

        };

    }

    if (
        normalized.length >
        CONFIG.maxResponseLength
    ) {

        normalized = normalized.slice(
            0,
            CONFIG.maxResponseLength
        );

    }

    return {

        valid: true,

        response: normalized

    };

}


/* =========================================================
   23. REQUEST OPTIONS
========================================================= */

function normalizeOptions(options) {

    if (
        !options ||
        typeof options !== "object" ||
        Array.isArray(options)
    ) {

        return {};

    }

    return options;

}


/* =========================================================
   24. MAIN REQUEST PROCESSOR
========================================================= */

async function processRequest({

    message,

    mode = "auto",

    conversationId = null,

    options = {}

} = {}) {

    const startedAt = Date.now();

    const requestId = createId("request");

    const validation = validateInput(message);

    if (!validation.valid) {

        statistics.invalidRequests++;

        statistics.totalRequests++;

        statistics.failedRequests++;

        statistics.lastFailedRequest = Date.now();

        return {

            success: false,

            requestId,

            error: validation.error,

            version: VERSION,

            timestamp: Date.now()

        };

    }

    const input = validation.message;

    const selectedMode = normalizeMode(mode);

    const safeOptions = normalizeOptions(options);

    const currentConversationId =
        normalizeConversationId(conversationId) ||
        createId("conversation");

    CORE.lastRequestAt = Date.now();

    CORE.lastRequestId = requestId;

    CORE.activeRequests++;

    statistics.lastRequestId = requestId;

    statistics.lastRequestMode = selectedMode;

    let requestType = "general";

    try {

        /* ---------------------------------------------
           A. SAVE USER MESSAGE
        --------------------------------------------- */

        await saveMessage(

            currentConversationId,

            "user",

            input,

            {
                requestId,
                mode: selectedMode
            }

        );


        /* ---------------------------------------------
           B. ROUTING
        --------------------------------------------- */

        const routing = await routeRequest(
            input,
            selectedMode
        );

        if (routing.isMultiDomain) {

            statistics.multiDomainRequests++;

        }


        /* ---------------------------------------------
           C. MEMORY
        --------------------------------------------- */

        const memoryContext =
            await retrieveMemory(

                input,

                currentConversationId,

                safeOptions

            );


        /* ---------------------------------------------
           D. KNOWLEDGE
        --------------------------------------------- */

        const knowledgeContext =
            await retrieveKnowledge(

                input,

                safeOptions

            );


        /* ---------------------------------------------
           E. REASONING
        --------------------------------------------- */

        const reasoningContext =
            await processReasoning(

                input,

                routing

            );


        /* ---------------------------------------------
           F. EXECUTION PLAN
        --------------------------------------------- */

        const executionPlan =
            createExecutionPlan({

                routing,

                memoryContext,

                knowledgeContext,

                reasoningContext

            });


        /* ---------------------------------------------
           G. MATHEMATICS
        --------------------------------------------- */

        let mathResult = null;

        const shouldSolveMath =

            selectedMode === "math" ||

            (
                selectedMode === "auto" &&
                isMathRequest(input)
            ) ||

            routing.primaryTask === "mathematics" ||

            routing.primaryTask === "math";

        if (
            shouldSolveMath &&
            CONFIG.features.mathematics
        ) {

            requestType = "math";

            statistics.lastRequestType = "math";

            mathResult = await solveMath(

                input,

                {

                    ...safeOptions,

                    conversationId:
                        currentConversationId,

                    requestId

                }

            );

        } else {

            statistics.lastRequestType = "general";

        }


        /* ---------------------------------------------
           H. RESPONSE
        --------------------------------------------- */

        const rawResponse =
            createOfflineResponse({

                message: input,

                routing,

                memoryContext,

                knowledgeContext,

                reasoningContext,

                executionPlan,

                mathResult:
                    mathResult &&
                    mathResult.available
                        ? mathResult
                        : null

            });

        const responseValidation =
            validateResponse(rawResponse);

        if (!responseValidation.valid) {

            throw new Error(
                "Response validation failed."
            );

        }

        const response =
            responseValidation.response;


        /* ---------------------------------------------
           I. SAVE ASSISTANT MESSAGE
        --------------------------------------------- */

        await saveMessage(

            currentConversationId,

            "assistant",

            response,

            {

                requestId,

                mode: selectedMode,

                success: true

            }

        );


        /* ---------------------------------------------
           J. STATISTICS
        --------------------------------------------- */

        const duration =
            Date.now() - startedAt;

        updateStatistics(

            duration,

            true,

            requestType

        );


        /* ---------------------------------------------
           K. RETURN
        --------------------------------------------- */

        return {

            success: true,

            requestId,

            conversationId:
                currentConversationId,

            version: VERSION,

            mode: selectedMode,

            message: input,

            response,

            analysis: {

                routing,

                memory: memoryContext,

                knowledge: knowledgeContext,

                reasoning: reasoningContext,

                executionPlan,

                mathematics: mathResult

            },

            system: {

                providerConnected:
                    CORE.providerConnected,

                mathConnected:
                    CORE.mathConnected,

                status:
                    CORE.status

            },

            performance: {

                processingTime: duration,

                timestamp: Date.now()

            }

        };

    } catch (error) {

        const duration =
            Date.now() - startedAt;

        const errorMessage =
            recordError(error, "request");

        updateStatistics(

            duration,

            false,

            requestType

        );

        const errorResponse = {

            success: false,

            requestId,

            conversationId:
                currentConversationId,

            version: VERSION,

            error: errorMessage,

            performance: {

                processingTime: duration,

                timestamp: Date.now()

            }

        };

        console.error(
            "[BRAIN] Request failed:",
            errorMessage
        );

        return errorResponse;

    } finally {

        CORE.activeRequests = Math.max(
            0,
            CORE.activeRequests - 1
        );

    }

}


/* =========================================================
   25. FEEDBACK MANAGEMENT
========================================================= */

async function submitFeedback({

    requestId = null,

    conversationId = null,

    rating = null,

    feedback = "",

    metadata = {}

} = {}) {

    if (
        !CONFIG.features.feedback ||
        !learning
    ) {

        return {

            success: false,

            error: "Learning module unavailable."

        };

    }

    const submit = getModuleFunction(

        learning,

        [
            "submitFeedback",
            "addFeedback",
            "recordFeedback"
        ]

    );

    if (!submit) {

        return {

            success: false,

            error: "Feedback function unavailable."

        };

    }

    const normalizedFeedback =
        String(feedback || "").slice(
            0,
            CONFIG.maxFeedbackLength
        );

    const result = await safeAsyncCall(

        () => submit({

            requestId,

            conversationId,

            rating,

            feedback: normalizedFeedback,

            metadata,

            timestamp: Date.now()

        }),

        null,

        "learning",

        CONFIG.learningTimeout

    );

    statistics.feedbackOperations++;

    return {

        success: result !== null,

        result

    };

}


/* =========================================================
   26. LEARNING MANAGEMENT
========================================================= */

async function submitLearning(data = {}) {

    if (!learning) {

        return {

            success: false,

            error: "Learning module unavailable."

        };

    }

    const submit = getModuleFunction(

        learning,

        [
            "submitLearning",
            "addLearning",
            "learn"
        ]

    );

    if (!submit) {

        return {

            success: false,

            error: "Learning function unavailable."

        };

    }

    const result = await safeAsyncCall(

        () => submit(data),

        null,

        "learning",

        CONFIG.learningTimeout

    );

    statistics.learningOperations++;

    return {

        success: result !== null,

        result

    };

}


async function reviewLearning(options = {}) {

    if (!learning) {

        return {

            success: false,

            error: "Learning module unavailable."

        };

    }

    const review = getModuleFunction(

        learning,

        [
            "reviewLearning",
            "getLearning",
            "review"
        ]

    );

    if (!review) {

        return {

            success: false,

            error: "Learning review function unavailable."

        };

    }

    const result = await safeAsyncCall(

        () => review(options),

        null,

        "learning",

        CONFIG.learningTimeout

    );

    return {

        success: result !== null,

        result

    };

}


/* =========================================================
   27. MODULE HEALTH DIAGNOSTICS
========================================================= */

function getModuleHealth() {

    const modules = refreshModuleHealth();

    const totalModules =
        Object.keys(modules).length;

    const loadedModules =
        Object.values(modules).filter(
            item => item.loaded
        ).length;

    const availableModules =
        Object.values(modules).filter(
            item => item.available
        ).length;

    return {

        version: VERSION,

        status: CORE.status,

        initialized: CORE.initialized,

        totalModules,

        loadedModules,

        availableModules,

        unavailableModules:
            totalModules - availableModules,

        activeRequests:
            CORE.activeRequests,

        modules,

        timestamp: Date.now()

    };

}


/* =========================================================
   28. CORE STATUS
========================================================= */

function getCoreStatus() {

    const health = getModuleHealth();

    return {

        name: "AI UNIVERSE CENTRAL BRAIN",

        version: VERSION,

        status: CORE.status,

        initialized: CORE.initialized,

        providerConnected:
            CORE.providerConnected,

        mathConnected:
            CORE.mathConnected,

        capabilities,

        modules: health.modules,

        uptime:
            Date.now() - CORE.startedAt,

        activeRequests:
            CORE.activeRequests,

        lastRequestAt:
            CORE.lastRequestAt,

        lastRequestId:
            CORE.lastRequestId,

        lastError:
            CORE.lastError,

        timestamp: Date.now()

    };

}


/* =========================================================
   29. STATISTICS ACCESS
========================================================= */

function getCoreStatistics() {

    return {

        ...statistics,

        activeRequests:
            CORE.activeRequests,

        uptime:
            Date.now() - CORE.startedAt,

        successRate:
            statistics.totalRequests > 0
                ? (
                    statistics.successfulRequests /
                    statistics.totalRequests
                ) * 100
                : 0,

        failureRate:
            statistics.totalRequests > 0
                ? (
                    statistics.failedRequests /
                    statistics.totalRequests
                ) * 100
                : 0,

        timestamp: Date.now()

    };

}


/* =========================================================
   30. CONFIGURATION ACCESS
========================================================= */

function getCoreConfiguration() {

    return {

        ...CONFIG,

        features: {
            ...CONFIG.features
        },

        capabilities

    };

}


/* =========================================================
   31. PUBLIC ANALYSIS API
========================================================= */

async function analyzeRequestFull({

    message,

    mode = "auto"

} = {}) {

    const validation = validateInput(message);

    if (!validation.valid) {

        return {

            success: false,

            error: validation.error

        };

    }

    const routing = await routeRequest(

        validation.message,

        mode

    );

    const reasoningContext =
        await processReasoning(

            validation.message,

            routing

        );

    return {

        success: true,

        message: validation.message,

        routing,

        reasoning: reasoningContext,

        timestamp: Date.now()

    };

}


/* =========================================================
   32. RUNTIME DIAGNOSTICS
========================================================= */

function getRuntimeDiagnostics() {

    const health = getModuleHealth();

    return {

        version: VERSION,

        status: CORE.status,

        uptime:
            Date.now() - CORE.startedAt,

        activeRequests:
            CORE.activeRequests,

        providerConnected:
            CORE.providerConnected,

        mathConnected:
            CORE.mathConnected,

        modules: health.modules,

        statistics: getCoreStatistics(),

        recentErrors: getRecentErrors(10),

        timestamp: Date.now()

    };

}


/* =========================================================
   33. INITIALIZATION
========================================================= */

refreshModuleHealth();

console.log(
    `[AI UNIVERSE] CENTRAL BRAIN ${VERSION} initialized.`
);


/* =========================================================
   34. EXPORTS
========================================================= */

module.exports = {

    VERSION,

    CONFIG,

    capabilities,

    processRequest,

    getCoreStatus,

    getCoreStatistics,

    getCoreConfiguration,

    getModuleHealth,

    getRuntimeDiagnostics,

    getRecentErrors,

    clearErrors,

    submitFeedback,

    submitLearning,

    reviewLearning,

    isMathRequest,

    analyzeRequest,

    analyzeRequestFull,

    retrieveMemory,

    retrieveKnowledge,

    processReasoning,

    routeRequest,

    solveMath,

    createExecutionPlan,

    validateInput,

    validateResponse,

    normalizeMode,

    safeSerialize,

    withTimeout

};