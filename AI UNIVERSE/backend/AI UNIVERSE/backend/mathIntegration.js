"use strict";

/*
=========================================================
 AI UNIVERSE
 MATH INTEGRATION
 Kết nối Math Core và Math Solver
=========================================================
*/

const mathCore = require("./mathCore");
const mathSolver = require("./mathSolver");

/* =====================================================
   1. ĐĂNG KÝ BỘ GIẢI
===================================================== */

const registration = mathSolver.registerWithMathCore(
    mathCore
);

/* =====================================================
   2. XỬ LÝ CÂU HỎI TOÁN
===================================================== */

async function solveMath(question, options = {}) {

    if (
        typeof question !== "string" ||
        !question.trim()
    ) {
        throw new Error("Câu hỏi toán không hợp lệ.");
    }

    const result = await mathCore.executeSolver(
        "math_solver_2",
        question,
        options
    );

    return {
        success: true,

        engine: "AI UNIVERSE MATH SOLVER",

        version: "2.0.0",

        solver: result.solver,

        category: result.analysis.category,

        question: result.analysis.originalQuestion,

        result: result.result,

        timestamp: new Date().toISOString()
    };
}

/* =====================================================
   3. TRẠNG THÁI
===================================================== */

function getMathIntegrationStatus() {

    return {
        name: "AI UNIVERSE Math Integration",

        status: "connected",

        registration,

        mathCore: mathCore.getMathStatus(),

        capabilities: [
            "arithmetic",
            "algebra",
            "linear_equations",
            "quadratic_equations",
            "linear_systems",
            "solution_verification"
        ]
    };
}

/* =====================================================
   4. EXPORT
===================================================== */

module.exports = {
    solveMath,
    getMathIntegrationStatus
};