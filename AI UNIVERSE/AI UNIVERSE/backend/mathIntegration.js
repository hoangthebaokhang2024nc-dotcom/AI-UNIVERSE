"use strict";

/* =========================================================
   AI UNIVERSE
   MATH INTEGRATION MAX V2

   Generation: 2
   Version: 2.0.0

   ARCHITECTURE:

   1. Automatic Initialization
   2. Math Core Connection
   3. Math Solver Registration
   4. Question Validation
   5. Execution Orchestration
   6. Result Normalization
   7. Solution Planning
   8. Formula Search
   9. History Management
   10. Statistics
   11. Health Monitoring
   12. Compatibility Layer

   COMMONJS
========================================================= */


/* =========================================================
   1. CONFIGURATION
========================================================= */

const VERSION = "2.0.0";

const GENERATION = 2;

const CONFIG = Object.freeze({

    name: "AI UNIVERSE MATH INTEGRATION MAX",

    version: VERSION,

    generation: GENERATION,

    solverName: "math_solver_2",

    maxQuestionLength: 20000,

    maxHistoryRecords: 500,

    timeout: 30000,

    autoInitialize: true,

    strictVersionCheck: false,

    enableStatistics: true,

    enableHistory: true

});


/* =========================================================
   2. DEPENDENCIES
========================================================= */

const mathCore = require("./mathCore");

const mathSolver = require("./mathSolver");


/* =========================================================
   3. STATE
========================================================= */

const STATE = {

    initialized: false,

    initializing: false,

    connected: false,

    registered: false,

    initializationError: null,

    initializationAttempts: 0,

    totalRequests: 0,

    successfulRequests: 0,

    failedRequests: 0,

    totalExecutionTime: 0,

    averageExecutionTime: 0,

    lastRequestAt: null,

    lastSuccessAt: null,

    lastError: null,

    lastInitializationAt: null

};


/* =========================================================
   4. UTILITIES
========================================================= */

function now() {

    return new Date().toISOString();

}


function cleanText(value) {

    if (typeof value !== "string") {

        return "";

    }

    return value

        .normalize("NFC")

        .trim()

        .slice(
            0,
            CONFIG.maxQuestionLength
        );

}


function clone(value) {

    if (
        value === undefined ||
        value === null
    ) {

        return value;

    }

    try {

        return JSON.parse(
            JSON.stringify(value)
        );

    } catch {

        return value;

    }

}


function isObject(value) {

    return (

        value !== null &&

        typeof value === "object" &&

        !Array.isArray(value)

    );

}


function createError(
    message,
    details = {}
) {

    return {

        success: false,

        generation: GENERATION,

        engine: CONFIG.name,

        version: VERSION,

        error: message,

        answer: null,

        explanation: [],

        steps: [],

        verification: {

            verified: false,

            message:
                "Không thể xác minh kết quả."

        },

        ...details,

        timestamp: now()

    };

}


/* =========================================================
   5. DEPENDENCY VALIDATION
========================================================= */

function validateDependencies() {

    const errors = [];

    if (!mathCore) {

        errors.push(
            "Math Core không tồn tại."
        );

    } else {

        const requiredCoreMethods = [

            "registerSolver",

            "executeSolver",

            "getMathStatus",

            "buildSolutionPlan",

            "searchFormulas",

            "getMathHistory",

            "getMathRecord",

            "deleteMathRecord",

            "clearMathHistory",

            "saveMathHistory"

        ];

        for (const method of requiredCoreMethods) {

            if (
                typeof mathCore[method] !== "function"
            ) {

                errors.push(
                    `Math Core thiếu API: ${method}`
                );

            }

        }

    }


    if (!mathSolver) {

        errors.push(
            "Math Solver không tồn tại."
        );

    } else {

        const requiredSolverMethods = [

            "registerWithMathCore",

            "solveMathQuestion",

            "getSolverStatus"

        ];

        for (const method of requiredSolverMethods) {

            if (
                typeof mathSolver[method] !== "function"
            ) {

                errors.push(
                    `Math Solver thiếu API: ${method}`
                );

            }

        }

    }


    return {

        valid: errors.length === 0,

        errors

    };

}


/* =========================================================
   6. VERSION VALIDATION
========================================================= */

function validateVersions() {

    const coreVersion =
        mathCore.VERSION || "unknown";

    const solverVersion =
        mathSolver.VERSION || "unknown";

    const integrationVersion =
        VERSION;

    const result = {

        generation: GENERATION,

        integration: integrationVersion,

        mathCore: coreVersion,

        mathSolver: solverVersion,

        compatible: true,

        warnings: []

    };


    if (
        mathCore.GENERATION !== GENERATION
    ) {

        result.compatible = false;

        result.warnings.push(
            "Math Core không cùng Generation 2."
        );

    }


    if (
        mathSolver.GENERATION !==
        "GENERATION_2"
    ) {

        result.compatible = false;

        result.warnings.push(
            "Math Solver không cùng Generation 2."
        );

    }


    if (
        coreVersion !== VERSION
    ) {

        result.warnings.push(
            "Phiên bản Math Core khác Integration."
        );

    }


    if (
        solverVersion !== VERSION
    ) {

        result.warnings.push(
            "Phiên bản Math Solver khác Integration."
        );

    }


    if (
        CONFIG.strictVersionCheck &&
        !result.compatible
    ) {

        throw new Error(
            result.warnings.join(" ")
        );

    }


    return result;

}


/* =========================================================
   7. INITIALIZATION
========================================================= */

function initializeMathIntegration() {

    if (
        STATE.connected &&
        STATE.registered
    ) {

        return {

            success: true,

            alreadyInitialized: true,

            generation: GENERATION,

            version: VERSION

        };

    }


    if (STATE.initializing) {

        return {

            success: false,

            initializing: true,

            error:
                "Math Integration đang khởi tạo."

        };

    }


    STATE.initializing = true;

    STATE.initializationAttempts++;


    try {

        /*
           STEP 1:
           Kiểm tra API.
        */

        const dependencyCheck =
            validateDependencies();


        if (!dependencyCheck.valid) {

            throw new Error(

                dependencyCheck.errors.join("; ")

            );

        }


        /*
           STEP 2:
           Kiểm tra phiên bản.
        */

        const versionCheck =
            validateVersions();


        /*
           STEP 3:
           Đăng ký Solver với Core.
        */

        const registration =
            mathSolver.registerWithMathCore(
                mathCore
            );


        if (
            !registration ||
            registration.success !== true
        ) {

            throw new Error(

                registration?.error ||

                "Không thể đăng ký Math Solver."

            );

        }


        /*
           STEP 4:
           Xác nhận Solver đã có trong Registry.
        */

        if (
            typeof mathCore.hasSolver === "function" &&
            !mathCore.hasSolver(
                CONFIG.solverName
            )
        ) {

            throw new Error(
                "Solver chưa xuất hiện trong Math Core Registry."
            );

        }


        /*
           STEP 5:
           Hoàn tất kết nối.
        */

        STATE.initialized = true;

        STATE.connected = true;

        STATE.registered = true;

        STATE.initializationError = null;

        STATE.lastInitializationAt = now();


        return {

            success: true,

            initialized: true,

            connected: true,

            registered: true,

            generation: GENERATION,

            version: VERSION,

            solver: CONFIG.solverName,

            registration,

            versions: versionCheck,

            timestamp: now()

        };


    } catch (error) {

        /*
           Cho phép khởi tạo lại nếu thất bại.
        */

        STATE.initialized = false;

        STATE.connected = false;

        STATE.registered = false;

        STATE.initializationError =
            error.message;

        STATE.lastError =
            error.message;


        return {

            success: false,

            initialized: false,

            connected: false,

            registered: false,

            generation: GENERATION,

            version: VERSION,

            error: error.message,

            timestamp: now()

        };

    } finally {

        STATE.initializing = false;

    }

}


/* =========================================================
   8. QUESTION VALIDATION
========================================================= */

function validateQuestion(question) {

    if (typeof question !== "string") {

        return {

            valid: false,

            error:
                "Đề toán phải là văn bản."

        };

    }


    const text = cleanText(question);


    if (!text) {

        return {

            valid: false,

            error:
                "Đề toán không được để trống."

        };

    }


    if (
        question.length >
        CONFIG.maxQuestionLength
    ) {

        return {

            valid: false,

            error:
                "Đề toán vượt quá giới hạn."

        };

    }


    return {

        valid: true,

        question: text

    };

}


/* =========================================================
   9. RESULT NORMALIZATION
========================================================= */

function normalizeSolverResult(result) {

    if (!isObject(result)) {

        return {

            success: false,

            answer: null,

            explanation: [],

            steps: [],

            error:
                "Solver trả về kết quả không hợp lệ.",

            verification: {

                verified: false

            }

        };

    }


    const success =
        result.success === true;


    const explanation =

        Array.isArray(result.explanation)

            ? result.explanation

            : Array.isArray(result.steps)

                ? result.steps

                : [];


    const steps =

        Array.isArray(result.steps)

            ? result.steps

            : explanation;


    return {

        ...result,

        success,

        answer:

            result.answer ??

            result.formatted ??

            result.solution ??

            null,

        solutions:
            result.solutions ?? null,

        explanation,

        steps,

        classification:
            result.classification ?? null,

        type:
            result.type || "unknown",

        verification:

            isObject(result.verification)

                ? result.verification

                : {

                    verified: false,

                    message:
                        "Solver chưa cung cấp thông tin kiểm chứng."

                },

        error:

            success

                ? null

                : result.error ||

                  "Không thể giải bài toán."

    };

}


/* =========================================================
   10. REQUEST STATISTICS
========================================================= */

function updateStatistics(
    success,
    executionTime
) {

    STATE.totalRequests++;


    if (success) {

        STATE.successfulRequests++;

        STATE.lastSuccessAt = now();

    } else {

        STATE.failedRequests++;

    }


    STATE.totalExecutionTime +=
        executionTime;


    STATE.averageExecutionTime =

        STATE.totalExecutionTime /

        Math.max(
            1,
            STATE.totalRequests
        );

}


/* =========================================================
   11. SOLVE MATH
========================================================= */

async function solveMath(
    question,
    options = {}
) {

    const startedAt = Date.now();

    STATE.lastRequestAt = now();


    /*
       STEP 1:
       Validate input.
    */

    const validation =
        validateQuestion(question);


    if (!validation.valid) {

        updateStatistics(
            false,
            Date.now() - startedAt
        );

        STATE.lastError =
            validation.error;

        return createError(
            validation.error
        );

    }


    /*
       STEP 2:
       Ensure connection.
    */

    const initialization =
        initializeMathIntegration();


    if (!initialization.success) {

        updateStatistics(
            false,
            Date.now() - startedAt
        );

        STATE.lastError =
            initialization.error;

        return createError(

            "Math Integration chưa thể kết nối Math Solver.",

            {

                details:
                    initialization.error

            }

        );

    }


    try {

        /*
           STEP 3:
           Execute through Math Core.
        */

        const execution =
            await mathCore.executeSolver(

                CONFIG.solverName,

                validation.question,

                isObject(options)
                    ? options
                    : {}

            );


        if (!isObject(execution)) {

            throw new Error(
                "Math Core không trả về kết quả hợp lệ."
            );

        }


        /*
           STEP 4:
           Normalize result.
        */

        const normalized =
            normalizeSolverResult(
                execution.result
            );


        const success =

            execution.success === true &&

            normalized.success === true;


        const executionTime =
            Date.now() - startedAt;


        /*
           STEP 5:
           Construct final response.
        */

        const result = {

            success,

            generation: GENERATION,

            engine: CONFIG.name,

            version: VERSION,

            solver:

                execution.solver ||

                CONFIG.solverName,

            solverVersion:

                execution.solverVersion ||

                mathSolver.VERSION,

            category:

                execution.analysis?.category ||

                options.category ||

                "general",

            question:

                execution.question ||

                validation.question,

            result: normalized,

            answer: normalized.answer,

            explanation:
                normalized.explanation,

            steps:
                normalized.steps,

            verification:
                normalized.verification,

            solutions:
                normalized.solutions,

            classification:
                normalized.classification,

            error:
                success
                    ? null
                    : normalized.error,

            historyId:
                execution.historyId || null,

            executionTime,

            timestamp: now()

        };


        /*
           STEP 6:
           Statistics.
        */

        updateStatistics(
            success,
            executionTime
        );


        if (!success) {

            STATE.lastError =
                result.error;

        }


        /*
           IMPORTANT:
           Không lưu lịch sử lần thứ hai.

           Math Core đã tự lưu lịch sử
           trong executeSolver().
        */


        return result;


    } catch (error) {

        const executionTime =
            Date.now() - startedAt;


        updateStatistics(
            false,
            executionTime
        );


        STATE.lastError =
            error.message;


        return createError(

            error.message,

            {

                question:
                    validation.question,

                executionTime

            }

        );

    }

}


/* =========================================================
   12. QUICK SOLVE
========================================================= */

async function quickSolve(question) {

    const result =
        await solveMath(question);


    return {

        success: result.success,

        generation: GENERATION,

        version: VERSION,

        answer: result.answer,

        steps: result.steps,

        explanation: result.explanation,

        verification: result.verification,

        error: result.error,

        executionTime:
            result.executionTime,

        timestamp: result.timestamp

    };

}


/* =========================================================
   13. SOLUTION PLAN
========================================================= */

function buildMathPlan(
    question,
    options = {}
) {

    try {

        const validation =
            validateQuestion(question);


        if (!validation.valid) {

            return {

                success: false,

                error: validation.error

            };

        }


        const plan =
            mathCore.buildSolutionPlan(

                validation.question,

                options

            );


        return {

            ...plan,

            generation: GENERATION,

            version: VERSION

        };


    } catch (error) {

        return {

            success: false,

            error: error.message

        };

    }

}


/* =========================================================
   14. FORMULA SEARCH
========================================================= */

function searchMathFormulas(
    query,
    options = {}
) {

    try {

        if (
            typeof query !== "string" ||
            !query.trim()
        ) {

            return {

                success: false,

                query,

                results: [],

                error:
                    "Từ khóa tìm kiếm không hợp lệ."

            };

        }


        const results =
            mathCore.searchFormulas(
                query,
                options
            );


        return {

            success: true,

            generation: GENERATION,

            version: VERSION,

            query,

            count: results.length,

            results,

            timestamp: now()

        };


    } catch (error) {

        return {

            success: false,

            error: error.message,

            results: []

        };

    }

}


/* =========================================================
   15. HISTORY MANAGEMENT
========================================================= */

function getMathHistory(limit = 50) {

    try {

        return mathCore.getMathHistory(

            Math.min(

                Math.max(
                    0,
                    Number(limit) || 50
                ),

                CONFIG.maxHistoryRecords

            )

        );

    } catch {

        return [];

    }

}


function getMathRecord(id) {

    try {

        return mathCore.getMathRecord(id);

    } catch {

        return null;

    }

}


function deleteMathRecord(id) {

    try {

        return mathCore.deleteMathRecord(id);

    } catch {

        return false;

    }

}


function clearMathHistory() {

    try {

        return mathCore.clearMathHistory();

    } catch {

        return false;

    }

}


/* =========================================================
   16. INTEGRATION STATISTICS
========================================================= */

function getMathStatistics() {

    return {

        generation: GENERATION,

        version: VERSION,

        totalRequests:
            STATE.totalRequests,

        successfulRequests:
            STATE.successfulRequests,

        failedRequests:
            STATE.failedRequests,

        successRate:

            STATE.totalRequests === 0

                ? 0

                : Number(

                    (

                        STATE.successfulRequests /

                        STATE.totalRequests *

                        100

                    ).toFixed(2)

                ),

        totalExecutionTime:
            STATE.totalExecutionTime,

        averageExecutionTime:

            Number(
                STATE.averageExecutionTime.toFixed(2)
            ),

        lastRequestAt:
            STATE.lastRequestAt,

        lastSuccessAt:
            STATE.lastSuccessAt,

        lastError:
            STATE.lastError

    };

}


/* =========================================================
   17. CONNECTION HEALTH
========================================================= */

function checkConnectionHealth() {

    const dependencies =
        validateDependencies();


    let coreStatus = null;

    let solverStatus = null;


    try {

        coreStatus =
            mathCore.getMathStatus();

    } catch (_) {}


    try {

        solverStatus =
            mathSolver.getSolverStatus();

    } catch (_) {}


    const coreAvailable =
        isObject(coreStatus);


    const solverAvailable =
        isObject(solverStatus);


    const registered =

        typeof mathCore.hasSolver === "function"

            ? mathCore.hasSolver(
                CONFIG.solverName
            )

            : STATE.registered;


    return {

        success:

            dependencies.valid &&

            coreAvailable &&

            solverAvailable &&

            registered,

        dependenciesAvailable:
            dependencies.valid,

        coreAvailable,

        solverAvailable,

        solverRegistered:
            registered,

        connected:
            STATE.connected,

        initialized:
            STATE.initialized,

        errors:
            dependencies.errors,

        timestamp: now()

    };

}


/* =========================================================
   18. INTEGRATION STATUS
========================================================= */

function getMathIntegrationStatus() {

    let coreStatus = null;

    let solverStatus = null;


    try {

        coreStatus =
            mathCore.getMathStatus();

    } catch (_) {}


    try {

        solverStatus =
            mathSolver.getSolverStatus();

    } catch (_) {}


    const health =
        checkConnectionHealth();


    return {

        name: CONFIG.name,

        generation: GENERATION,

        version: VERSION,

        status:

            health.success

                ? "operational"

                : "degraded",

        connected:
            STATE.connected,

        initialized:
            STATE.initialized,

        registered:
            STATE.registered,

        solver:
            CONFIG.solverName,

        versions: {

            integration:
                VERSION,

            mathCore:
                mathCore.VERSION,

            mathSolver:
                mathSolver.VERSION

        },

        mathCore: {

            status:
                coreStatus?.status || "unavailable",

            version:
                coreStatus?.version || null,

            generation:
                coreStatus?.generation ?? null,

            formulaCount:
                coreStatus?.formulaCount || 0,

            solverCount:
                coreStatus?.solverCount || 0

        },

        mathSolver: {

            status:
                solverStatus?.status || "unavailable",

            version:
                solverStatus?.version || null,

            generation:
                solverStatus?.generation || null,

            capabilities:
                solverStatus?.capabilities || null

        },

        health,

        statistics:
            getMathStatistics(),

        initialization: {

            attempts:
                STATE.initializationAttempts,

            lastInitializedAt:
                STATE.lastInitializationAt,

            error:
                STATE.initializationError

        },

        limitations: [

            "Solver chỉ giải được những dạng toán đã triển khai.",

            "Lịch sử hiện lưu trong RAM.",

            "Chưa kết nối mô hình ngôn ngữ lớn bên ngoài.",

            "Chưa có hệ thống đại số máy tính CAS đầy đủ."

        ],

        timestamp: now()

    };

}


/* =========================================================
   19. CAPABILITIES
========================================================= */

function getMathCapabilities() {

    return {

        generation: GENERATION,

        version: VERSION,

        features: [

            "automatic_initialization",

            "math_core_connection",

            "solver_registration",

            "question_validation",

            "math_execution",

            "result_normalization",

            "solution_steps",

            "result_verification",

            "solution_planning",

            "formula_search",

            "math_history",

            "math_statistics",

            "connection_health",

            "error_recovery"

        ],

        offline: true,

        externalAIRequired: false

    };

}


/* =========================================================
   20. RESET INTEGRATION
========================================================= */

function resetMathIntegration() {

    STATE.initialized = false;

    STATE.initializing = false;

    STATE.connected = false;

    STATE.registered = false;

    STATE.initializationError = null;

    STATE.totalRequests = 0;

    STATE.successfulRequests = 0;

    STATE.failedRequests = 0;

    STATE.totalExecutionTime = 0;

    STATE.averageExecutionTime = 0;

    STATE.lastRequestAt = null;

    STATE.lastSuccessAt = null;

    STATE.lastError = null;

    STATE.lastInitializationAt = null;


    return {

        success: true,

        message:
            "Math Integration đã được đặt lại.",

        timestamp: now()

    };

}


/* =========================================================
   21. COMPATIBILITY
========================================================= */

function getIntegrationStatus() {

    return getMathIntegrationStatus();

}


function getIntegrationStatistics() {

    return getMathStatistics();

}


/* =========================================================
   22. AUTO INITIALIZATION
========================================================= */

if (CONFIG.autoInitialize) {

    initializeMathIntegration();

}


/* =========================================================
   23. PUBLIC API
========================================================= */

module.exports = {

    VERSION,

    GENERATION,

    CONFIG,


    // Initialization

    initializeMathIntegration,


    // Main execution

    solveMath,

    quickSolve,


    // Planning

    buildMathPlan,


    // Formula search

    searchMathFormulas,


    // History

    getMathHistory,

    getMathRecord,

    deleteMathRecord,

    clearMathHistory,


    // Statistics

    getMathStatistics,


    // Status

    getMathIntegrationStatus,

    checkConnectionHealth,


    // Capabilities

    getMathCapabilities,


    // Validation

    validateQuestion,

    normalizeSolverResult,

    validateDependencies,

    validateVersions,


    // Maintenance

    resetMathIntegration,


    // Compatibility

    getIntegrationStatus,

    getIntegrationStatistics

};


/* =========================================================
   END OF MATH INTEGRATION GENERATION 2 MAX V2
========================================================= */