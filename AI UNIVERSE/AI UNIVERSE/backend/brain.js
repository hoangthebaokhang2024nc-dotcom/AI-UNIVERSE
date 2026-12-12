"use strict";

/* =========================================================
   AI UNIVERSE
   CENTRAL BRAIN MAX
   Version 5.0.0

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
   - Parallel module execution
   - Cached module function resolution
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

const VERSION = "5.0.0";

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

    maxConcurrentRequests: 64,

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

const MODULE_FUNCTION_CACHE = new WeakMap();

function getModuleFunction(moduleObject, names) {

    if (!moduleObject || typeof moduleObject !== "object") {
        return null;
    }

    const cacheKey = Array.isArray(names)
        ? names.join("|")
        : String(names || "");

    let moduleCache = MODULE_FUNCTION_CACHE.get(moduleObject);

    if (!moduleCache) {
        moduleCache = new Map();
        MODULE_FUNCTION_CACHE.set(moduleObject, moduleCache);
    }

    if (moduleCache.has(cacheKey)) {
        return moduleCache.get(cacheKey);
    }

    let resolved = null;

    for (const name of names) {
        if (typeof moduleObject[name] === "function") {
            resolved = moduleObject[name];
            break;
        }
    }

    moduleCache.set(cacheKey, resolved);
    return resolved;

}/* =========================================================
   10. MODULE HEALTH
========================================================= */

function moduleHasFunction(moduleObject, names) {

    return Boolean(
        getModuleFunction(moduleObject, names)
    );

}


function refreshModuleHealth() {

    const modules = {

        router,

        memory,

        knowledge,

        reasoning,

        learning,

        mathIntegration

    };

    const health = {};

    for (const [name, moduleObject] of Object.entries(modules)) {

        health[name] = {

            loaded: Boolean(moduleObject),

            available: Boolean(moduleObject),

            functions: moduleObject
                ? Object.keys(moduleObject).filter(
                    key => typeof moduleObject[key] === "function"
                )
                : []

        };

    }

    CORE.modules = health;

    CORE.providerConnected = false;

    CORE.mathConnected = Boolean(
        mathIntegration &&
        (
            moduleHasFunction(mathIntegration, [
                "solve",
                "solveMath",
                "process",
                "calculate"
            ])
        )
    );

    return health;

}


/* =========================================================
   11. INPUT VALIDATION
========================================================= */

function validateInput(input) {

    if (!input || typeof input !== "object") {

        return {
            valid: false,
            error: "Input must be an object."
        };

    }

    const message = normalizeText(
        input.message ||
        input.text ||
        input.prompt
    );

    if (!message) {

        return {
            valid: false,
            error: "Message cannot be empty."
        };

    }

    if (message.length > CONFIG.maxMessageLength) {

        return {
            valid: false,
            error: "Message exceeds maximum length."
        };

    }

    const mode = normalizeMode(input.mode);

    const conversationId = normalizeConversationId(
        input.conversationId ||
        input.conversation_id ||
        input.sessionId
    );

    return {

        valid: true,

        data: {

            message,

            mode,

            conversationId,

            userId: input.userId || input.user_id || null,

            history: limitArray(
                input.history,
                CONFIG.maxHistory
            ),

            metadata:
                input.metadata &&
                typeof input.metadata === "object"
                    ? input.metadata
                    : {}

        }

    };

}


/* =========================================================
   12. MATH REQUEST DETECTION
========================================================= */

const MATH_KEYWORDS = Object.freeze([

    "toán",
    "giải phương trình",
    "tính đạo hàm",
    "nguyên hàm",
    "tích phân",
    "giới hạn",
    "lượng giác",
    "xác suất",
    "thống kê",
    "vectơ",
    "vector",
    "tọa độ",
    "hình học",
    "đại số",
    "logarit",
    "log",
    "sin",
    "cos",
    "tan",
    "cot",
    "đạo hàm",
    "phương trình",
    "bất phương trình",
    "hệ phương trình",
    "tính diện tích",
    "tính thể tích",
    "tính chu vi"

]);


function isMathRequest(message) {

    const text = normalizeText(message).toLowerCase();

    if (!text) {
        return false;
    }

    if (
        MATH_KEYWORDS.some(keyword =>
            text.includes(keyword)
        )
    ) {

        return true;

    }

    const patterns = [

        /\d+\s*[\+\-\*\/\^=]\s*\d+/,

        /\bsolve\b/i,

        /\bcalculate\b/i,

        /\bdifferentiate\b/i,

        /\bintegrate\b/i,

        /\blimit\b/i,

        /[a-z]\s*[\+\-\*\/]\s*[a-z]/i,

        /[a-z]\s*\^\s*\d+/i,

        /\b[a-z]\s*=\s*[-+]?\d+/i

    ];

    return patterns.some(pattern => pattern.test(text));

}


/* =========================================================
   13. REQUEST ANALYSIS
========================================================= */

function analyzeRequest(input) {

    const message = normalizeText(
        input.message
    );

    const lower = message.toLowerCase();

    const math = isMathRequest(message);

    const writingKeywords = [

        "viết",
        "sáng tác",
        "bài văn",
        "đoạn văn",
        "nghị luận",
        "phân tích tác phẩm",
        "kể chuyện",
        "viết truyện",
        "làm thơ"

    ];

    const codingKeywords = [

        "code",
        "javascript",
        "html",
        "css",
        "python",
        "lập trình",
        "debug",
        "lỗi code",
        "function",
        "api",
        "backend",
        "frontend"

    ];

    const knowledgeKeywords = [

        "là gì",
        "giải thích",
        "tìm hiểu",
        "khái niệm",
        "nguyên nhân",
        "hậu quả",
        "lịch sử",
        "kiến thức",
        "định nghĩa"

    ];

    const writing = writingKeywords.some(
        keyword => lower.includes(keyword)
    );

    const coding = codingKeywords.some(
        keyword => lower.includes(keyword)
    );

    const knowledgeRequest = knowledgeKeywords.some(
        keyword => lower.includes(keyword)
    );

    const domains = [];

    if (math) domains.push("mathematics");

    if (writing) domains.push("writing");

    if (coding) domains.push("coding");

    if (knowledgeRequest) domains.push("knowledge");

    if (domains.length === 0) {
        domains.push("general");
    }

    return {

        message,

        math,

        writing,

        coding,

        knowledge: knowledgeRequest,

        domains,

        multiDomain: domains.length > 1,

        complexity:
            message.length > 3000
                ? "high"
                : message.length > 1000
                    ? "medium"
                    : "normal",

        timestamp: Date.now()

    };

}


/* =========================================================
   14. TASK ROUTING
========================================================= */

async function routeRequest(input, analysis) {

    if (!CONFIG.features.routing || !router) {

        return {

            primaryTask: analysis.math
                ? "mathematics"
                : "general",

            secondaryTasks: analysis.domains,

            confidence: 0.5,

            source: "fallback"

        };

    }

    const routeFunction = getModuleFunction(
        router,
        [
            "route",
            "routeRequest",
            "classify",
            "process",
            "analyze"
        ]
    );

    if (!routeFunction) {

        return {

            primaryTask: analysis.math
                ? "mathematics"
                : "general",

            secondaryTasks: analysis.domains,

            confidence: 0.5,

            source: "fallback"

        };

    }

    const result = await safeAsyncCall(

        () => routeFunction.call(router, {

            message: input.message,

            mode: input.mode,

            analysis

        }),

        null,

        "router",

        CONFIG.routingTimeout

    );

    if (!result || typeof result !== "object") {

        return {

            primaryTask: analysis.math
                ? "mathematics"
                : "general",

            secondaryTasks: analysis.domains,

            confidence: 0.5,

            source: "fallback"

        };

    }

    return {

        ...result,

        primaryTask:
            result.primaryTask ||
            result.primary ||
            result.task ||
            (analysis.math ? "mathematics" : "general"),

        secondaryTasks:
            result.secondaryTasks ||
            result.secondary ||
            analysis.domains,

        source: "router"

    };

}


/* =========================================================
   15. MEMORY RETRIEVAL
========================================================= */

async function retrieveMemory(input) {

    if (!CONFIG.features.memory || !memory) {
        return [];
    }

    const retrieveFunction = getModuleFunction(
        memory,
        [
            "retrieve",
            "search",
            "getRelevantMemory",
            "getContext",
            "recall"
        ]
    );

    if (!retrieveFunction) {
        return [];
    }

    statistics.memoryOperations++;

    const result = await safeAsyncCall(

        () => retrieveFunction.call(memory, {

            message: input.message,

            conversationId: input.conversationId,

            userId: input.userId,

            limit: 10

        }),

        [],

        "memory",

        CONFIG.memoryTimeout

    );

    if (result === null || result === undefined) {

        statistics.memoryFailures++;

        return [];

    }

    return result;

}


/* =========================================================
   16. MESSAGE STORAGE
========================================================= */

async function saveMessage(
    input,
    role = "user",
    response = null
) {

    if (!CONFIG.features.memory || !memory) {
        return false;
    }

    const saveFunction = getModuleFunction(
        memory,
        [
            "save",
            "add",
            "addMessage",
            "store",
            "remember"
        ]
    );

    if (!saveFunction) {
        return false;
    }

    const payload = {

        role,

        message:
            role === "assistant"
                ? normalizeText(response)
                : normalizeText(input.message),

        content:
            role === "assistant"
                ? normalizeText(response)
                : normalizeText(input.message),

        conversationId: input.conversationId,

        userId: input.userId,

        timestamp: Date.now()

    };

    return safeAsyncCall(

        () => saveFunction.call(memory, payload),

        false,

        "memory.save",

        CONFIG.memoryTimeout

    );

}


/* =========================================================
   17. KNOWLEDGE RETRIEVAL
========================================================= */

async function retrieveKnowledge(input, analysis) {

    if (!CONFIG.features.knowledge || !knowledge) {
        return [];
    }

    const searchFunction = getModuleFunction(
        knowledge,
        [
            "search",
            "retrieve",
            "query",
            "find",
            "getRelevantKnowledge"
        ]
    );

    if (!searchFunction) {
        return [];
    }

    statistics.knowledgeOperations++;

    const result = await safeAsyncCall(

        () => searchFunction.call(knowledge, {

            query: input.message,

            message: input.message,

            domains: analysis.domains,

            limit: CONFIG.maxKnowledgeResults

        }),

        [],

        "knowledge",

        CONFIG.knowledgeTimeout

    );

    if (result === null || result === undefined) {

        statistics.knowledgeFailures++;

        return [];

    }

    return result;

}


/* =========================================================
   18. REASONING PROCESSING
========================================================= */

async function processReasoning(
    input,
    analysis,
    memoryContext,
    knowledgeContext
) {

    if (!CONFIG.features.reasoning || !reasoning) {
        return null;
    }

    const reasoningFunction = getModuleFunction(
        reasoning,
        [
            "process",
            "reason",
            "analyze",
            "solve",
            "execute"
        ]
    );

    if (!reasoningFunction) {
        return null;
    }

    statistics.reasoningOperations++;

    const result = await safeAsyncCall(

        () => reasoningFunction.call(reasoning, {

            message: input.message,

            mode: input.mode,

            analysis,

            memory: memoryContext,

            knowledge: knowledgeContext,

            history: input.history

        }),

        null,

        "reasoning",

        CONFIG.reasoningTimeout

    );

    if (result === null || result === undefined) {

        statistics.reasoningFailures++;

        return null;

    }

    return result;

}


/* =========================================================
   19. EXECUTION PLAN
========================================================= */

function createExecutionPlan(
    input,
    analysis,
    routing
) {

    const tasks = [];

    const primary = String(
        routing.primaryTask || ""
    ).toLowerCase();

    if (
        analysis.math ||
        input.mode === "math" ||
        primary.includes("math")
    ) {

        tasks.push({

            name: "mathematics",

            enabled: CONFIG.features.mathematics,

            priority: 1

        });

    }

    if (CONFIG.features.memory) {

        tasks.push({

            name: "memory",

            enabled: true,

            priority: 2

        });

    }

    if (CONFIG.features.knowledge) {

        tasks.push({

            name: "knowledge",

            enabled: true,

            priority: 3

        });

    }

    if (CONFIG.features.reasoning) {

        tasks.push({

            name: "reasoning",

            enabled: true,

            priority: 4

        });

    }

    return {

        requestId: createId("plan"),

        tasks: tasks
            .filter(task => task.enabled)
            .sort((a, b) => a.priority - b.priority),

        createdAt: Date.now(),

        mode: input.mode,

        complexity: analysis.complexity,

        primaryTask: routing.primaryTask || "general"

    };

}


/* =========================================================
   20. MATH SOLVER RESOLUTION
========================================================= */

function getMathSolver() {

    if (!mathIntegration) {
        return null;
    }

    return getModuleFunction(
        mathIntegration,
        [
            "solve",
            "solveMath",
            "process",
            "calculate",
            "execute"
        ]
    );

}


/* =========================================================
   21. MATHEMATICS ENGINE
========================================================= */

async function solveMath(input, analysis) {

    const solver = getMathSolver();

    if (!solver) {
        return null;
    }

    statistics.mathOperations++;

    const result = await safeAsyncCall(

        () => solver.call(mathIntegration, {

            question: input.message,

            message: input.message,

            text: input.message,

            mode: "auto",

            analysis

        }),

        null,

        "mathematics",

        CONFIG.mathTimeout

    );

    if (result === null || result === undefined) {

        statistics.mathFailures++;

        return null;

    }

    return result;

}


/* =========================================================
   22. MATH RESPONSE FORMATTING
========================================================= */

function formatMathResponse(result) {

    if (result === null || result === undefined) {
        return "";
    }

    if (typeof result === "string") {
        return result;
    }

    if (typeof result === "number") {
        return String(result);
    }

    if (typeof result === "object") {

        const candidates = [

            result.answer,

            result.result,

            result.response,

            result.solution,

            result.output,

            result.explanation

        ];

        for (const candidate of candidates) {

            if (
                typeof candidate === "string" &&
                candidate.trim()
            ) {

                return candidate;

            }

            if (
                typeof candidate === "number"
            ) {

                return String(candidate);

            }

        }

        return safeSerialize(result);

    }

    return String(result);

}


/* =========================================================
   23. OFFLINE RESPONSE
========================================================= */

function createOfflineResponse(context) {

    const {

        input,

        analysis,

        routing,

        memoryContext,

        knowledgeContext,

        reasoningResult,

        mathResult

    } = context;

    const mathText = formatMathResponse(mathResult);

    if (mathText) {

        return mathText.slice(
            0,
            CONFIG.maxResponseLength
        );

    }

    if (
        reasoningResult &&
        typeof reasoningResult === "string"
    ) {

        return reasoningResult.slice(
            0,
            CONFIG.maxResponseLength
        );

    }

    if (
        reasoningResult &&
        typeof reasoningResult === "object"
    ) {

        const response =
            reasoningResult.response ||
            reasoningResult.answer ||
            reasoningResult.result ||
            reasoningResult.output;

        if (response) {

            return safeString(response).slice(
                0,
                CONFIG.maxResponseLength
            );

        }

    }

    if (
        knowledgeContext &&
        Array.isArray(knowledgeContext) &&
        knowledgeContext.length > 0
    ) {

        const first = knowledgeContext[0];

        const content =
            first.content ||
            first.text ||
            first.answer ||
            first.description;

        if (content) {

            return safeString(content).slice(
                0,
                CONFIG.maxResponseLength
            );

        }

    }

    const task = routing.primaryTask || "general";

    if (analysis.math) {

        return "Mình đã nhận diện đây là yêu cầu toán học, nhưng hiện chưa nhận được lời giải từ Math Solver. Hãy kiểm tra kết nối module mathIntegration.";

    }

    return [
        "AI UNIVERSE đã tiếp nhận yêu cầu.",
        `Nhiệm vụ: ${task}.`,
        `Chế độ: ${input.mode}.`,
        "Các module xử lý đã được điều phối.",
        "Hiện chưa có mô hình AI bên ngoài được kết nối để tạo câu trả lời chuyên sâu."
    ].join("\n");

}


/* =========================================================
   24. RESPONSE VALIDATION
========================================================= */

function validateResponse(response) {

    if (
        response === null ||
        response === undefined
    ) {

        return {

            valid: false,

            response: ""

        };

    }

    let text = safeString(response).trim();

    if (!text) {

        return {

            valid: false,

            response: ""

        };

    }

    if (text.length > CONFIG.maxResponseLength) {

        text = text.slice(
            0,
            CONFIG.maxResponseLength
        );

    }

    return {

        valid: true,

        response: text

    };

}


/* =========================================================
   25. PARALLEL MODULE EXECUTION
========================================================= */

async function executeParallelTasks(tasks) {

    const entries = Object.entries(tasks);

    const results = await Promise.all(

        entries.map(async ([name, task]) => {

            try {

                const result = await task();

                return {

                    name,

                    success: true,

                    result

                };

            } catch (error) {

                recordError(error, name);

                return {

                    name,

                    success: false,

                    result: null,

                    error: safeError(error)

                };

            }

        })

    );

    const output = {};

    for (const item of results) {

        output[item.name] = item.result;

    }

    return output;

}


/* =========================================================
   26. REQUEST CONCURRENCY
========================================================= */

function canAcceptRequest() {

    return (
        CORE.activeRequests <
        CONFIG.maxConcurrentRequests
    );

}


function createBusyResponse() {

    return {

        success: false,

        error: "AI UNIVERSE đang xử lý quá nhiều yêu cầu. Vui lòng thử lại sau.",

        status: "busy",

        version: VERSION,

        timestamp: Date.now()

    };

}


/* =========================================================
   27. MAIN REQUEST PROCESSOR
========================================================= */

async function processRequest(rawInput) {

    const startedAt = Date.now();

    const requestId = createId("request");

    if (!canAcceptRequest()) {

        return createBusyResponse();

    }

    CORE.activeRequests++;

    CORE.lastRequestAt = startedAt;

    CORE.lastRequestId = requestId;

    let requestType = "general";

    let success = false;

    try {

        const validation = validateInput(rawInput);

        if (!validation.valid) {

            statistics.invalidRequests++;

            throw new Error(validation.error);

        }

        const input = validation.data;

        requestType = isMathRequest(input.message)
            ? "math"
            : "general";

        const analysis = analyzeRequest(input);

        const routing = await routeRequest(
            input,
            analysis
        );

        const mathRequired = Boolean(

            input.mode === "math" ||

            (
                input.mode === "auto" &&
                analysis.math
            ) ||

            String(
                routing.primaryTask || ""
            ).toLowerCase().includes("math")

        );

        /*
         * Independent retrieval operations run concurrently.
         */

        const parallelTasks = {

            memory: () => retrieveMemory(input),

            knowledge: () => retrieveKnowledge(
                input,
                analysis
            )

        };

        const contexts = await executeParallelTasks(
            parallelTasks
        );

        const memoryContext = contexts.memory || [];

        const knowledgeContext = contexts.knowledge || [];

        /*
         * Reasoning and math can run concurrently after
         * routing and context retrieval.
         */

        const executionTasks = {

            reasoning: () => processReasoning(

                input,

                analysis,

                memoryContext,

                knowledgeContext

            )

        };

        if (mathRequired) {

            executionTasks.math = () => solveMath(
                input,
                analysis
            );

        }

        const executionResults = await executeParallelTasks(
            executionTasks
        );

        const reasoningResult =
            executionResults.reasoning || null;

        const mathResult =
            executionResults.math || null;

        const plan = createExecutionPlan(
            input,
            analysis,
            routing
        );

        const rawResponse = createOfflineResponse({

            input,

            analysis,

            routing,

            memoryContext,

            knowledgeContext,

            reasoningResult,

            mathResult

        });

        const responseValidation = validateResponse(
            rawResponse
        );

        if (!responseValidation.valid) {

            throw new Error(
                "Response validation failed."
            );

        }

        const response = responseValidation.response;

        /*
         * Save user and assistant messages independently.
         * Saving failure must not destroy a valid answer.
         */

        await Promise.all([

            saveMessage(input, "user"),

            saveMessage(input, "assistant", response)

        ]);

        const duration = Date.now() - startedAt;

        success = true;

        updateStatistics(
            duration,
            true,
            requestType
        );

        return {

            success: true,

            requestId,

            version: VERSION,

            response,

            mode: input.mode,

            task: routing.primaryTask || "general",

            analysis,

            routing,

            plan,

            contexts: {

                memory: memoryContext,

                knowledge: knowledgeContext

            },

            reasoning: reasoningResult,

            mathematics: mathResult,

            performance: {

                duration,

                completedAt: Date.now(),

                activeRequests: CORE.activeRequests

            },

            capabilities,

            timestamp: Date.now()

        };

    } catch (error) {

        const message = recordError(
            error,
            "processRequest"
        );

        const duration = Date.now() - startedAt;

        updateStatistics(
            duration,
            false,
            requestType
        );

        return {

            success: false,

            requestId,

            version: VERSION,

            error: message,

            response: "Đã xảy ra lỗi trong quá trình xử lý yêu cầu.",

            performance: {

                duration

            },

            timestamp: Date.now()

        };

    } finally {

        CORE.activeRequests = Math.max(
            0,
            CORE.activeRequests - 1
        );

    }

}


/* =========================================================
   28. FEEDBACK PROCESSING
========================================================= */

async function submitFeedback(input) {

    if (!CONFIG.features.feedback || !learning) {
        return false;
    }

    const feedback = normalizeText(
        input && (
            input.feedback ||
            input.message ||
            input.text
        )
    );

    if (!feedback) {
        return false;
    }

    if (feedback.length > CONFIG.maxFeedbackLength) {
        return false;
    }

    const feedbackFunction = getModuleFunction(
        learning,
        [
            "submitFeedback",
            "feedback",
            "addFeedback",
            "learnFromFeedback"
        ]
    );

    if (!feedbackFunction) {
        return false;
    }

    statistics.feedbackOperations++;

    return safeAsyncCall(

        () => feedbackFunction.call(learning, {

            ...input,

            feedback,

            timestamp: Date.now()

        }),

        false,

        "learning.feedback",

        CONFIG.learningTimeout

    );

}


/* =========================================================
   29. LEARNING SUBMISSION
========================================================= */

async function submitLearning(input) {

    if (!CONFIG.features.learning || !learning) {
        return false;
    }

    const learnFunction = getModuleFunction(
        learning,
        [
            "learn",
            "submit",
            "addKnowledge",
            "processLearning",
            "remember"
        ]
    );

    if (!learnFunction) {
        return false;
    }

    const payload = {

        ...input,

        timestamp: Date.now()

    };

    return safeAsyncCall(

        () => learnFunction.call(learning, payload),

        false,

        "learning.submit",

        CONFIG.learningTimeout

    );

}


/* =========================================================
   30. LEARNING REVIEW
========================================================= */

async function reviewLearning(input = {}) {

    if (!learning) {
        return null;
    }

    const reviewFunction = getModuleFunction(
        learning,
        [
            "review",
            "getLearning",
            "getStats",
            "diagnostics"
        ]
    );

    if (!reviewFunction) {
        return null;
    }

    return safeAsyncCall(

        () => reviewFunction.call(learning, input),

        null,

        "learning.review",

        CONFIG.learningTimeout

    );

}


/* =========================================================
   31. CORE INITIALIZATION
========================================================= */

function initialize() {

    if (CORE.initialized) {
        return getCoreStatus();
    }

    try {

        refreshModuleHealth();

        CORE.initialized = true;

        CORE.status = "ready";

        CORE.startedAt = Date.now();

        return getCoreStatus();

    } catch (error) {

        CORE.status = "degraded";

        recordError(
            error,
            "initialize"
        );

        return getCoreStatus();

    }

}


/* =========================================================
   32. CORE STATUS
========================================================= */

function getCoreStatus() {

    return {

        name: "AI UNIVERSE CENTRAL BRAIN",

        version: VERSION,

        status: CORE.status,

        initialized: CORE.initialized,

        uptime: Date.now() - CORE.startedAt,

        activeRequests: CORE.activeRequests,

        providerConnected: CORE.providerConnected,

        mathConnected: CORE.mathConnected,

        capabilities,

        modules: CORE.modules,

        timestamp: Date.now()

    };

}


/* =========================================================
   33. DIAGNOSTICS
========================================================= */

function getDiagnostics() {

    return {

        core: getCoreStatus(),

        statistics: {

            ...statistics

        },

        errors: getRecentErrors(20),

        configuration: {

            version: CONFIG.version,

            maxConcurrentRequests:
                CONFIG.maxConcurrentRequests,

            maxMessageLength:
                CONFIG.maxMessageLength,

            timeout: CONFIG.timeout

        },

        timestamp: Date.now()

    };

}


/* =========================================================
   34. PERFORMANCE REPORT
========================================================= */

function getPerformanceReport() {

    return {

        totalRequests: statistics.totalRequests,

        successfulRequests:
            statistics.successfulRequests,

        failedRequests:
            statistics.failedRequests,

        successRate:
            statistics.totalRequests > 0
                ? (
                    statistics.successfulRequests /
                    statistics.totalRequests
                ) * 100
                : 0,

        averageProcessingTime:
            statistics.averageProcessingTime,

        lastProcessingTime:
            statistics.lastProcessingTime,

        activeRequests:
            CORE.activeRequests,

        maxConcurrentRequests:
            CONFIG.maxConcurrentRequests,

        timestamp: Date.now()

    };

}


/* =========================================================
   35. MODULE HEALTH CHECK
========================================================= */

function checkModuleHealth() {

    const health = refreshModuleHealth();

    const loaded = Object.values(health).filter(
        item => item.loaded
    ).length;

    const total = Object.keys(health).length;

    return {

        healthy: loaded === total,

        loaded,

        total,

        modules: health,

        timestamp: Date.now()

    };

}


/* =========================================================
   36. CORE RESET
========================================================= */

function resetStatistics() {

    for (const key of Object.keys(statistics)) {

        statistics[key] = 0;

    }

    statistics.lastRequestId = null;

    statistics.lastRequestMode = null;

    statistics.lastRequestType = null;

    statistics.lastSuccessfulRequest = null;

    statistics.lastFailedRequest = null;

    statistics.lastTimeoutAt = null;

    return true;

}


/* =========================================================
   37. PUBLIC API
========================================================= */

initialize();

module.exports = {

    VERSION,

    CONFIG,

    capabilities,

    processRequest,

    analyzeRequest,

    routeRequest,

    retrieveMemory,

    saveMessage,

    retrieveKnowledge,

    processReasoning,

    createExecutionPlan,

    getMathSolver,

    solveMath,

    formatMathResponse,

    createOfflineResponse,

    validateResponse,

    submitFeedback,

    submitLearning,

    reviewLearning,

    initialize,

    getCoreStatus,

    getDiagnostics,

    getPerformanceReport,

    checkModuleHealth,

    refreshModuleHealth,

    getRecentErrors,

    clearErrors,

    resetStatistics,

    isMathRequest,

    validateInput

};