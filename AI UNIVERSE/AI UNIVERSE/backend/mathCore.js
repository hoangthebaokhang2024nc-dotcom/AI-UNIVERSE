"use strict";

/* =========================================================
   AI UNIVERSE
   MATH CORE MAX V2
   Generation: 2
   Version: 2.0.0

   CORE ARCHITECTURE:

   1. Solver Registry MAX
   2. Solver Alias Manager
   3. Execution Engine MAX
   4. Result Normalization
   5. Math History Engine
   6. Formula Search Engine
   7. Solution Planner
   8. Statistics Engine
   9. Error Handler
   10. Compatibility Layer

   COMPATIBILITY:
   - mathSolver.js V7/V9 registration object
   - Legacy registerSolver(name, solve, metadata)
   - mathIntegration.js V3 API

   CommonJS
========================================================= */


/* =========================================================
   1. CONFIGURATION
========================================================= */

const VERSION = "2.0.0";

const GENERATION = 2;

const CONFIG = Object.freeze({

    version: VERSION,

    generation: GENERATION,

    name: "AI UNIVERSE MATH CORE MAX",

    defaultSolver: "mathSolver",

    defaultSolverAlias: "math_solver_2",

    maxSolvers: 100,

    maxInputLength: 30000,

    maxHistory: 1000,

    maxExecutionTime: 30000,

    maxFormulaResults: 100,

    maxPlanSteps: 30,

    precision: 12,

    allowOverwrite: true,

    normalizeResults: true,

    enableHistory: true,

    enableStatistics: true,

    enableTimeout: true

});


/* =========================================================
   2. STATE
========================================================= */

const solverRegistry = new Map();

const solverAliases = new Map();

let mathHistory = [];

let historyCounter = 0;


const statistics = {

    totalRegistrations: 0,

    successfulRegistrations: 0,

    failedRegistrations: 0,

    totalExecutions: 0,

    successfulExecutions: 0,

    failedExecutions: 0,

    totalExecutionTime: 0,

    averageExecutionTime: 0,

    lastRegistration: null,

    lastExecution: null,

    lastError: null

};


/* =========================================================
   3. FORMULA DATABASE
========================================================= */

const FORMULAS = Object.freeze([

    {
        id: "algebra-001",
        category: "algebra",
        name: "Hằng đẳng thức bình phương tổng",
        expression: "(a+b)^2 = a^2 + 2ab + b^2",
        keywords: ["binh phuong tong", "hang dang thuc"]
    },

    {
        id: "algebra-002",
        category: "algebra",
        name: "Hằng đẳng thức bình phương hiệu",
        expression: "(a-b)^2 = a^2 - 2ab + b^2",
        keywords: ["binh phuong hieu"]
    },

    {
        id: "algebra-003",
        category: "algebra",
        name: "Hiệu hai bình phương",
        expression: "a^2 - b^2 = (a-b)(a+b)",
        keywords: ["hieu hai binh phuong"]
    },

    {
        id: "algebra-004",
        category: "algebra",
        name: "Lập phương tổng",
        expression: "(a+b)^3 = a^3 + 3a^2b + 3ab^2 + b^3",
        keywords: ["lap phuong tong"]
    },

    {
        id: "algebra-005",
        category: "algebra",
        name: "Lập phương hiệu",
        expression: "(a-b)^3 = a^3 - 3a^2b + 3ab^2 - b^3",
        keywords: ["lap phuong hieu"]
    },

    {
        id: "algebra-006",
        category: "algebra",
        name: "Tổng hai lập phương",
        expression: "a^3+b^3 = (a+b)(a^2-ab+b^2)",
        keywords: ["tong hai lap phuong"]
    },

    {
        id: "algebra-007",
        category: "algebra",
        name: "Hiệu hai lập phương",
        expression: "a^3-b^3 = (a-b)(a^2+ab+b^2)",
        keywords: ["hieu hai lap phuong"]
    },

    {
        id: "equation-001",
        category: "equation",
        name: "Phương trình bậc hai",
        expression: "ax^2+bx+c=0",
        keywords: ["phuong trinh bac hai"]
    },

    {
        id: "equation-002",
        category: "equation",
        name: "Biệt thức Delta",
        expression: "Delta = b^2 - 4ac",
        keywords: ["delta", "biet thuc"]
    },

    {
        id: "derivative-001",
        category: "derivative",
        name: "Đạo hàm hàm lũy thừa",
        expression: "(x^n)' = nx^(n-1)",
        keywords: ["dao ham luy thua"]
    },

    {
        id: "derivative-002",
        category: "derivative",
        name: "Đạo hàm sin",
        expression: "(sin x)' = cos x",
        keywords: ["dao ham sin"]
    },

    {
        id: "derivative-003",
        category: "derivative",
        name: "Đạo hàm cos",
        expression: "(cos x)' = -sin x",
        keywords: ["dao ham cos"]
    },

    {
        id: "integral-001",
        category: "integral",
        name: "Nguyên hàm lũy thừa",
        expression: "Integral(x^n) = x^(n+1)/(n+1) + C, n != -1",
        keywords: ["nguyen ham luy thua"]
    },

    {
        id: "integral-002",
        category: "integral",
        name: "Nguyên hàm sin",
        expression: "Integral(sin x) = -cos x + C",
        keywords: ["nguyen ham sin"]
    },

    {
        id: "integral-003",
        category: "integral",
        name: "Nguyên hàm cos",
        expression: "Integral(cos x) = sin x + C",
        keywords: ["nguyen ham cos"]
    },

    {
        id: "trigonometry-001",
        category: "trigonometry",
        name: "Hệ thức lượng giác cơ bản",
        expression: "sin^2(x) + cos^2(x) = 1",
        keywords: ["luong giac co ban"]
    },

    {
        id: "trigonometry-002",
        category: "trigonometry",
        name: "Tang",
        expression: "tan(x) = sin(x)/cos(x)",
        keywords: ["tan"]
    },

    {
        id: "probability-001",
        category: "probability",
        name: "Xác suất cổ điển",
        expression: "P(A) = n(A)/n(Omega)",
        keywords: ["xac suat co dien"]
    },

    {
        id: "geometry-001",
        category: "geometry",
        name: "Diện tích hình tròn",
        expression: "S = pi*r^2",
        keywords: ["dien tich hinh tron"]
    },

    {
        id: "geometry-002",
        category: "geometry",
        name: "Chu vi hình tròn",
        expression: "C = 2*pi*r",
        keywords: ["chu vi hinh tron"]
    },

    {
        id: "vector-001",
        category: "vector",
        name: "Tích vô hướng",
        expression: "a.b = |a||b|cos(theta)",
        keywords: ["tich vo huong"]
    },

    {
        id: "vector-002",
        category: "vector",
        name: "Độ dài vector Oxyz",
        expression: "|a| = sqrt(x^2+y^2+z^2)",
        keywords: ["do dai vector"]
    }

]);


/* =========================================================
   4. UTILITIES
========================================================= */

function now() {

    return new Date().toISOString();

}


function normalizeName(name) {

    if (typeof name !== "string") {
        return "";
    }

    return name
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

}


function normalizeText(value) {

    return String(value ?? "")
        .normalize("NFC")
        .trim()
        .toLowerCase();

}


function createError(
    message,
    code = "MATH_CORE_ERROR"
) {

    const error = new Error(message);

    error.code = code;

    return error;

}


function safeClone(value) {

    if (value === undefined) {
        return null;
    }

    try {

        return JSON.parse(
            JSON.stringify(value)
        );

    } catch {

        return value;

    }

}


function isPlainObject(value) {

    return (

        value !== null &&

        typeof value === "object" &&

        !Array.isArray(value)

    );

}


/* =========================================================
   5. SOLVER ALIAS SYSTEM
========================================================= */

function registerAlias(alias, target) {

    const normalizedAlias =
        normalizeName(alias);

    const normalizedTarget =
        normalizeName(target);

    if (
        !normalizedAlias ||
        !normalizedTarget
    ) {

        return false;

    }

    solverAliases.set(
        normalizedAlias,
        normalizedTarget
    );

    return true;

}


function resolveSolverName(name) {

    const normalized =
        normalizeName(name);

    if (!normalized) {
        return "";
    }

    return (

        solverAliases.get(normalized) ||

        normalized

    );

}


registerAlias(
    "math_solver_2",
    "mathSolver"
);

registerAlias(
    "math_solver",
    "mathSolver"
);

registerAlias(
    "math_solver_max",
    "mathSolver"
);

registerAlias(
    "mathsolver",
    "mathSolver"
);


/* =========================================================
   6. SOLVER VALIDATION
========================================================= */

function validateSolver(solver) {

    if (!isPlainObject(solver)) {

        throw createError(
            "Solver phải là một object hợp lệ.",
            "INVALID_SOLVER"
        );

    }

    const name =
        normalizeName(solver.name);

    if (!name) {

        throw createError(
            "Solver chưa có tên.",
            "MISSING_SOLVER_NAME"
        );

    }

    if (
        typeof solver.solve !== "function"
    ) {

        throw createError(
            "Solver phải cung cấp hàm solve().",
            "MISSING_SOLVE_FUNCTION"
        );

    }

    return {

        name,

        version: String(
            solver.version || "unknown"
        ),

        solve: solver.solve,

        capabilities: safeClone(
            solver.capabilities || {}
        ),

        metadata: safeClone(
            solver.metadata || {}
        ),

        registeredAt: now(),

        executions: 0,

        successes: 0,

        failures: 0,

        lastExecution: null

    };

}


/* =========================================================
   7. REGISTER SOLVER MAX
========================================================= */

function registerSolver(
    solver,
    legacySolve,
    legacyMetadata = {}
) {

    statistics.totalRegistrations++;

    try {

        let definition;


        /*
           MODERN API:

           registerSolver({
               name,
               version,
               solve,
               capabilities
           })
        */

        if (isPlainObject(solver)) {

            definition = solver;

        }


        /*
           LEGACY API:

           registerSolver(
               name,
               solve,
               metadata
           )
        */

        else if (
            typeof solver === "string" &&
            typeof legacySolve === "function"
        ) {

            definition = {

                name: solver,

                version:
                    legacyMetadata.version || "legacy",

                solve: legacySolve,

                capabilities:
                    legacyMetadata.capabilities ||
                    legacyMetadata

            };

        }

        else {

            throw createError(
                "Cấu trúc đăng ký solver không hợp lệ.",
                "INVALID_REGISTRATION_FORMAT"
            );

        }


        const validated =
            validateSolver(definition);


        const name = validated.name;


        if (
            !solverRegistry.has(name) &&
            solverRegistry.size >= CONFIG.maxSolvers
        ) {

            throw createError(
                "Đã đạt giới hạn solver.",
                "SOLVER_LIMIT_REACHED"
            );

        }


        if (
            solverRegistry.has(name) &&
            !CONFIG.allowOverwrite
        ) {

            throw createError(
                "Solver đã được đăng ký.",
                "SOLVER_ALREADY_EXISTS"
            );

        }


        solverRegistry.set(
            name,
            validated
        );


        /*
           Tự động tạo alias cho solver chính.
        */

        if (name === "mathsolver") {

            registerAlias(
                "math_solver_2",
                name
            );

        }


        statistics.successfulRegistrations++;

        statistics.lastRegistration = {

            name,

            version: validated.version,

            timestamp: now()

        };


        return {

            success: true,

            registered: true,

            name,

            version: validated.version,

            message:
                "Solver registered successfully.",

            timestamp: now()

        };


    } catch (error) {

        statistics.failedRegistrations++;

        statistics.lastError =
            error.message;


        return {

            success: false,

            registered: false,

            error: error.message,

            code:
                error.code ||
                "REGISTRATION_FAILED",

            timestamp: now()

        };

    }

}


/* =========================================================
   8. SOLVER REGISTRY API
========================================================= */

function getSolver(name) {

    const resolved =
        resolveSolverName(name);

    return solverRegistry.get(
        resolved
    ) || null;

}


function hasSolver(name) {

    return Boolean(
        getSolver(name)
    );

}


function unregisterSolver(name) {

    const resolved =
        resolveSolverName(name);

    if (!resolved) {
        return false;
    }

    return solverRegistry.delete(
        resolved
    );

}


function getRegisteredSolvers() {

    return Array.from(

        solverRegistry.values()

    ).map(solver => ({

        name: solver.name,

        version: solver.version,

        capabilities:
            safeClone(solver.capabilities),

        executions: solver.executions,

        successes: solver.successes,

        failures: solver.failures,

        registeredAt: solver.registeredAt,

        lastExecution: solver.lastExecution

    }));

}


/* =========================================================
   9. QUESTION VALIDATION
========================================================= */

function validateQuestion(question) {

    if (typeof question !== "string") {

        throw createError(
            "Câu hỏi toán học phải là văn bản.",
            "INVALID_QUESTION_TYPE"
        );

    }


    const normalized =
        question.normalize("NFC").trim();


    if (!normalized) {

        throw createError(
            "Câu hỏi không được để trống.",
            "EMPTY_QUESTION"
        );

    }


    if (
        normalized.length >
        CONFIG.maxInputLength
    ) {

        throw createError(
            "Câu hỏi vượt quá giới hạn.",
            "QUESTION_TOO_LONG"
        );

    }


    return normalized;

}


/* =========================================================
   10. RESULT NORMALIZATION
========================================================= */

function normalizeResult(result) {

    if (!CONFIG.normalizeResults) {
        return result;
    }


    if (
        result === null ||
        result === undefined
    ) {

        return {

            success: false,

            answer: null,

            explanation: [],

            error:
                "Solver không trả về kết quả."

        };

    }


    if (isPlainObject(result)) {

        return {

            ...result,

            success:
                result.success === true

        };

    }


    return {

        success: true,

        answer: result,

        result

    };

}


/* =========================================================
   11. HISTORY ENGINE
========================================================= */

function saveMathHistory(entry = {}) {

    if (!CONFIG.enableHistory) {

        return {

            success: false,

            id: null

        };

    }


    if (!isPlainObject(entry)) {

        throw createError(
            "Dữ liệu lịch sử không hợp lệ.",
            "INVALID_HISTORY_ENTRY"
        );

    }


    const record = {

        id: `math-${Date.now()}-${++historyCounter}`,

        timestamp: now(),

        question: entry.question || "",

        category: entry.category || "general",

        success: entry.success === true,

        answer:
            safeClone(entry.answer),

        classification:
            safeClone(entry.classification),

        executionTime:
            Number(entry.executionTime) || 0,

        solver:
            entry.solver || null,

        error:
            entry.error || null

    };


    mathHistory.push(record);


    if (
        mathHistory.length >
        CONFIG.maxHistory
    ) {

        mathHistory =
            mathHistory.slice(
                -CONFIG.maxHistory
            );

    }


    return safeClone(record);

}


function getMathHistory(limit = 50) {

    const safeLimit = Math.max(

        0,

        Math.min(

            Number(limit) || 50,

            CONFIG.maxHistory

        )

    );


    if (safeLimit === 0) {
        return [];
    }


    return safeClone(

        mathHistory.slice(-safeLimit)

    );

}


function getMathRecord(id) {

    const record = mathHistory.find(

        item => item.id === id

    );


    return record
        ? safeClone(record)
        : null;

}


function deleteMathRecord(id) {

    const index = mathHistory.findIndex(

        item => item.id === id

    );


    if (index === -1) {
        return false;
    }


    mathHistory.splice(index, 1);

    return true;

}


function clearMathHistory() {

    mathHistory = [];

    return true;

}


/* =========================================================
   12. EXECUTION HISTORY
========================================================= */

function saveExecutionHistory(entry) {

    return saveMathHistory({

        question: entry.question,

        category: entry.category,

        success: entry.success,

        answer: entry.answer,

        solver: entry.solver,

        executionTime: entry.executionTime,

        error: entry.error

    });

}


/* =========================================================
   13. EXECUTION ENGINE MAX
========================================================= */

async function executeSolver(
    solverName = CONFIG.defaultSolver,
    question,
    options = {}
) {

    const startedAt = Date.now();

    statistics.totalExecutions++;


    let solver = null;

    let validatedQuestion = null;


    try {

        const resolvedName =
            resolveSolverName(solverName);


        solver = getSolver(resolvedName);


        if (!solver) {

            throw createError(

                `Không tìm thấy solver: ${solverName}`,

                "SOLVER_NOT_FOUND"

            );

        }


        validatedQuestion =
            validateQuestion(question);


        const safeOptions =

            isPlainObject(options)

                ? { ...options }

                : {};


        solver.executions++;


        let rawResult;


        const executionPromise =
            Promise.resolve().then(

                () => solver.solve(

                    validatedQuestion,

                    safeOptions

                )

            );


        if (CONFIG.enableTimeout) {

            let timeoutId;

            try {

                rawResult = await Promise.race([

                    executionPromise,

                    new Promise((_, reject) => {

                        timeoutId = setTimeout(

                            () => reject(

                                createError(

                                    "Solver vượt quá thời gian cho phép.",

                                    "EXECUTION_TIMEOUT"

                                )

                            ),

                            CONFIG.maxExecutionTime

                        );

                    })

                ]);

            } finally {

                clearTimeout(timeoutId);

            }

        }

        else {

            rawResult = await executionPromise;

        }


        const result =
            normalizeResult(rawResult);


        const executionTime =
            Date.now() - startedAt;


        if (result.success) {

            solver.successes++;

            statistics.successfulExecutions++;

        }

        else {

            solver.failures++;

            statistics.failedExecutions++;

        }


        solver.lastExecution = now();


        statistics.totalExecutionTime +=
            executionTime;


        statistics.averageExecutionTime =

            statistics.totalExecutionTime /

            Math.max(
                1,
                statistics.totalExecutions
            );


        statistics.lastExecution = {

            solver: solver.name,

            success: result.success,

            executionTime,

            timestamp: now()

        };


        const historyRecord =
            saveExecutionHistory({

                question: validatedQuestion,

                category:
                    safeOptions.category || "general",

                success: result.success,

                answer: result.answer,

                solver: solver.name,

                executionTime,

                error: result.error

            });


        return {

            success: result.success,

            solver: solver.name,

            solverVersion: solver.version,

            question: validatedQuestion,

            analysis: {

                originalQuestion:
                    validatedQuestion,

                category:
                    safeOptions.category || "general"

            },

            result,

            historyId:
                historyRecord?.id || null,

            executionTime,

            timestamp: now()

        };


    } catch (error) {

        const executionTime =
            Date.now() - startedAt;


        statistics.failedExecutions++;

        statistics.totalExecutionTime +=
            executionTime;


        statistics.averageExecutionTime =

            statistics.totalExecutionTime /

            Math.max(
                1,
                statistics.totalExecutions
            );


        statistics.lastError =
            error.message;


        statistics.lastExecution = {

            solver:
                normalizeName(solverName),

            success: false,

            executionTime,

            error: error.message,

            timestamp: now()

        };


        if (solver) {

            solver.failures++;

            solver.lastExecution = now();

        }


        saveExecutionHistory({

            question: validatedQuestion || question,

            category: "general",

            success: false,

            solver:
                solver?.name || solverName,

            executionTime,

            error: error.message

        });


        return {

            success: false,

            solver:
                solver?.name ||
                normalizeName(solverName),

            question: validatedQuestion,

            result: {

                success: false,

                answer: null,

                explanation: [],

                error: error.message

            },

            error: {

                message: error.message,

                code:
                    error.code ||
                    "SOLVER_EXECUTION_FAILED"

            },

            executionTime,

            timestamp: now()

        };

    }

}


/* =========================================================
   14. QUICK SOLVE
========================================================= */

async function quickSolve(
    question,
    options = {}
) {

    return executeSolver(

        CONFIG.defaultSolver,

        question,

        options

    );

}


/* =========================================================
   15. SOLUTION PLANNER
========================================================= */

function buildSolutionPlan(
    question,
    options = {}
) {

    try {

        const normalized =
            validateQuestion(question);


        const text =
            normalizeText(normalized);


        let category = "general";


        const categories = [

            "algebra",

            "equation",

            "derivative",

            "integral",

            "trigonometry",

            "geometry",

            "probability",

            "statistics",

            "vector"

        ];


        const keywords = {

            algebra: [
                "rut gon",
                "phan tich",
                "da thuc"
            ],

            equation: [
                "phuong trinh",
                "tim x",
                "he phuong trinh"
            ],

            derivative: [
                "dao ham"
            ],

            integral: [
                "nguyen ham",
                "tich phan"
            ],

            trigonometry: [
                "luong giac",
                "sin",
                "cos",
                "tan"
            ],

            geometry: [
                "hinh hoc",
                "dien tich",
                "the tich"
            ],

            probability: [
                "xac suat"
            ],

            statistics: [
                "trung binh",
                "phuong sai",
                "do lech chuan"
            ],

            vector: [
                "vector",
                "vectơ",
                "oxyz"
            ]

        };


        for (const key of categories) {

            if (
                keywords[key]?.some(
                    word => text.includes(word)
                )
            ) {

                category = key;

                break;

            }

        }


        const steps = [

            "Tiếp nhận và chuẩn hóa đề bài.",

            "Phân tích dữ kiện và yêu cầu.",

            "Nhận diện dạng toán.",

            "Chọn phương pháp giải phù hợp.",

            "Thực hiện các phép biến đổi cần thiết.",

            "Kiểm tra điều kiện và nghiệm.",

            "Trình bày kết quả."

        ];


        return {

            success: true,

            question: normalized,

            category,

            steps: steps.slice(
                0,
                CONFIG.maxPlanSteps
            ),

            options: safeClone(options),

            timestamp: now()

        };


    } catch (error) {

        return {

            success: false,

            error: error.message,

            timestamp: now()

        };

    }

}


/* =========================================================
   16. FORMULA SEARCH ENGINE
========================================================= */

function searchFormulas(
    query,
    options = {}
) {

    if (
        typeof query !== "string" ||
        !query.trim()
    ) {

        return [];

    }


    const normalized =
        normalizeText(query);


    const category =
        options.category
            ? normalizeText(options.category)
            : null;


    const limit = Math.max(

        1,

        Math.min(

            Number(options.limit) || 20,

            CONFIG.maxFormulaResults

        )

    );


    const results = FORMULAS.filter(formula => {

        if (
            category &&
            formula.category !== category
        ) {

            return false;

        }


        const searchable = [

            formula.name,

            formula.expression,

            formula.category,

            ...formula.keywords

        ].map(normalizeText);


        return searchable.some(value =>

            value.includes(normalized) ||

            normalized.includes(value)

        );

    });


    return safeClone(
        results.slice(0, limit)
    );

}


/* =========================================================
   17. STATISTICS ENGINE
========================================================= */

function getMathStatistics() {

    return {

        ...statistics,

        registeredSolvers:
            solverRegistry.size,

        historyRecords:
            mathHistory.length,

        successRate:

            statistics.totalExecutions > 0

                ? Number(

                    (

                        statistics.successfulExecutions /

                        statistics.totalExecutions *

                        100

                    ).toFixed(2)

                )

                : 0

    };

}


/* =========================================================
   18. CORE STATUS
========================================================= */

function getMathStatus() {

    return {

        name: CONFIG.name,

        version: VERSION,

        generation: GENERATION,

        status: "operational",

        initialized: true,

        solverCount:
            solverRegistry.size,

        formulaCount:
            FORMULAS.length,

        historyCount:
            mathHistory.length,

        solvers:
            getRegisteredSolvers(),

        statistics:
            getMathStatistics(),

        timestamp: now()

    };

}


function getCoreStatus() {

    return getMathStatus();

}


/* =========================================================
   19. CAPABILITIES
========================================================= */

function getMathCapabilities() {

    return {

        solverRegistry: true,

        solverAliases: true,

        solverExecution: true,

        resultNormalization: true,

        mathHistory: true,

        formulaSearch: true,

        solutionPlanning: true,

        executionStatistics: true,

        timeoutProtection:
            CONFIG.enableTimeout,

        offlineExecution: true,

        externalAIRequired: false

    };

}


/* =========================================================
   20. RESET ENGINE
========================================================= */

function resetMathCore(options = {}) {

    if (options.clearSolvers === true) {

        solverRegistry.clear();

    }


    if (options.clearHistory !== false) {

        mathHistory = [];

    }


    statistics.totalRegistrations = 0;

    statistics.successfulRegistrations = 0;

    statistics.failedRegistrations = 0;

    statistics.totalExecutions = 0;

    statistics.successfulExecutions = 0;

    statistics.failedExecutions = 0;

    statistics.totalExecutionTime = 0;

    statistics.averageExecutionTime = 0;

    statistics.lastRegistration = null;

    statistics.lastExecution = null;

    statistics.lastError = null;


    return true;

}


/* =========================================================
   21. COMPATIBILITY LAYER
========================================================= */

function getExecutionHistory(limit = 50) {

    return getMathHistory(limit);

}


function clearExecutionHistory() {

    return clearMathHistory();

}


function getStatistics() {

    return getMathStatistics();

}


/* =========================================================
   22. EXPORTS
========================================================= */

module.exports = {

    VERSION,

    GENERATION,

    CONFIG,


    // Solver Registry

    registerSolver,

    unregisterSolver,

    getSolver,

    hasSolver,

    getRegisteredSolvers,

    registerAlias,

    resolveSolverName,


    // Execution

    executeSolver,

    quickSolve,


    // History

    saveMathHistory,

    getMathHistory,

    getMathRecord,

    deleteMathRecord,

    clearMathHistory,


    // Planning

    buildSolutionPlan,


    // Formula

    searchFormulas,


    // Statistics

    getMathStatistics,

    getStatistics,


    // Status

    getMathStatus,

    getCoreStatus,

    getMathCapabilities,


    // Compatibility

    getExecutionHistory,

    clearExecutionHistory,


    // Utilities

    validateQuestion,

    normalizeResult,


    // Maintenance

    resetMathCore

};


/* =========================================================
   END OF AI UNIVERSE MATH CORE MAX V2
========================================================= */