"use strict";

/* =========================================================
   AI UNIVERSE
   ADVANCED POLYNOMIAL ENGINE
   MAX V3 - Version 1.0.0

   FEATURES:
   - Polynomial degree 1-10
   - AST polynomial conversion
   - Polynomial arithmetic
   - Complex number arithmetic
   - Durand-Kerner root solver
   - Real and complex root classification
   - Residual validation
   - Numerical convergence checking
========================================================= */

const VERSION = "1.0.0";

const CONFIG = Object.freeze({
    maxDegree: 10,
    maxIterations: 2000,
    tolerance: 1e-12,
    validationTolerance: 1e-7,
    maxInputLength: 30000
});

/* =========================================================
   1. COMPLEX NUMBER ENGINE
========================================================= */

function complex(real = 0, imag = 0) {
    return {
        re: Number(real),
        im: Number(imag)
    };
}

function cAdd(a, b) {
    return complex(a.re + b.re, a.im + b.im);
}

function cSub(a, b) {
    return complex(a.re - b.re, a.im - b.im);
}

function cMul(a, b) {
    return complex(
        a.re * b.re - a.im * b.im,
        a.re * b.im + a.im * b.re
    );
}

function cDiv(a, b) {
    const denominator = b.re * b.re + b.im * b.im;

    if (denominator < Number.EPSILON) {
        throw new Error("Phép chia số phức cho 0.");
    }

    return complex(
        (a.re * b.re + a.im * b.im) / denominator,
        (a.im * b.re - a.re * b.im) / denominator
    );
}

function cAbs(a) {
    return Math.hypot(a.re, a.im);
}

function cPow(a, n) {
    let result = complex(1, 0);

    for (let i = 0; i < n; i++) {
        result = cMul(result, a);
    }

    return result;
}

function cFormat(a, precision = 10) {
    const re = clean(a.re, precision);
    const im = clean(a.im, precision);

    if (im === 0) return String(re);

    if (re === 0) return `${im}i`;

    return `${re}${im >= 0 ? "+" : ""}${im}i`;
}

function clean(value, precision = 12) {
    if (!Number.isFinite(value)) return value;

    const result = Number(value.toPrecision(precision));

    return Math.abs(result) < 1e-14 ? 0 : result;
}

/* =========================================================
   2. POLYNOMIAL UTILITIES

   [a0, a1, a2, ..., an]

   Represents:
   a0 + a1*x + a2*x^2 + ... + an*x^n
========================================================= */

function trim(poly) {
    const result = poly.slice();

    while (
        result.length > 1 &&
        Math.abs(result[result.length - 1]) < CONFIG.tolerance
    ) {
        result.pop();
    }

    return result;
}

function polynomialDegree(poly) {
    return trim(poly).length - 1;
}

function addPolynomial(a, b) {
    const length = Math.max(a.length, b.length);
    const result = Array(length).fill(0);

    for (let i = 0; i < length; i++) {
        result[i] = (a[i] || 0) + (b[i] || 0);
    }

    return trim(result);
}

function subtractPolynomial(a, b) {
    return addPolynomial(
        a,
        b.map(value => -value)
    );
}

function multiplyPolynomial(a, b) {
    const result = Array(
        a.length + b.length - 1
    ).fill(0);

    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
            result[i + j] += a[i] * b[j];
        }
    }

    return trim(result);
}

function scalePolynomial(poly, scalar) {
    return trim(poly.map(value => value * scalar));
}

function evaluatePolynomial(poly, x) {
    let result = 0;

    for (let i = poly.length - 1; i >= 0; i--) {
        result = result * x + poly[i];
    }

    return result;
}

function evaluateComplexPolynomial(poly, x) {
    let result = complex(0, 0);

    for (let i = poly.length - 1; i >= 0; i--) {
        result = cAdd(
            cMul(result, x),
            complex(poly[i], 0)
        );
    }

    return result;
}

/* =========================================================
   3. AST TO POLYNOMIAL

   Uses mathSolver parser.
========================================================= */

function astToPolynomial(node, variable = "x") {
    if (!node) {
        throw new Error("AST không hợp lệ.");
    }

    if (node.type === "number") {
        return [node.value];
    }

    if (node.type === "variable") {
        if (node.name === variable) {
            return [0, 1];
        }

        if (node.name === "pi") {
            return [Math.PI];
        }

        if (node.name === "e") {
            return [Math.E];
        }

        throw new Error(
            `Biến ${node.name} không được hỗ trợ.`
        );
    }

    if (node.type === "unary") {
        const p = astToPolynomial(
            node.argument,
            variable
        );

        return node.operator === "-"
            ? scalePolynomial(p, -1)
            : p;
    }

    if (node.type === "binary") {
        const a = astToPolynomial(node.left, variable);
        const b = astToPolynomial(node.right, variable);

        switch (node.operator) {
            case "+":
                return addPolynomial(a, b);

            case "-":
                return subtractPolynomial(a, b);

            case "*":
                return multiplyPolynomial(a, b);

            case "/":
                if (
                    b.length !== 1 ||
                    Math.abs(b[0]) < CONFIG.tolerance
                ) {
                    throw new Error(
                        "Phép chia đa thức chỉ hỗ trợ mẫu số hằng khác 0."
                    );
                }

                return scalePolynomial(a, 1 / b[0]);

            case "^": {
                if (
                    b.length !== 1 ||
                    !Number.isInteger(b[0]) ||
                    b[0] < 0 ||
                    b[0] > CONFIG.maxDegree
                ) {
                    throw new Error("Số mũ không hợp lệ.");
                }

                let result = [1];

                for (let i = 0; i < b[0]; i++) {
                    result = multiplyPolynomial(result, a);
                }

                return result;
            }

            default:
                throw new Error(
                    `Phép toán ${node.operator} không phải phép toán đa thức.`
                );
        }
    }

    throw new Error("Biểu thức không phải đa thức.");
}

/* =========================================================
   4. EQUATION PARSER
========================================================= */

function parsePolynomialEquation(
    equation,
    parser,
    variable = "x"
) {
    if (typeof parser !== "function") {
        throw new Error(
            "Thiếu parser từ mathSolver."
        );
    }

    const parts = String(equation).split("=");

    if (parts.length !== 2) {
        throw new Error(
            "Phương trình phải có đúng một dấu bằng."
        );
    }

    const left = astToPolynomial(
        parser(parts[0]),
        variable
    );

    const right = astToPolynomial(
        parser(parts[1]),
        variable
    );

    const polynomial = trim(
        subtractPolynomial(left, right)
    );

    if (polynomial.length - 1 > CONFIG.maxDegree) {
        throw new Error(
            `Chỉ hỗ trợ đa thức đến bậc ${CONFIG.maxDegree}.`
        );
    }

    return polynomial;
}

/* =========================================================
   5. CAUCHY ROOT BOUND
========================================================= */

function calculateRootBound(poly) {
    const degree = polynomialDegree(poly);

    if (degree <= 0) return 1;

    const leading = Math.abs(poly[degree]);

    let maximum = 0;

    for (let i = 0; i < degree; i++) {
        maximum = Math.max(
            maximum,
            Math.abs(poly[i]) / leading
        );
    }

    return 1 + maximum;
}

/* =========================================================
   6. DURAND-KERNER ROOT SOLVER

   Finds all complex roots numerically.
========================================================= */

function solveDurandKerner(poly, options = {}) {
    poly = trim(poly);

    const degree = polynomialDegree(poly);

    if (degree < 1) {
        throw new Error(
            "Đa thức phải có bậc ít nhất là 1."
        );
    }

    if (degree > CONFIG.maxDegree) {
        throw new Error(
            `Vượt quá bậc tối đa ${CONFIG.maxDegree}.`
        );
    }

    const leading = poly[degree];

    if (Math.abs(leading) < CONFIG.tolerance) {
        throw new Error(
            "Hệ số bậc cao nhất không hợp lệ."
        );
    }

    const normalized = poly.map(
        value => value / leading
    );

    const iterations = Math.min(
        CONFIG.maxIterations,
        Math.max(
            50,
            Number(options.maxIterations) ||
            CONFIG.maxIterations
        )
    );

    const tolerance = Number(options.tolerance) > 0
        ? Number(options.tolerance)
        : CONFIG.tolerance;

    const radius = calculateRootBound(normalized);

    let roots = [];

    for (let i = 0; i < degree; i++) {
        const angle =
            2 * Math.PI * (i + 0.25) / degree;

        roots.push(
            complex(
                radius * Math.cos(angle),
                radius * Math.sin(angle)
            )
        );
    }

    let converged = false;
    let completedIterations = 0;

    for (let iteration = 0; iteration < iterations; iteration++) {
        let maximumChange = 0;

        const nextRoots = roots.map(
            root => complex(root.re, root.im)
        );

        for (let i = 0; i < degree; i++) {
            let denominator = complex(1, 0);

            for (let j = 0; j < degree; j++) {
                if (i === j) continue;

                denominator = cMul(
                    denominator,
                    cSub(roots[i], roots[j])
                );
            }

            if (cAbs(denominator) < 1e-25) {
                denominator = cAdd(
                    denominator,
                    complex(1e-12, 1e-12)
                );
            }

            const numerator = evaluateComplexPolynomial(
                normalized,
                roots[i]
            );

            const correction = cDiv(
                numerator,
                denominator
            );

            nextRoots[i] = cSub(
                roots[i],
                correction
            );

            maximumChange = Math.max(
                maximumChange,
                cAbs(correction)
            );
        }

        roots = nextRoots;
        completedIterations = iteration + 1;

        if (maximumChange < tolerance) {
            converged = true;
            break;
        }
    }

    const results = roots.map(root => {
        const residual = cAbs(
            evaluateComplexPolynomial(normalized, root)
        );

        return {
            real: clean(root.re),
            imaginary: clean(root.im),
            residual: clean(residual),
            formatted: cFormat(root)
        };
    });

    return {
        success: true,
        degree,
        roots: results,
        converged,
        iterations: completedIterations,
        method: "Durand-Kerner",
        normalizedCoefficients: normalized
    };
}

/* =========================================================
   7. REAL ROOT CLASSIFICATION
========================================================= */

function classifyRoots(result, tolerance = 1e-7) {
    const realRoots = [];
    const complexRoots = [];

    for (const root of result.roots) {
        if (Math.abs(root.imaginary) <= tolerance) {
            realRoots.push(
                clean(root.real)
            );
        } else {
            complexRoots.push(root);
        }
    }

    realRoots.sort((a, b) => a - b);

    return {
        ...result,
        realRoots,
        complexRoots,
        realRootCount: realRoots.length,
        complexRootCount: complexRoots.length
    };
}

/* =========================================================
   8. ROOT VALIDATION
========================================================= */

function validateRoots(poly, roots) {
    return roots.map(root => {
        const value = complex(
            root.real,
            root.imaginary
        );

        const residual = cAbs(
            evaluateComplexPolynomial(poly, value)
        );

        return {
            ...root,
            residual: clean(residual),
            valid: residual <= CONFIG.validationTolerance
        };
    });
}

/* =========================================================
   9. MAIN SOLVER
========================================================= */

function solvePolynomialEquation(
    equation,
    parser,
    options = {}
) {
    if (String(equation).length > CONFIG.maxInputLength) {
        throw new Error("Phương trình vượt quá giới hạn.");
    }

    const variable = options.variable || "x";

    const polynomial = parsePolynomialEquation(
        equation,
        parser,
        variable
    );

    const degree = polynomialDegree(polynomial);

    if (degree === 0) {
        if (Math.abs(polynomial[0]) < CONFIG.tolerance) {
            return {
                success: true,
                degree: 0,
                type: "identity",
                conclusion: "Phương trình có vô số nghiệm."
            };
        }

        return {
            success: true,
            degree: 0,
            type: "contradiction",
            conclusion: "Phương trình vô nghiệm."
        };
    }

    const numerical = solveDurandKerner(
        polynomial,
        options
    );

    const classified = classifyRoots(numerical);

    const validatedRoots = validateRoots(
        polynomial,
        classified.roots
    );

    return {
        ...classified,

        variable,

        equation,

        coefficients: polynomial,

        validatedRoots,

        allValidated: validatedRoots.every(
            root => root.valid
        ),

        conclusion: classified.realRootCount === 0
            ? "Không tìm thấy nghiệm thực trong kết quả số."
            : `Tìm được ${classified.realRootCount} nghiệm thực (tính cả bội số nếu thuật toán hội tụ đúng).`
    };
}

/* =========================================================
   10. STATUS
========================================================= */

function getPolynomialEngineStatus() {
    return {
        name: "Advanced Polynomial Engine",
        version: VERSION,
        status: "operational",
        maxDegree: CONFIG.maxDegree,
        method: "Durand-Kerner",
        complexNumbers: true,
        rootValidation: true
    };
}

/* =========================================================
   11. EXPORTS
========================================================= */

module.exports = {
    VERSION,
    CONFIG,

    complex,
    cAdd,
    cSub,
    cMul,
    cDiv,
    cAbs,
    cPow,
    cFormat,

    trim,
    polynomialDegree,
    addPolynomial,
    subtractPolynomial,
    multiplyPolynomial,
    scalePolynomial,

    evaluatePolynomial,
    evaluateComplexPolynomial,

    astToPolynomial,
    parsePolynomialEquation,

    calculateRootBound,
    solveDurandKerner,
    classifyRoots,
    validateRoots,

    solvePolynomialEquation,
    getPolynomialEngineStatus
};