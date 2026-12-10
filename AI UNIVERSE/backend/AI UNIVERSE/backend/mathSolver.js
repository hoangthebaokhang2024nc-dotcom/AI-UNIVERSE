"use strict";

/*
=========================================================
 AI UNIVERSE - MATH SOLVER 2.0
 Bộ giải toán độc lập
 Không sử dụng eval()
=========================================================
*/

const MAX_DEGREE = 2;
const EPSILON = 1e-9;

/* =====================================================
   1. TIỆN ÍCH ĐẠI SỐ
===================================================== */

function cleanNumber(value) {
    if (Math.abs(value) < EPSILON) return 0;

    const rounded = Number(value.toPrecision(12));

    return rounded;
}

function createPolynomial(value = 0) {
    return new Map([["0,0", value]]);
}

function variablePolynomial(variable) {
    if (variable === "x") {
        return new Map([
            ["1,0", 1]
        ]);
    }

    if (variable === "y") {
        return new Map([
            ["0,1", 1]
        ]);
    }

    throw new Error("Biến không được hỗ trợ.");
}

function getTerm(key) {
    const [x, y] = key.split(",").map(Number);

    return { x, y };
}

function addTerm(result, key, value) {
    const current = result.get(key) || 0;
    const next = cleanNumber(current + value);

    if (Math.abs(next) < EPSILON) {
        result.delete(key);
    } else {
        result.set(key, next);
    }
}

function addPolynomials(a, b) {
    const result = new Map(a);

    for (const [key, value] of b) {
        addTerm(result, key, value);
    }

    return result;
}

function subtractPolynomials(a, b) {
    const result = new Map(a);

    for (const [key, value] of b) {
        addTerm(result, key, -value);
    }

    return result;
}

function multiplyPolynomials(a, b) {
    const result = new Map();

    for (const [keyA, valueA] of a) {
        const termA = getTerm(keyA);

        for (const [keyB, valueB] of b) {
            const termB = getTerm(keyB);

            const x = termA.x + termB.x;
            const y = termA.y + termB.y;

            if (x + y > MAX_DEGREE) {
                throw new Error(
                    "Biểu thức vượt quá phạm vi đa thức bậc hai."
                );
            }

            addTerm(
                result,
                `${x},${y}`,
                valueA * valueB
            );
        }
    }

    return result;
}

function dividePolynomials(a, b) {
    if (b.size !== 1 || !b.has("0,0")) {
        throw new Error(
            "Hiện chưa hỗ trợ chia cho biểu thức chứa biến."
        );
    }

    const divisor = b.get("0,0");

    if (Math.abs(divisor) < EPSILON) {
        throw new Error("Không thể chia cho 0.");
    }

    const result = new Map();

    for (const [key, value] of a) {
        result.set(key, cleanNumber(value / divisor));
    }

    return result;
}

function powerPolynomial(a, exponent) {
    if (!Number.isInteger(exponent) || exponent < 0 || exponent > 2) {
        throw new Error(
            "Chỉ hỗ trợ số mũ nguyên từ 0 đến 2."
        );
    }

    if (exponent === 0) {
        return createPolynomial(1);
    }

    if (exponent === 1) {
        return new Map(a);
    }

    return multiplyPolynomials(a, a);
}

/* =====================================================
   2. BỘ PHÂN TÍCH BIỂU THỨC
===================================================== */

function tokenize(expression) {
    const input = expression
        .replace(/,/g, ".")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")
        .replace(/\s+/g, "");

    const tokens = [];

    let index = 0;

    while (index < input.length) {
        const remaining = input.slice(index);

        const numberMatch = remaining.match(
            /^(?:\d+(?:\.\d*)?|\.\d+)/
        );

        if (numberMatch) {
            tokens.push({
                type: "number",
                value: Number(numberMatch[0])
            });

            index += numberMatch[0].length;
            continue;
        }

        const identifierMatch = remaining.match(/^[a-zA-Z]+/);

        if (identifierMatch) {
            tokens.push({
                type: "identifier",
                value: identifierMatch[0].toLowerCase()
            });

            index += identifierMatch[0].length;
            continue;
        }

        const character = input[index];

        if ("+-*/^()".includes(character)) {
            tokens.push({
                type: "operator",
                value: character
            });

            index++;
            continue;
        }

        throw new Error(
            `Ký tự không được hỗ trợ: ${character}`
        );
    }

    return tokens;
}

function parseExpression(tokens) {
    let position = 0;

    function peek() {
        return tokens[position];
    }

    function consume(value) {
        const token = peek();

        if (!token || token.value !== value) {
            throw new Error(
                `Thiếu ký hiệu ${value}.`
            );
        }

        position++;
        return token;
    }

    function isPrimaryStart(token) {
        if (!token) return false;

        return (
            token.type === "number" ||
            token.type === "identifier" ||
            token.value === "("
        );
    }

    function parsePrimary() {
        const token = peek();

        if (!token) {
            throw new Error("Biểu thức chưa hoàn chỉnh.");
        }

        if (token.value === "+") {
            position++;
            return parsePrimary();
        }

        if (token.value === "-") {
            position++;

            const value = parsePrimary();

            return multiplyPolynomials(
                createPolynomial(-1),
                value
            );
        }

        if (token.type === "number") {
            position++;
            return createPolynomial(token.value);
        }

        if (token.type === "identifier") {
            position++;

            if (token.value === "x" || token.value === "y") {
                return variablePolynomial(token.value);
            }

            if (token.value === "sqrt") {
                consume("(");

                const value = parseAddSubtract();

                consume(")");

                if (
                    value.size > 1 ||
                    !value.has("0,0")
                ) {
                    throw new Error(
                        "Chỉ hỗ trợ căn bậc hai của hằng số."
                    );
                }

                const number = value.get("0,0");

                if (number < 0) {
                    throw new Error(
                        "Không thể tính căn bậc hai của số âm trong phạm vi này."
                    );
                }

                return createPolynomial(Math.sqrt(number));
            }

            throw new Error(
                `Không nhận diện được ký hiệu: ${token.value}`
            );
        }

        if (token.value === "(") {
            position++;

            const value = parseAddSubtract();

            consume(")");

            return value;
        }

        throw new Error("Không thể phân tích biểu thức.");
    }

    function parsePower() {
        let value = parsePrimary();

        if (peek() && peek().value === "^") {
            position++;

            const exponent = parsePrimary();

            if (
                exponent.size !== 1 ||
                !exponent.has("0,0")
            ) {
                throw new Error("Số mũ phải là hằng số.");
            }

            value = powerPolynomial(
                value,
                exponent.get("0,0")
            );
        }

        return value;
    }

    function parseMultiplyDivide() {
        let value = parsePower();

        while (peek()) {
            const token = peek();

            if (token.value === "*") {
                position++;

                value = multiplyPolynomials(
                    value,
                    parsePower()
                );

                continue;
            }

            if (token.value === "/") {
                position++;

                value = dividePolynomials(
                    value,
                    parsePower()
                );

                continue;
            }

            /*
             Hỗ trợ phép nhân viết liền:
             2x, 3(x+1), (x+1)(x+2)
            */

            if (isPrimaryStart(token)) {
                value = multiplyPolynomials(
                    value,
                    parsePower()
                );

                continue;
            }

            break;
        }

        return value;
    }

    function parseAddSubtract() {
        let value = parseMultiplyDivide();

        while (peek()) {
            const token = peek();

            if (token.value === "+") {
                position++;

                value = addPolynomials(
                    value,
                    parseMultiplyDivide()
                );

                continue;
            }

            if (token.value === "-") {
                position++;

                value = subtractPolynomials(
                    value,
                    parseMultiplyDivide()
                );

                continue;
            }

            break;
        }

        return value;
    }

    const result = parseAddSubtract();

    if (position !== tokens.length) {
        throw new Error(
            "Còn ký hiệu chưa được xử lý trong biểu thức."
        );
    }

    return result;
}

function parseMathExpression(expression) {
    return parseExpression(tokenize(expression));
}

/* =====================================================
   3. HIỂN THỊ ĐA THỨC
===================================================== */

function formatPolynomial(polynomial) {
    const terms = [];

    const entries = [...polynomial.entries()].sort(
        (a, b) => {
            const A = getTerm(a[0]);
            const B = getTerm(b[0]);

            return (B.x + B.y) - (A.x + A.y);
        }
    );

    for (const [key, coefficient] of entries) {
        const term = getTerm(key);

        if (Math.abs(coefficient) < EPSILON) {
            continue;
        }

        let variablePart = "";

        if (term.x > 0) {
            variablePart += "x";

            if (term.x > 1) {
                variablePart += `^${term.x}`;
            }
        }

        if (term.y > 0) {
            variablePart += "y";

            if (term.y > 1) {
                variablePart += `^${term.y}`;
            }
        }

        const absValue = Math.abs(coefficient);

        let valuePart = "";

        if (variablePart) {
            valuePart =
                absValue === 1
                    ? variablePart
                    : `${absValue}${variablePart}`;
        } else {
            valuePart = String(absValue);
        }

        if (terms.length === 0) {
            terms.push(
                coefficient < 0
                    ? `-${valuePart}`
                    : valuePart
            );
        } else {
            terms.push(
                coefficient < 0
                    ? `- ${valuePart}`
                    : `+ ${valuePart}`
            );
        }
    }

    return terms.length
        ? terms.join(" ")
        : "0";
}

/* =====================================================
   4. GIẢI PHƯƠNG TRÌNH MỘT ẨN
===================================================== */

function getXCoefficients(polynomial) {
    const a = polynomial.get("2,0") || 0;
    const b = polynomial.get("1,0") || 0;
    const c = polynomial.get("0,0") || 0;

    for (const key of polynomial.keys()) {
        const term = getTerm(key);

        if (term.y !== 0) {
            throw new Error(
                "Phương trình này có nhiều hơn một biến."
            );
        }

        if (term.x > 2) {
            throw new Error(
                "Chỉ hỗ trợ phương trình bậc hai trở xuống."
            );
        }
    }

    return { a, b, c };
}

function solveLinearEquation(a, b, c) {
    if (Math.abs(a) < EPSILON) {
        if (Math.abs(b - c) < EPSILON) {
            return {
                type: "infinite",
                answer: "Phương trình có vô số nghiệm."
            };
        }

        return {
            type: "none",
            answer: "Phương trình vô nghiệm."
        };
    }

    const x = cleanNumber((c - b) / a);

    return {
        type: "one",
        roots: [x],
        answer: `x = ${x}`
    };
}

function solveQuadraticEquation(a, b, c) {
    if (Math.abs(a) < EPSILON) {
        return solveLinearEquation(b, c, 0);
    }

    const delta = cleanNumber(
        b * b - 4 * a * c
    );

    if (delta < -EPSILON) {
        return {
            type: "none",
            delta,
            answer: "Phương trình vô nghiệm thực."
        };
    }

    if (Math.abs(delta) < EPSILON) {
        const x = cleanNumber(-b / (2 * a));

        return {
            type: "one",
            delta: 0,
            roots: [x],
            answer: `Phương trình có nghiệm kép x = ${x}`
        };
    }

    const sqrtDelta = Math.sqrt(delta);

    const x1 = cleanNumber(
        (-b + sqrtDelta) / (2 * a)
    );

    const x2 = cleanNumber(
        (-b - sqrtDelta) / (2 * a)
    );

    return {
        type: "two",
        delta,
        roots: [x1, x2],
        answer: `x₁ = ${x1}; x₂ = ${x2}`
    };
}

/* =====================================================
   5. GIẢI HỆ PHƯƠNG TRÌNH 2 ẨN
===================================================== */

function getLinearCoefficients(polynomial) {
    let a = 0;
    let b = 0;
    let c = 0;

    for (const [key, value] of polynomial) {
        const term = getTerm(key);

        if (term.x === 1 && term.y === 0) {
            a += value;
        } else if (term.x === 0 && term.y === 1) {
            b += value;
        } else if (term.x === 0 && term.y === 0) {
            c += value;
        } else {
            throw new Error(
                "Hệ phương trình chỉ hỗ trợ dạng bậc nhất."
            );
        }
    }

    return {
        a: cleanNumber(a),
        b: cleanNumber(b),
        c: cleanNumber(c)
    };
}

function solveLinearSystem(equation1, equation2) {
    const A = getLinearCoefficients(equation1);
    const B = getLinearCoefficients(equation2);

    const determinant =
        A.a * B.b - B.a * A.b;

    const determinantX =
        -A.c * B.b + B.c * A.b;

    const determinantY =
        A.a * -B.c - B.a * -A.c;

    if (Math.abs(determinant) < EPSILON) {
        return {
            type: "special",
            answer:
                "Hệ không có nghiệm duy nhất. Cần xét thêm điều kiện để xác định hệ vô nghiệm hay vô số nghiệm."
        };
    }

    const x = cleanNumber(
        determinantX / determinant
    );

    const y = cleanNumber(
        determinantY / determinant
    );

    return {
        type: "one",
        roots: { x, y },
        answer: `x = ${x}; y = ${y}`
    };
}

/* =====================================================
   6. KIỂM TRA NGHIỆM
===================================================== */

function verifySingleVariable(polynomial, x) {
    let result = 0;

    for (const [key, value] of polynomial) {
        const term = getTerm(key);

        result += value * Math.pow(x, term.x);
    }

    return Math.abs(result) < 1e-7;
}

function verifySystem(equation1, equation2, x, y) {
    function evaluate(polynomial) {
        let result = 0;

        for (const [key, value] of polynomial) {
            const term = getTerm(key);

            result +=
                value *
                Math.pow(x, term.x) *
                Math.pow(y, term.y);
        }

        return result;
    }

    return (
        Math.abs(evaluate(equation1)) < 1e-7 &&
        Math.abs(evaluate(equation2)) < 1e-7
    );
}

/* =====================================================
   7. NHẬN DIỆN CÂU HỎI
===================================================== */

function cleanQuestion(question) {
    return String(question || "")
        .replace(/,/g, ".")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")
        .replace(/\s+/g, " ")
        .trim();
}

function extractEquations(question) {
    const matches = question.match(/[^;]+=[^;]+/g);

    if (!matches) return [];

    return matches
        .map(item => item.trim())
        .filter(Boolean);
}

function parseEquation(equation) {
    const parts = equation.split("=");

    if (parts.length !== 2) {
        throw new Error(
            "Phương trình phải có đúng một dấu bằng."
        );
    }

    const left = parseMathExpression(parts[0]);
    const right = parseMathExpression(parts[1]);

    return subtractPolynomials(left, right);
}

/* =====================================================
   8. BỘ GIẢI TỔNG HỢP
===================================================== */

function solveMathQuestion(question) {
    try {
        const input = cleanQuestion(question);

        if (!input) {
            throw new Error("Bạn chưa nhập bài toán.");
        }

        const equations = extractEquations(input);

        /* HỆ PHƯƠNG TRÌNH */

        if (equations.length >= 2) {
            const equation1 = parseEquation(equations[0]);
            const equation2 = parseEquation(equations[1]);

            const result = solveLinearSystem(
                equation1,
                equation2
            );

            if (result.type === "one") {
                result.verified = verifySystem(
                    equation1,
                    equation2,
                    result.roots.x,
                    result.roots.y
                );
            }

            return {
                success: true,
                category: "linear_system",
                answer: result.answer,
                explanation: [
                    "Bước 1: Chuyển các phương trình về dạng ax + by + c = 0.",
                    "Bước 2: Sử dụng phương pháp định thức để giải hệ.",
                    "Bước 3: Kiểm tra lại nghiệm bằng cách thay vào hệ."
                ],
                result,
                hasCalculation: true
            };
        }

        /* PHƯƠNG TRÌNH */

        if (equations.length === 1) {
            const polynomial = parseEquation(equations[0]);

            const coefficients =
                getXCoefficients(polynomial);

            const { a, b, c } = coefficients;

            const result = Math.abs(a) > EPSILON
                ? solveQuadraticEquation(a, b, c)
                : solveLinearEquation(b, c, 0);

            if (result.roots) {
                result.verified = result.roots.every(
                    x => verifySingleVariable(polynomial, x)
                );
            }

            return {
                success: true,
                category:
                    Math.abs(a) > EPSILON
                        ? "quadratic_equation"
                        : "linear_equation",
                answer: result.answer,
                explanation: [
                    "Bước 1: Chuyển tất cả các hạng tử về một vế.",
                    "Bước 2: Thu gọn phương trình.",
                    "Bước 3: Xác định các hệ số.",
                    "Bước 4: Giải phương trình.",
                    "Bước 5: Thay nghiệm vào phương trình ban đầu để kiểm tra."
                ],
                result,
                hasCalculation: true
            };
        }

        /* PHÉP TÍNH VÀ RÚT GỌN */

        const polynomial = parseMathExpression(input);

        const hasVariable = [...polynomial.keys()].some(
            key => {
                const term = getTerm(key);

                return term.x > 0 || term.y > 0;
            }
        );

        return {
            success: true,
            category: hasVariable
                ? "algebra"
                : "arithmetic",
            answer: formatPolynomial(polynomial),
            explanation: [
                "Bước 1: Phân tích biểu thức.",
                "Bước 2: Thực hiện các phép toán theo thứ tự.",
                "Bước 3: Thu gọn các hạng tử đồng dạng."
            ],
            result: {
                value: formatPolynomial(polynomial)
            },
            hasCalculation: true
        };

    } catch (error) {
        return {
            success: false,
            category: "unsupported",
            answer:
                "Bộ giải chưa xử lý được dạng bài này.",
            explanation: [
                error.message
            ],
            error: error.message,
            hasCalculation: false
        };
    }
}

/* =====================================================
   9. KẾT NỐI MATH CORE
===================================================== */

function registerWithMathCore(mathCore) {
    if (
        !mathCore ||
        typeof mathCore.registerSolver !== "function"
    ) {
        throw new Error(
            "Không tìm thấy hàm registerSolver trong mathCore."
        );
    }

    const solvers = [
        {
            name: "math_solver_2",
            handler: ({ question }) =>
                solveMathQuestion(question),
            options: {
                category: "general",
                description:
                    "Bộ giải số học, đại số, phương trình và hệ phương trình."
            }
        }
    ];

    for (const solver of solvers) {
        mathCore.registerSolver(
            solver.name,
            solver.handler,
            solver.options
        );
    }

    return {
        success: true,
        registered: solvers.map(item => item.name)
    };
}

/* =====================================================
   10. EXPORT
===================================================== */

module.exports = {
    solveMathQuestion,
    parseMathExpression,
    parseEquation,
    solveLinearEquation,
    solveQuadraticEquation,
    solveLinearSystem,
    verifySingleVariable,
    verifySystem,
    formatPolynomial,
    registerWithMathCore
};