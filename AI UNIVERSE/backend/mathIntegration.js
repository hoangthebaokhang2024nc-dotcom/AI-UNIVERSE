"use strict";

/* =====================================================
   AI UNIVERSE
   MATH INTEGRATION MAX
   Version 3.0.0
===================================================== */

const VERSION = "3.0.0";

const mathCore = require("./mathCore");

const mathSolver = require("./mathSolver");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = Object.freeze({

    version: VERSION,

    solverName: "math_solver_2",

    maxQuestionLength: 20000,

    maxHistoryRecords: 500,

    timeout: 15000

});


/* =====================================================
   2. STATE
===================================================== */

const STATE = {

    initialized: false,

    connected: false,

    registered: false,

    initializationError: null,

    totalRequests: 0,

    successfulRequests: 0,

    failedRequests: 0,

    lastRequestAt: null,

    lastError: null

};


/* =====================================================
   3. UTILITIES
===================================================== */

function cleanText(value) {

    if (typeof value !== "string") {
        return "";
    }

    return value
        .normalize("NFC")
        .trim()
        .slice(0, CONFIG.maxQuestionLength);

}


function now() {

    return new Date().toISOString();

}


function clone(value) {

    if (value === undefined || value === null) {
        return value;
    }

    return JSON.parse(
        JSON.stringify(value)
    );

}


function createError(message, details = {}) {

    return {

        success: false,

        engine: "AI UNIVERSE MATH INTEGRATION",

        version: VERSION,

        error: message,

        answer: null,

        explanation: [],

        verification: {

            verified: false,

            message: "Không thể xác minh kết quả."

        },

        ...details,

        timestamp: now()

    };

}


/* =====================================================
   4. INITIALIZATION
===================================================== */

function initializeMathIntegration() {

    if (STATE.initialized) {

        return {

            success: STATE.connected,

            alreadyInitialized: true,

            error: STATE.initializationError

        };

    }

    STATE.initialized = true;

    try {

        if (
            !mathCore ||
            typeof mathCore.executeSolver !== "function"
        ) {

            throw new Error(
                "Math Core không đầy đủ."
            );

        }

        if (
            !mathSolver ||
            typeof mathSolver.registerWithMathCore !== "function"
        ) {

            throw new Error(
                "Math Solver không đầy đủ."
            );

        }

        const registration =
            mathSolver.registerWithMathCore(
                mathCore
            );

        if (
            !registration ||
            registration.success !== true
        ) {

            throw new Error(
                "Không thể đăng ký Math Solver."
            );

        }

        STATE.registered = true;

        STATE.connected = true;

        STATE.initializationError = null;

        return {

            success: true,

            registered: true,

            solver: CONFIG.solverName,

            version: VERSION

        };

    } catch (error) {

        STATE.connected = false;

        STATE.initializationError =
            error.message;

        STATE.lastError =
            error.message;

        return {

            success: false,

            registered: false,

            error: error.message

        };

    }

}


/* =====================================================
   5. VALIDATE QUESTION
===================================================== */

function validateQuestion(question) {

    if (typeof question !== "string") {

        return {

            valid: false,

            error: "Đề toán phải là văn bản."

        };

    }

    const text = cleanText(question);

    if (!text) {

        return {

            valid: false,

            error: "Đề toán không được để trống."

        };

    }

    if (
        question.length >
        CONFIG.maxQuestionLength
    ) {

        return {

            valid: false,

            error: "Đề toán vượt quá giới hạn."

        };

    }

    return {

        valid: true,

        question: text

    };

}


/* =====================================================
   6. SOLVER RESULT NORMALIZATION
===================================================== */

function normalizeSolverResult(result) {

    if (
        !result ||
        typeof result !== "object" ||
        Array.isArray(result)
    ) {

        return createError(
            "Solver trả về kết quả không hợp lệ."
        );

    }

    const success =
        result.success === true;

    return {

        success,

        solver: CONFIG.solverName,

        type: result.type || "unknown",

        classification:
            result.classification || null,

        answer:
            result.answer || null,

        solutions:
            result.solutions ?? null,

        explanation:
            Array.isArray(result.explanation)
                ? result.explanation
                : [],

        verification:
            result.verification || {

                verified: false,

                message:
                    "Solver không cung cấp thông tin kiểm chứng."

            },

        error:
            success
                ? null
                : result.error || result.answer || "Không thể giải bài toán.",

        solverVersion:
            result.version || null

    };

}


/* =====================================================
   7. SOLVE MATH
===================================================== */

async function solveMath(question, options = {}) {

    const validation = validateQuestion(
        question
    );

    if (!validation.valid) {

        STATE.failedRequests++;

        STATE.totalRequests++;

        return createError(
            validation.error
        );

    }

    const initialization =
        initializeMathIntegration();

    if (!initialization.success) {

        STATE.failedRequests++;

        STATE.totalRequests++;

        return createError(
            "Math Integration chưa thể kết nối Math Solver.",
            {

                details:
                    initialization.error

            }
        );

    }

    STATE.totalRequests++;

    STATE.lastRequestAt = now();

    const startedAt = Date.now();

    try {

        const execution = await mathCore.executeSolver(

            CONFIG.solverName,

            validation.question,

            options

        );

        if (
            !execution ||
            typeof execution !== "object"
        ) {

            throw new Error(
                "Math Core không trả về kết quả hợp lệ."
            );

        }

        const normalized =
            normalizeSolverResult(
                execution.result
            );

        const success =
            execution.success === true &&
            normalized.success === true;

        const executionTime =
            Date.now() - startedAt;

        const result = {

            success,

            engine:
                "AI UNIVERSE MATH INTEGRATION",

            version: VERSION,

            solver:
                execution.solver ||
                CONFIG.solverName,

            category:
                execution.analysis?.category ||
                "general",

            question:
                execution.analysis?.originalQuestion ||
                validation.question,

            result: normalized,

            answer: normalized.answer,

            explanation: normalized.explanation,

            verification: normalized.verification,

            solutions: normalized.solutions,

            classification: normalized.classification,

            error:
                success
                    ? null
                    : normalized.error ||
                      "Solver không giải được yêu cầu.",

            executionTime,

            timestamp: now()

        };

        /*
           Lưu lịch sử.
           Lỗi lưu lịch sử không được làm
           mất kết quả giải toán.
        */

        try {

            const historyRecord =
                mathCore.saveMathHistory({

                    question:
                        validation.question,

                    category:
                        result.category,

                    success,

                    answer:
                        result.answer,

                    classification:
                        result.classification,

                    executionTime,

                    solver:
                        result.solver

                });

            result.historyId =
                historyRecord.id;

        } catch (historyError) {

            result.historyWarning =
                historyError.message;

        }

        if (success) {

            STATE.successfulRequests++;

        } else {

            STATE.failedRequests++;

        }

        return result;

    } catch (error) {

        STATE.failedRequests++;

        STATE.lastError =
            error.message;

        return createError(

            error.message,

            {

                question:
                    validation.question,

                executionTime:
                    Date.now() - startedAt

            }

        );

    }

}


/* =====================================================
   8. QUICK SOLVE
===================================================== */

async function quickSolve(question) {

    const result = await solveMath(question);

    return {

        success: result.success,

        answer: result.answer,

        error: result.error,

        verification: result.verification,

        timestamp: result.timestamp

    };

}


/* =====================================================
   9. SOLUTION PLAN
===================================================== */

function buildMathPlan(question, options = {}) {

    try {

        return mathCore.buildSolutionPlan(
            question,
            options
        );

    } catch (error) {

        return {

            success: false,

            error: error.message

        };

    }

}


/* =====================================================
   10. FORMULA SEARCH
===================================================== */

function searchMathFormulas(query, options = {}) {

    try {

        return {

            success: true,

            query,

            results:
                mathCore.searchFormulas(
                    query,
                    options
                ),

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


/* =====================================================
   11. HISTORY
===================================================== */

function getMathHistory(limit = 50) {

    return mathCore.getMathHistory(
        limit
    );

}


function getMathRecord(id) {

    return mathCore.getMathRecord(
        id
    );

}


function deleteMathRecord(id) {

    return mathCore.deleteMathRecord(
        id
    );

}


function clearMathHistory() {

    return mathCore.clearMathHistory();

}


/* =====================================================
   12. INTEGRATION STATISTICS
===================================================== */

function getMathStatistics() {

    return {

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

        lastRequestAt:
            STATE.lastRequestAt,

        lastError:
            STATE.lastError

    };

}


/* =====================================================
   13. STATUS
===================================================== */

function getMathIntegrationStatus() {

    const coreStatus =
        mathCore.getMathStatus();

    const solverStatus =
        mathSolver.getSolverStatus();

    const connected =
        STATE.connected &&
        STATE.registered;

    return {

        name:
            "AI UNIVERSE MATH INTEGRATION MAX",

        version: VERSION,

        connected,

        initialized:
            STATE.initialized,

        registered:
            STATE.registered,

        solver:
            CONFIG.solverName,

        mathCore: {

            status:
                coreStatus.status,

            version:
                coreStatus.version,

            formulaCount:
                coreStatus.formulaCount,

            solverCount:
                coreStatus.solverCount

        },

        mathSolver: {

            status:
                solverStatus.status,

            version:
                solverStatus.version,

            capabilities:
                solverStatus.capabilities

        },

        statistics:
            getMathStatistics(),

        initializationError:
            STATE.initializationError,

        limitations: [

            "Solver hiện chỉ hỗ trợ các dạng toán được triển khai.",

            "Lịch sử hiện lưu trong RAM.",

            "Chưa có mô hình ngôn ngữ toán học.",

            "Chưa có CAS đầy đủ."

        ]

    };

}


/* =====================================================
   14. CAPABILITIES
===================================================== */

function getMathCapabilities() {

    return [

        "math_solver_connection",

        "automatic_solver_registration",

        "math_question_validation",

        "equation_solving",

        "expression_simplification",

        "linear_system_solving",

        "result_normalization",

        "result_verification",

        "math_history",

        "math_statistics",

        "formula_search",

        "solution_planning",

        "integration_status"

    ];

}


/* =====================================================
   15. INITIALIZE
===================================================== */

initializeMathIntegration();


/* =====================================================
   16. EXPORT
===================================================== */

module.exports = {

    VERSION,

    CONFIG,

    initializeMathIntegration,

    solveMath,

    quickSolve,

    buildMathPlan,

    searchMathFormulas,

    getMathHistory,

    getMathRecord,

    deleteMathRecord,

    clearMathHistory,

    getMathStatistics,

    getMathIntegrationStatus,

    getMathCapabilities

};