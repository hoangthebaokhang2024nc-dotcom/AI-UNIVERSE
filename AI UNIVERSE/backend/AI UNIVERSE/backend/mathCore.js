"use strict";

/* =========================================================
   AI UNIVERSE — MATH CORE
   Version: 1.0.0

   Trung tâm điều phối toán học.
   Không tự nhận đã giải được bài nếu chưa có
   bộ giải hoặc công cụ tính toán tương ứng.
========================================================= */

const crypto = require("crypto");

/* =========================================================
   1. CONFIGURATION
========================================================= */

const CONFIG = {
    MAX_INPUT_LENGTH: 20000,
    MAX_STEPS: 100,
    MAX_HISTORY: 500,
    MAX_FORMULAS: 10000,
    MAX_SOLVERS: 100
};

const solvers = new Map();
const formulas = new Map();
const mathHistory = new Map();

/* =========================================================
   2. UTILITIES
========================================================= */

function createId() {
    return crypto.randomUUID();
}

function cleanText(value) {
    return String(value ?? "").trim();
}

function limitText(value, max = CONFIG.MAX_INPUT_LENGTH) {
    return cleanText(value).slice(0, max);
}

function now() {
    return new Date().toISOString();
}

/* =========================================================
   3. MATHEMATICS CATEGORIES
========================================================= */

const CATEGORIES = {
    algebra: [
        "đại số",
        "phương trình",
        "bất phương trình",
        "hệ phương trình",
        "đa thức",
        "logarit",
        "mũ"
    ],

    geometry: [
        "hình học",
        "tam giác",
        "đường tròn",
        "mặt phẳng",
        "mặt cầu",
        "đường thẳng",
        "o xyz",
        "oxyz"
    ],

    vector: [
        "vectơ",
        "vector",
        "tích vô hướng",
        "tích có hướng",
        "độ dài vectơ"
    ],

    calculus: [
        "đạo hàm",
        "nguyên hàm",
        "tích phân",
        "giới hạn",
        "liên tục"
    ],

    probability: [
        "xác suất",
        "thống kê",
        "biến cố",
        "phân phối",
        "trung bình",
        "phương sai"
    ],

    trigonometry: [
        "lượng giác",
        "sin",
        "cos",
        "tan",
        "cot"
    ],

    optimization: [
        "tối ưu",
        "giá trị lớn nhất",
        "giá trị nhỏ nhất",
        "cực đại",
        "cực tiểu",
        "lợi nhuận",
        "chi phí"
    ]
};

/* =========================================================
   4. DETECT MATH CATEGORY
========================================================= */

function detectMathCategory(question) {
    const text = cleanText(question).toLowerCase();

    const scores = Object.entries(CATEGORIES).map(
        ([category, keywords]) => ({
            category,
            score: keywords.filter(keyword =>
                text.includes(keyword)
            ).length
        })
    );

    scores.sort((a, b) => b.score - a.score);

    return scores[0].score > 0
        ? scores[0].category
        : "general";
}

/* =========================================================
   5. ANALYZE MATH QUESTION
========================================================= */

function analyzeMathQuestion(question) {
    const text = limitText(question);

    if (!text) {
        throw new Error("Đề toán không được để trống.");
    }

    const category = detectMathCategory(text);

    const hasNumbers = /\d/.test(text);

    const hasCoordinates =
        /\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?/.test(text);

    const hasVector =
        /vectơ|vector|→|\\vec|\\overrightarrow/i.test(text);

    const hasEquation =
        /[=<>≤≥]/.test(text);

    return {
        id: createId(),
        originalQuestion: text,
        category,
        features: {
            hasNumbers,
            hasCoordinates,
            hasVector,
            hasEquation
        },
        analyzedAt: now()
    };
}

/* =========================================================
   6. MATHEMATICAL FORMULA DATABASE
========================================================= */

function registerFormula(options = {}) {
    if (formulas.size >= CONFIG.MAX_FORMULAS) {
        throw new Error("Đã đạt giới hạn công thức.");
    }

    const name = cleanText(options.name);
    const expression = cleanText(options.expression);

    if (!name || !expression) {
        throw new Error("Tên và biểu thức công thức là bắt buộc.");
    }

    const formula = {
        id: options.id || createId(),
        name,
        category: cleanText(options.category) || "general",
        expression,
        latex: cleanText(options.latex) || expression,
        description: cleanText(options.description),
        variables: Array.isArray(options.variables)
            ? options.variables.map(cleanText)
            : [],
        createdAt: now()
    };

    formulas.set(formula.id, formula);

    return { ...formula };
}

function getFormula(id) {
    const formula = formulas.get(id);

    return formula ? { ...formula } : null;
}

function searchFormulas(query, options = {}) {
    const text = cleanText(query).toLowerCase();

    const category = cleanText(options.category);

    return Array.from(formulas.values())
        .filter(formula => {
            const matchesCategory =
                !category || formula.category === category;

            const searchable = [
                formula.name,
                formula.expression,
                formula.description,
                formula.category
            ].join(" ").toLowerCase();

            return matchesCategory &&
                (!text || searchable.includes(text));
        })
        .slice(0, options.limit || 50)
        .map(formula => ({ ...formula }));
}

function deleteFormula(id) {
    return formulas.delete(id);
}

/* =========================================================
   7. DEFAULT FORMULAS
========================================================= */

const DEFAULT_FORMULAS = [
    {
        name: "Đạo hàm lũy thừa",
        category: "calculus",
        expression: "(x^n)' = n*x^(n-1)",
        latex: "\\\\left(x^n\\\\right)'=nx^{n-1}",
        description: "Đạo hàm của hàm số lũy thừa."
    },
    {
        name: "Đạo hàm hàm số mũ",
        category: "calculus",
        expression: "(e^x)' = e^x",
        latex: "\\\\left(e^x\\\\right)'=e^x",
        description: "Đạo hàm của hàm số mũ cơ số e."
    },
    {
        name: "Đạo hàm hàm logarit",
        category: "calculus",
        expression: "(ln x)' = 1/x",
        latex: "\\\\left(\\\\ln x\\\\right)'=\\\\frac{1}{x}",
        description: "Đạo hàm của logarit tự nhiên."
    },
    {
        name: "Nguyên hàm lũy thừa",
        category: "calculus",
        expression: "∫x^n dx = x^(n+1)/(n+1) + C",
        latex: "\\\\int x^n dx=\\\\frac{x^{n+1}}{n+1}+C",
        description: "Với n khác -1."
    },
    {
        name: "Tích vô hướng",
        category: "vector",
        expression: "a.b = |a|*|b|*cos(theta)",
        latex: "\\\\vec a\\\\cdot\\\\vec b=|\\\\vec a||\\\\vec b|\\\\cos\\\\theta",
        description: "Công thức tích vô hướng hai vectơ."
    },
    {
        name: "Độ dài vectơ Oxyz",
        category: "vector",
        expression: "|a| = sqrt(x^2+y^2+z^2)",
        latex: "|\\\\vec a|=\\\\sqrt{x^2+y^2+z^2}",
        description: "Độ dài vectơ trong không gian."
    },
    {
        name: "Khoảng cách hai điểm Oxyz",
        category: "geometry",
        expression: "AB = sqrt((x2-x1)^2+(y2-y1)^2+(z2-z1)^2)",
        latex: "AB=\\\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2+(z_2-z_1)^2}",
        description: "Khoảng cách giữa hai điểm trong không gian."
    },
    {
        name: "Phương trình mặt cầu",
        category: "geometry",
        expression: "(x-a)^2+(y-b)^2+(z-c)^2=R^2",
        latex: "(x-a)^2+(y-b)^2+(z-c)^2=R^2",
        description: "Mặt cầu tâm I(a,b,c), bán kính R."
    },
    {
        name: "Định lý Pythagoras",
        category: "geometry",
        expression: "a^2+b^2=c^2",
        latex: "a^2+b^2=c^2",
        description: "Áp dụng cho tam giác vuông."
    },
    {
        name: "Xác suất cổ điển",
        category: "probability",
        expression: "P(A)=n(A)/n(Omega)",
        latex: "P(A)=\\\\frac{n(A)}{n(\\\\Omega)}",
        description: "Khi các kết quả đồng khả năng."
    },
    {
        name: "Đạo hàm sin",
        category: "calculus",
        expression: "(sin x)' = cos x",
        latex: "\\\\left(\\\\sin x\\\\right)'=\\\\cos x",
        description: "Đạo hàm hàm sin."
    },
    {
        name: "Đạo hàm cos",
        category: "calculus",
        expression: "(cos x)' = -sin x",
        latex: "\\\\left(\\\\cos x\\\\right)'=-\\\\sin x",
        description: "Đạo hàm hàm cos."
    }
];

for (const formula of DEFAULT_FORMULAS) {
    registerFormula(formula);
}

/* =========================================================
   8. REGISTER SOLVER
========================================================= */

function registerSolver(name, handler, options = {}) {
    const solverName = cleanText(name);

    if (!solverName) {
        throw new Error("Tên bộ giải không hợp lệ.");
    }

    if (typeof handler !== "function") {
        throw new Error("Solver phải là một hàm.");
    }

    if (
        !solvers.has(solverName) &&
        solvers.size >= CONFIG.MAX_SOLVERS
    ) {
        throw new Error("Đã đạt giới hạn bộ giải.");
    }

    solvers.set(solverName, {
        name: solverName,
        handler,
        categories: Array.isArray(options.categories)
            ? options.categories
            : ["general"],
        enabled: options.enabled !== false,
        description: cleanText(options.description),
        registeredAt: now()
    });

    return {
        success: true,
        name: solverName
    };
}

function unregisterSolver(name) {
    return solvers.delete(cleanText(name));
}

function listSolvers() {
    return Array.from(solvers.values()).map(solver => ({
        name: solver.name,
        categories: solver.categories,
        enabled: solver.enabled,
        description: solver.description
    }));
}

/* =========================================================
   9. EXECUTE SOLVER
========================================================= */

async function executeSolver(name, question, options = {}) {
    const solver = solvers.get(cleanText(name));

    if (!solver || !solver.enabled) {
        throw new Error("Bộ giải không tồn tại hoặc đang bị tắt.");
    }

    const analysis = analyzeMathQuestion(question);

    const result = await solver.handler({
        question: analysis.originalQuestion,
        category: analysis.category,
        features: analysis.features,
        options
    });

    if (!result || typeof result !== "object") {
        throw new Error("Bộ giải trả về kết quả không hợp lệ.");
    }

    return {
        success: true,
        solver: solver.name,
        analysis,
        result
    };
}

/* =========================================================
   10. FIND SOLVER
========================================================= */

function findSolvers(category) {
    const target = cleanText(category);

    return Array.from(solvers.values())
        .filter(solver =>
            solver.enabled &&
            (
                solver.categories.includes(target) ||
                solver.categories.includes("general")
            )
        )
        .map(solver => ({
            name: solver.name,
            categories: solver.categories,
            description: solver.description
        }));
}

/* =========================================================
   11. BUILD SOLUTION PLAN
========================================================= */

function buildSolutionPlan(question, options = {}) {
    const analysis = analyzeMathQuestion(question);

    const customSteps = Array.isArray(options.steps)
        ? options.steps
        : [];

    const steps = customSteps.length
        ? customSteps
        : [
            "Đọc kỹ đề bài và xác định yêu cầu.",
            "Xác định dữ kiện đã cho.",
            "Xác định kiến thức và công thức liên quan.",
            "Xây dựng phương pháp giải.",
            "Thực hiện các phép biến đổi và tính toán.",
            "Kiểm tra điều kiện và kết quả.",
            "Kết luận."
        ];

    return {
        id: createId(),
        question: analysis.originalQuestion,
        category: analysis.category,
        steps: steps.slice(0, CONFIG.MAX_STEPS).map(
            (step, index) => ({
                number: index + 1,
                description: cleanText(step),
                status: "pending"
            })
        ),
        status: "planned",
        createdAt: now()
    };
}

/* =========================================================
   12. VERIFY RESULT
========================================================= */

function verifyResult(options = {}) {
    const answer = cleanText(options.answer);
    const explanation = cleanText(options.explanation);

    const checks = {
        hasAnswer: answer.length > 0,
        hasExplanation: explanation.length > 0,
        hasSources: Array.isArray(options.sources)
            ? options.sources.length > 0
            : false,
        hasCalculation: options.hasCalculation === true
    };

    const passed = Object.values(checks)
        .filter(Boolean).length;

    return {
        checks,
        score: Math.round(
            passed / Object.keys(checks).length * 100
        ),
        status: passed === 4
            ? "complete"
            : "needs_review",
        warning:
            "Đây chỉ là kiểm tra cấu trúc, không chứng minh đáp án đúng."
    };
}

/* =========================================================
   13. LATEX UTILITIES
========================================================= */

function createLatex(expression, options = {}) {
    const value = cleanText(expression);

    if (!value) {
        throw new Error("Biểu thức toán học đang trống.");
    }

    const display = options.display !== false;

    return {
        latex: value,
        formatted: display
            ? `\\[${value}\\]`
            : `\\(${value}\\)`,
        display
    };
}

/* =========================================================
   14. MATH HISTORY
========================================================= */

function saveMathHistory(record) {
    mathHistory.set(record.id, record);

    while (mathHistory.size > CONFIG.MAX_HISTORY) {
        const oldest = mathHistory.keys().next().value;
        mathHistory.delete(oldest);
    }
}

function getMathHistory(limit = 50) {
    return Array.from(mathHistory.values())
        .slice(-Math.max(1, limit))
        .reverse();
}

function getMathRecord(id) {
    return mathHistory.get(id) || null;
}

function deleteMathRecord(id) {
    return mathHistory.delete(id);
}

function clearMathHistory() {
    mathHistory.clear();
    return true;
}

/* =========================================================
   15. MATH CORE STATUS
========================================================= */

function getMathStatus() {
    return {
        name: "AI Universe Math Core",
        version: "1.0.0",
        status: "ready",

        formulaCount: formulas.size,
        solverCount: solvers.size,
        historyCount: mathHistory.size,

        categories: Object.keys(CATEGORIES),

        capabilities: [
            "math_question_analysis",
            "category_detection",
            "formula_database",
            "solver_registration",
            "solver_execution",
            "solution_planning",
            "result_structure_verification",
            "latex_generation",
            "math_history"
        ],

        limitations: [
            "Không tự giải bài nếu chưa có solver.",
            "Chưa có hệ thống CAS tích hợp.",
            "Kiểm tra kết quả hiện chỉ kiểm tra cấu trúc."
        ]
    };
}

/* =========================================================
   16. EXPORT
========================================================= */

module.exports = {
    CONFIG,
    CATEGORIES,

    detectMathCategory,
    analyzeMathQuestion,

    registerFormula,
    getFormula,
    searchFormulas,
    deleteFormula,

    registerSolver,
    unregisterSolver,
    listSolvers,
    findSolvers,
    executeSolver,

    buildSolutionPlan,
    verifyResult,

    createLatex,

    saveMathHistory,
    getMathHistory,
    getMathRecord,
    deleteMathRecord,
    clearMathHistory,

    getMathStatus
};