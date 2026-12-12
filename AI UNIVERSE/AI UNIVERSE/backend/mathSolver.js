"use strict";

/* =========================================================
   AI UNIVERSE
   MATH SOLVER MAX V2
   Version: 7.0.0

   CORE MODULES:
   1. Expression Parser
   2. Arithmetic Engine
   3. Fraction Engine
   4. Algebra Engine
   5. Equation Engine
   6. Linear System Engine
   7. Geometry Engine
   8. Statistics Engine
   9. Probability Engine
   10. Derivative Engine
   11. Integral Engine
   12. Trigonometry Engine
   13. OXYZ Vector Engine
   14. Numerical Integration
   15. Engine Registry
   16. Math Core Integration

   COMPATIBILITY:
   - Preserve MathSolver v6 public APIs
   - CommonJS
   - No eval()
========================================================= */

const VERSION = "7.0.0";

const CONFIG = Object.freeze({
    version: VERSION,

    maxInputLength: 30000,
    maxHistory: 1000,
    maxSteps: 500,
    maxVariables: 20,
    maxDegree: 10,
    maxIterations: 10000,
    maxResults: 1000,

    integrationSteps: 1000,
    epsilon: 1e-10,
    precision: 12,

    maxExpressionDepth: 200,
    maxTokens: 5000,
    maxPolynomialDegree: 2
});

const DOMAINS = Object.freeze([
    "arithmetic",
    "fraction",
    "algebra",
    "equation",
    "geometry",
    "statistics",
    "probability",
    "function",
    "derivative",
    "integral",
    "trigonometry",
    "vector",
    "general"
]);

const PI = Math.PI;
const E = Math.E;

let solverHistory = [];
const engines = new Map();

/* =========================================================
   1. BASIC UTILITIES
========================================================= */

function normalizeText(value) {
    return String(value ?? "")
        .normalize("NFC")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}

function cleanNumber(value, precision = CONFIG.precision) {
    if (!Number.isFinite(value)) return value;

    const rounded = Number(value.toPrecision(precision));

    if (Math.abs(rounded) < CONFIG.epsilon) {
        return 0;
    }

    return rounded;
}

function gcd(a, b) {
    a = Math.abs(Math.trunc(a));
    b = Math.abs(Math.trunc(b));

    while (b !== 0) {
        const temp = b;
        b = a % b;
        a = temp;
    }

    return a;
}

function lcm(a, b) {
    if (a === 0 || b === 0) return 0;
    return Math.abs(a * b) / gcd(a, b);
}

function assertFinite(value, label = "Giá trị") {
    if (!Number.isFinite(value)) {
        throw new Error(label + " không hợp lệ.");
    }

    return value;
}

function normalizeOptions(options = {}) {
    return {
        precision: Number.isInteger(options.precision)
            ? Math.max(1, Math.min(15, options.precision))
            : CONFIG.precision,

        variables: options.variables || {},

        angleMode: options.angleMode || "rad",

        ...options
    };
}

/* =========================================================
   2. FRACTION ENGINE
========================================================= */

function createFraction(numerator, denominator = 1) {
    numerator = Number(numerator);
    denominator = Number(denominator);

    if (!Number.isInteger(numerator) ||
        !Number.isInteger(denominator)) {
        throw new Error("Tử số và mẫu số phải là số nguyên.");
    }

    if (denominator === 0) {
        throw new Error("Mẫu số không được bằng 0.");
    }

    if (denominator < 0) {
        numerator *= -1;
        denominator *= -1;
    }

    const divisor = gcd(numerator, denominator);

    return {
        numerator: numerator / divisor,
        denominator: denominator / divisor
    };
}

function addFractions(a, b) {
    return createFraction(
        a.numerator * b.denominator +
        b.numerator * a.denominator,

        a.denominator * b.denominator
    );
}

function subtractFractions(a, b) {
    return createFraction(
        a.numerator * b.denominator -
        b.numerator * a.denominator,

        a.denominator * b.denominator
    );
}

function multiplyFractions(a, b) {
    return createFraction(
        a.numerator * b.numerator,
        a.denominator * b.denominator
    );
}

function divideFractions(a, b) {
    if (b.numerator === 0) {
        throw new Error("Không thể chia cho phân số 0.");
    }

    return createFraction(
        a.numerator * b.denominator,
        a.denominator * b.numerator
    );
}

function fractionToNumber(value) {
    return value.numerator / value.denominator;
}

function formatFraction(value) {
    if (value.denominator === 1) {
        return String(value.numerator);
    }

    return `${value.numerator}/${value.denominator}`;
}

function solveFraction(a, b, operation = "+") {
    const left = typeof a === "object"
        ? createFraction(a.numerator, a.denominator)
        : createFraction(Number(a), 1);

    const right = typeof b === "object"
        ? createFraction(b.numerator, b.denominator)
        : createFraction(Number(b), 1);

    let result;

    switch (operation) {
        case "+":
            result = addFractions(left, right);
            break;

        case "-":
            result = subtractFractions(left, right);
            break;

        case "*":
        case "×":
            result = multiplyFractions(left, right);
            break;

        case "/":
        case "÷":
            result = divideFractions(left, right);
            break;

        default:
            throw new Error("Phép tính phân số không được hỗ trợ.");
    }

    return {
        left,
        right,
        operation,
        result,
        decimal: cleanNumber(fractionToNumber(result)),
        formatted: formatFraction(result)
    };
}

/* =========================================================
   3. EXPRESSION TOKENIZER
========================================================= */

const FUNCTIONS = new Set([
    "sin", "cos", "tan", "cot",
    "sqrt", "abs", "ln", "log",
    "exp", "floor", "ceil", "round",
    "asin", "acos", "atan",
    "sinh", "cosh", "tanh"
]);

function tokenize(expression) {
    const input = String(expression ?? "")
        .replace(/π/g, "pi")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/\^/g, "^");

    if (input.length > CONFIG.maxInputLength) {
        throw new Error("Biểu thức vượt quá giới hạn.");
    }

    const tokens = [];
    const pattern =
        /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-zA-Z_][a-zA-Z0-9_]*|[+\-*/^(),]/gy;

    let position = 0;

    while (position < input.length) {
        pattern.lastIndex = position;

        const match = pattern.exec(input);

        if (!match) {
            throw new Error(
                `Ký tự không hợp lệ tại vị trí ${position}: ${input[position]}`
            );
        }

        position = pattern.lastIndex;

        const raw = match[0];

        if (/^\s+$/.test(raw)) continue;

        if (/^\d/.test(raw) || /^\.\d/.test(raw)) {
            tokens.push({
                type: "number",
                value: Number(raw),
                raw
            });
        } else if (/^[a-zA-Z_]/.test(raw)) {
            tokens.push({
                type: "identifier",
                value: raw.toLowerCase(),
                raw
            });
        } else {
            tokens.push({
                type: "operator",
                value: raw,
                raw
            });
        }

        if (tokens.length > CONFIG.maxTokens) {
            throw new Error("Biểu thức có quá nhiều thành phần.");
        }
    }

    return insertImplicitMultiplication(tokens);
}

function insertImplicitMultiplication(tokens) {
    const result = [];

    function canEnd(token) {
        return token &&
            (
                token.type === "number" ||
                token.type === "identifier" ||
                token.value === ")"
            );
    }

    function canStart(token) {
        return token &&
            (
                token.type === "number" ||
                token.type === "identifier" ||
                token.value === "("
            );
    }

    for (let i = 0; i < tokens.length; i++) {
        const current = tokens[i];
        const next = tokens[i + 1];

        result.push(current);

        if (!canEnd(current) || !canStart(next)) {
            continue;
        }

        const isFunctionCall =
            current.type === "identifier" &&
            FUNCTIONS.has(current.value) &&
            next.value === "(";

        if (isFunctionCall) continue;

        result.push({
            type: "operator",
            value: "*",
            implicit: true
        });
    }

    return result;
}

/* =========================================================
   4. EXPRESSION PARSER
========================================================= */

function parseMathExpression(expression) {
    const tokens = tokenize(expression);

    let position = 0;
    let depth = 0;

    function peek() {
        return tokens[position];
    }

    function consume() {
        return tokens[position++];
    }

    function parsePrimary() {
        depth++;

        if (depth > CONFIG.maxExpressionDepth) {
            throw new Error("Biểu thức lồng nhau quá sâu.");
        }

        const token = consume();

        if (!token) {
            throw new Error("Biểu thức chưa hoàn chỉnh.");
        }

        let node;

        if (token.type === "number") {
            node = {
                type: "number",
                value: token.value
            };
        } else if (token.type === "identifier") {
            if (peek() && peek().value === "(") {
                if (!FUNCTIONS.has(token.value)) {
                    throw new Error(
                        `Hàm ${token.value} chưa được hỗ trợ.`
                    );
                }

                consume();

                const argument = parseExpression(0);

                if (!peek() || peek().value !== ")") {
                    throw new Error("Thiếu dấu đóng ngoặc.");
                }

                consume();

                node = {
                    type: "function",
                    name: token.value,
                    argument
                };
            } else {
                node = {
                    type: "variable",
                    name: token.value
                };
            }
        } else if (token.value === "(") {
            node = parseExpression(0);

            if (!peek() || peek().value !== ")") {
                throw new Error("Thiếu dấu đóng ngoặc.");
            }

            consume();
        } else if (token.value === "+" || token.value === "-") {
            node = {
                type: "unary",
                operator: token.value,
                argument: parseExpression(30)
            };
        } else {
            throw new Error(
                `Không thể phân tích thành phần: ${token.value}`
            );
        }

        depth--;
        return node;
    }

    function precedence(operator) {
        switch (operator) {
            case "+":
            case "-":
                return 10;

            case "*":
            case "/":
                return 20;

            case "^":
                return 40;

            default:
                return -1;
        }
    }

    function parseExpression(minPrecedence = 0) {
        let left = parsePrimary();

        while (true) {
            const token = peek();

            if (!token) break;

            const priority = precedence(token.value);

            if (priority < minPrecedence) break;

            const operator = consume().value;

            const right = parseExpression(
                operator === "^"
                    ? priority
                    : priority + 1
            );

            left = {
                type: "binary",
                operator,
                left,
                right
            };
        }

        return left;
    }

    const ast = parseExpression(0);

    if (position < tokens.length) {
        throw new Error(
            `Thành phần không được xử lý: ${tokens[position].value}`
        );
    }

    return ast;
}

/* =========================================================
   5. EXPRESSION EVALUATION
========================================================= */

function evaluateExpression(astOrExpression, variables = {}) {
    const ast = typeof astOrExpression === "string"
        ? parseMathExpression(astOrExpression)
        : astOrExpression;

    function evaluate(node) {
        if (!node) {
            throw new Error("Biểu thức rỗng.");
        }

        if (node.type === "number") {
            return node.value;
        }

        if (node.type === "variable") {
            const name = node.name;

            if (name === "pi") return PI;
            if (name === "e") return E;

            if (Object.prototype.hasOwnProperty.call(
                variables,
                name
            )) {
                return Number(variables[name]);
            }

            throw new Error(`Thiếu giá trị biến ${name}.`);
        }

        if (node.type === "unary") {
            const value = evaluate(node.argument);

            return node.operator === "-"
                ? -value
                : value;
        }

        if (node.type === "binary") {
            const a = evaluate(node.left);
            const b = evaluate(node.right);

            switch (node.operator) {
                case "+":
                    return a + b;

                case "-":
                    return a - b;

                case "*":
                    return a * b;

                case "/":
                    if (b === 0) {
                        throw new Error("Không thể chia cho 0.");
                    }
                    return a / b;

                case "^":
                    return Math.pow(a, b);

                default:
                    throw new Error("Phép toán không hợp lệ.");
            }
        }

        if (node.type === "function") {
            const value = evaluate(node.argument);

            const functions = {
                sin: Math.sin,
                cos: Math.cos,
                tan: Math.tan,

                cot: x => 1 / Math.tan(x),

                sqrt: Math.sqrt,
                abs: Math.abs,

                ln: Math.log,
                log: Math.log10,

                exp: Math.exp,

                floor: Math.floor,
                ceil: Math.ceil,
                round: Math.round,

                asin: Math.asin,
                acos: Math.acos,
                atan: Math.atan,

                sinh: Math.sinh,
                cosh: Math.cosh,
                tanh: Math.tanh
            };

            if (node.name === "sqrt" && value < 0) {
                throw new Error("Không có căn bậc hai thực của số âm.");
            }

            if (
                (node.name === "ln" || node.name === "log") &&
                value <= 0
            ) {
                throw new Error("Đối số logarit phải lớn hơn 0.");
            }

            const fn = functions[node.name];

            if (!fn) {
                throw new Error("Hàm chưa được hỗ trợ.");
            }

            return fn(value);
        }

        throw new Error("Cấu trúc biểu thức không hợp lệ.");
    }

    return cleanNumber(
        assertFinite(evaluate(ast), "Kết quả")
    );
}

/* =========================================================
   6. EXPRESSION FORMATTER
========================================================= */

function formatExpression(ast) {
    if (typeof ast === "string") return ast;

    if (ast.type === "number") {
        return String(ast.value);
    }

    if (ast.type === "variable") {
        return ast.name;
    }

    if (ast.type === "unary") {
        return ast.operator + formatExpression(ast.argument);
    }

    if (ast.type === "function") {
        return `${ast.name}(${formatExpression(ast.argument)})`;
    }

    if (ast.type === "binary") {
        return (
            "(" +
            formatExpression(ast.left) +
            " " + ast.operator + " " +
            formatExpression(ast.right) +
            ")"
        );
    }

    return "";
}

/* =========================================================
   7. ARITHMETIC ENGINE
========================================================= */

function solveExpression(expression, variables = {}) {
    const ast = parseMathExpression(expression);
    const result = evaluateExpression(ast, variables);

    return {
        success: true,
        expression: String(expression),
        normalized: formatExpression(ast),
        result,
        steps: [
            "Phân tích biểu thức.",
            "Xác định thứ tự thực hiện phép toán.",
            "Tính toán và kiểm tra kết quả."
        ]
    };
}

function solveArithmetic(expression) {
    return solveExpression(expression);
}

/* =========================================================
   8. POLYNOMIAL ENGINE
   Polynomial represented as:
   [constant, x, x^2, ...]
========================================================= */

function trimPolynomial(poly) {
    const result = poly.slice();

    while (
        result.length > 1 &&
        Math.abs(result[result.length - 1]) < CONFIG.epsilon
    ) {
        result.pop();
    }

    return result;
}

function addPolynomial(a, b) {
    const length = Math.max(a.length, b.length);
    const result = Array(length).fill(0);

    for (let i = 0; i < length; i++) {
        result[i] = (a[i] || 0) + (b[i] || 0);
    }

    return trimPolynomial(result);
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

    return trimPolynomial(result);
}

function polynomialFromAST(node, variable = "x") {
    if (node.type === "number") {
        return [node.value];
    }

    if (node.type === "variable") {
        if (node.name === variable) return [0, 1];
        if (node.name === "pi") return [PI];
        if (node.name === "e") return [E];

        throw new Error(
            `Không hỗ trợ biến ${node.name} trong đa thức.`
        );
    }

    if (node.type === "unary") {
        const value = polynomialFromAST(
            node.argument,
            variable
        );

        return node.operator === "-"
            ? value.map(x => -x)
            : value;
    }

    if (node.type === "binary") {
        const a = polynomialFromAST(node.left, variable);
        const b = polynomialFromAST(node.right, variable);

        switch (node.operator) {
            case "+":
                return addPolynomial(a, b);

            case "-":
                return subtractPolynomial(a, b);

            case "*":
                return multiplyPolynomial(a, b);

            case "/":
                if (b.length !== 1 || b[0] === 0) {
                    throw new Error(
                        "Mẫu số phải là hằng số khác 0."
                    );
                }

                return a.map(value => value / b[0]);

            case "^": {
                if (
                    b.length !== 1 ||
                    !Number.isInteger(b[0]) ||
                    b[0] < 0 ||
                    b[0] > CONFIG.maxPolynomialDegree
                ) {
                    throw new Error(
                        "Số mũ đa thức không được hỗ trợ."
                    );
                }

                let result = [1];

                for (let i = 0; i < b[0]; i++) {
                    result = multiplyPolynomial(result, a);
                }

                return result;
            }

            default:
                throw new Error("Phép toán đa thức không hợp lệ.");
        }
    }

    throw new Error("Biểu thức không phải đa thức.");
}

/* =========================================================
   9. EQUATION ENGINE
========================================================= */

function splitEquation(equation) {
    const parts = String(equation).split("=");

    if (parts.length !== 2) {
        throw new Error("Phương trình phải có đúng một dấu bằng.");
    }

    return {
        left: parts[0].trim(),
        right: parts[1].trim()
    };
}

function solveLinearEquation(equation, variable = "x") {
    const parts = splitEquation(equation);

    const left = polynomialFromAST(
        parseMathExpression(parts.left),
        variable
    );

    const right = polynomialFromAST(
        parseMathExpression(parts.right),
        variable
    );

    const poly = subtractPolynomial(left, right);

    const a = poly[1] || 0;
    const b = poly[0] || 0;

    if (poly.length > 2) {
        throw new Error("Phương trình không phải bậc nhất.");
    }

    if (Math.abs(a) < CONFIG.epsilon) {
        if (Math.abs(b) < CONFIG.epsilon) {
            return {
                success: true,
                type: "identity",
                solution: "Vô số nghiệm"
            };
        }

        return {
            success: true,
            type: "contradiction",
            solution: "Vô nghiệm"
        };
    }

    const x = cleanNumber(-b / a);

    return {
        success: true,
        type: "linear",
        variable,
        coefficients: { a, b },
        solution: x,
        formatted: `${variable} = ${x}`,
        steps: [
            "Chuyển tất cả các hạng tử về một vế.",
            `Thu được ${a}${variable} + ${b} = 0.`,
            `Giải phương trình: ${variable} = ${x}.`
        ]
    };
}

function solveQuadraticEquation(equation, variable = "x") {
    const parts = splitEquation(equation);

    const left = polynomialFromAST(
        parseMathExpression(parts.left),
        variable
    );

    const right = polynomialFromAST(
        parseMathExpression(parts.right),
        variable
    );

    const poly = subtractPolynomial(left, right);

    if (poly.length > 3) {
        throw new Error("Phương trình có bậc lớn hơn 2.");
    }

    const a = poly[2] || 0;
    const b = poly[1] || 0;
    const c = poly[0] || 0;

    if (Math.abs(a) < CONFIG.epsilon) {
        return solveLinearEquation(equation, variable);
    }

    const delta = b * b - 4 * a * c;

    if (delta < -CONFIG.epsilon) {
        return {
            success: true,
            type: "quadratic",
            discriminant: cleanNumber(delta),
            solution: [],
            conclusion: "Phương trình vô nghiệm trong tập số thực."
        };
    }

    if (Math.abs(delta) < CONFIG.epsilon) {
        const x = cleanNumber(-b / (2 * a));

        return {
            success: true,
            type: "quadratic",
            discriminant: 0,
            solution: [x],
            conclusion: "Phương trình có nghiệm kép."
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
        success: true,
        type: "quadratic",
        discriminant: cleanNumber(delta),
        solution: [x1, x2],
        conclusion: "Phương trình có hai nghiệm phân biệt.",
        steps: [
            `Tính Δ = ${cleanNumber(delta)}.`,
            "Áp dụng công thức nghiệm.",
            `x1 = ${x1}; x2 = ${x2}.`
        ]
    };
}

/* =========================================================
   10. 2x2 LINEAR SYSTEM ENGINE

   a1*x + b1*y = c1
   a2*x + b2*y = c2
========================================================= */

function solveLinearSystem2x2(a1, b1, c1, a2, b2, c2) {
    const determinant = a1 * b2 - a2 * b1;

    const determinantX = c1 * b2 - c2 * b1;
    const determinantY = a1 * c2 - a2 * c1;

    if (Math.abs(determinant) < CONFIG.epsilon) {
        if (
            Math.abs(determinantX) < CONFIG.epsilon &&
            Math.abs(determinantY) < CONFIG.epsilon
        ) {
            return {
                success: true,
                type: "dependent",
                conclusion: "Hệ có thể có vô số nghiệm."
            };
        }

        return {
            success: true,
            type: "inconsistent",
            conclusion: "Hệ vô nghiệm."
        };
    }

    const x = cleanNumber(determinantX / determinant);
    const y = cleanNumber(determinantY / determinant);

    return {
        success: true,
        type: "unique",
        x,
        y,
        solution: { x, y },
        determinant
    };
}

/* =========================================================
   11. DERIVATIVE ENGINE
========================================================= */

function derivative(ast, variable = "x") {
    if (ast.type === "number") {
        return { type: "number", value: 0 };
    }

    if (ast.type === "variable") {
        return {
            type: "number",
            value: ast.name === variable ? 1 : 0
        };
    }

    if (ast.type === "unary") {
        return {
            type: "unary",
            operator: ast.operator,
            argument: derivative(ast.argument, variable)
        };
    }

    if (ast.type === "binary") {
        const u = ast.left;
        const v = ast.right;

        const du = derivative(u, variable);
        const dv = derivative(v, variable);

        if (ast.operator === "+") {
            return {
                type: "binary",
                operator: "+",
                left: du,
                right: dv
            };
        }

        if (ast.operator === "-") {
            return {
                type: "binary",
                operator: "-",
                left: du,
                right: dv
            };
        }

        if (ast.operator === "*") {
            return {
                type: "binary",
                operator: "+",
                left: {
                    type: "binary",
                    operator: "*",
                    left: du,
                    right: v
                },
                right: {
                    type: "binary",
                    operator: "*",
                    left: u,
                    right: dv
                }
            };
        }

        if (ast.operator === "/") {
            return {
                type: "binary",
                operator: "/",
                left: {
                    type: "binary",
                    operator: "-",
                    left: {
                        type: "binary",
                        operator: "*",
                        left: du,
                        right: v
                    },
                    right: {
                        type: "binary",
                        operator: "*",
                        left: u,
                        right: dv
                    }
                },
                right: {
                    type: "binary",
                    operator: "^",
                    left: v,
                    right: { type: "number", value: 2 }
                }
            };
        }

        if (ast.operator === "^") {
            if (v.type !== "number") {
                throw new Error(
                    "Đạo hàm lũy thừa hiện yêu cầu số mũ hằng."
                );
            }

            const n = v.value;

            return {
                type: "binary",
                operator: "*",
                left: {
                    type: "number",
                    value: n
                },
                right: {
                    type: "binary",
                    operator: "*",
                    left: {
                        type: "binary",
                        operator: "^",
                        left: u,
                        right: {
                            type: "number",
                            value: n - 1
                        }
                    },
                    right: du
                }
            };
        }
    }

    if (ast.type === "function") {
        const u = ast.argument;
        const du = derivative(u, variable);

        const functions = {
            sin: {
                type: "function",
                name: "cos",
                argument: u
            },

            cos: {
                type: "unary",
                operator: "-",
                argument: {
                    type: "function",
                    name: "sin",
                    argument: u
                }
            },

            tan: {
                type: "binary",
                operator: "/",
                left: { type: "number", value: 1 },
                right: {
                    type: "binary",
                    operator: "^",
                    left: {
                        type: "function",
                        name: "cos",
                        argument: u
                    },
                    right: { type: "number", value: 2 }
                }
            },

            exp: {
                type: "function",
                name: "exp",
                argument: u
            },

            ln: {
                type: "binary",
                operator: "/",
                left: { type: "number", value: 1 },
                right: u
            },

            sqrt: {
                type: "binary",
                operator: "/",
                left: { type: "number", value: 1 },
                right: {
                    type: "binary",
                    operator: "*",
                    left: { type: "number", value: 2 },
                    right: {
                        type: "function",
                        name: "sqrt",
                        argument: u
                    }
                }
            }
        };

        const outer = functions[ast.name];

        if (!outer) {
            throw new Error(
                `Chưa hỗ trợ đạo hàm hàm ${ast.name}.`
            );
        }

        return {
            type: "binary",
            operator: "*",
            left: outer,
            right: du
        };
    }

    throw new Error("Không thể tính đạo hàm biểu thức này.");
}

function solveDerivative(expression, variable = "x") {
    const ast = parseMathExpression(expression);
    const result = derivative(ast, variable);

    return {
        success: true,
        original: expression,
        derivative: formatExpression(result),
        ast: result
    };
}

/* =========================================================
   12. INTEGRAL ENGINE
========================================================= */

function integrateExpression(ast, variable = "x") {
    if (ast.type === "number") {
        return {
            type: "binary",
            operator: "*",
            left: ast,
            right: {
                type: "variable",
                name: variable
            }
        };
    }

    if (ast.type === "variable") {
        if (ast.name !== variable) {
            return {
                type: "binary",
                operator: "*",
                left: ast,
                right: {
                    type: "variable",
                    name: variable
                }
            };
        }

        return {
            type: "binary",
            operator: "/",
            left: {
                type: "binary",
                operator: "^",
                left: ast,
                right: { type: "number", value: 2 }
            },
            right: { type: "number", value: 2 }
        };
    }

    if (ast.type === "binary") {
        if (ast.operator === "+" || ast.operator === "-") {
            return {
                type: "binary",
                operator: ast.operator,
                left: integrateExpression(ast.left, variable),
                right: integrateExpression(ast.right, variable)
            };
        }

        if (
            ast.operator === "^" &&
            ast.left.type === "variable" &&
            ast.left.name === variable &&
            ast.right.type === "number"
        ) {
            const n = ast.right.value;

            if (n === -1) {
                throw new Error(
                    "Nguyên hàm x^-1 là ln|x| + C; cần xử lý riêng."
                );
            }

            return {
                type: "binary",
                operator: "/",
                left: {
                    type: "binary",
                    operator: "^",
                    left: ast.left,
                    right: {
                        type: "number",
                        value: n + 1
                    }
                },
                right: {
                    type: "number",
                    value: n + 1
                }
            };
        }
    }

    if (ast.type === "function") {
        if (
            ast.argument.type === "variable" &&
            ast.argument.name === variable
        ) {
            if (ast.name === "sin") {
                return {
                    type: "unary",
                    operator: "-",
                    argument: {
                        type: "function",
                        name: "cos",
                        argument: ast.argument
                    }
                };
            }

            if (ast.name === "cos") {
                return {
                    type: "function",
                    name: "sin",
                    argument: ast.argument
                };
            }

            if (ast.name === "exp") {
                return ast;
            }
        }
    }

    throw new Error(
        "Dạng nguyên hàm này chưa được hỗ trợ bởi bộ giải hiện tại."
    );
}

function solveIndefiniteIntegral(expression, variable = "x") {
    const ast = parseMathExpression(expression);
    const result = integrateExpression(ast, variable);

    return {
        success: true,
        original: expression,
        integral: formatExpression(result) + " + C",
        ast: result
    };
}

/* =========================================================
   13. NUMERICAL INTEGRATION
========================================================= */

function simpsonIntegration(fn, a, b, steps = CONFIG.integrationSteps) {
    if (!Number.isInteger(steps) || steps < 2) {
        throw new Error("Số bước tích phân không hợp lệ.");
    }

    if (steps % 2 !== 0) steps++;

    const h = (b - a) / steps;

    let sum = fn(a) + fn(b);

    for (let i = 1; i < steps; i++) {
        const x = a + i * h;

        sum += (i % 2 === 0 ? 2 : 4) * fn(x);
    }

    return cleanNumber(sum * h / 3);
}

function solveDefiniteIntegral(expression, a, b, variable = "x") {
    const ast = parseMathExpression(expression);

    const result = simpsonIntegration(
        x => evaluateExpression(ast, { [variable]: x }),
        Number(a),
        Number(b)
    );

    return {
        success: true,
        expression,
        lowerBound: Number(a),
        upperBound: Number(b),
        result,
        method: "Simpson"
    };
}

/* =========================================================
   14. TRIGONOMETRY ENGINE
========================================================= */

function solveTrigonometry(options = {}) {
    const fn = normalizeText(options.function || "sin");
    const angle = Number(options.angle);
    const mode = options.angleMode || "rad";

    if (!Number.isFinite(angle)) {
        throw new Error("Góc không hợp lệ.");
    }

    const radians = mode === "deg"
        ? angle * PI / 180
        : angle;

    const functions = {
        sin: Math.sin,
        cos: Math.cos,
        tan: Math.tan,
        cot: x => 1 / Math.tan(x)
    };

    if (!functions[fn]) {
        throw new Error("Hàm lượng giác chưa được hỗ trợ.");
    }

    if (
        (fn === "tan" || fn === "cot") &&
        Math.abs(Math.cos(radians)) < CONFIG.epsilon &&
        fn === "tan"
    ) {
        throw new Error("Giá trị tang không xác định.");
    }

    if (
        fn === "cot" &&
        Math.abs(Math.sin(radians)) < CONFIG.epsilon
    ) {
        throw new Error("Giá trị cotang không xác định.");
    }

    return {
        success: true,
        function: fn,
        angle,
        angleMode: mode,
        radians: cleanNumber(radians),
        result: cleanNumber(functions[fn](radians))
    };
}

/* =========================================================
   15. GEOMETRY ENGINE
========================================================= */

function solveGeometry(options = {}) {
    const type = normalizeText(options.type || "");
    const v = options.values || options;

    const n = key => {
        const value = Number(v[key]);

        if (!Number.isFinite(value) || value < 0) {
            throw new Error(`Giá trị ${key} không hợp lệ.`);
        }

        return value;
    };

    switch (type) {
        case "square": {
            const a = n("a");

            return {
                success: true,
                type,
                perimeter: 4 * a,
                area: a * a
            };
        }

        case "rectangle": {
            const a = n("a");
            const b = n("b");

            return {
                success: true,
                type,
                perimeter: 2 * (a + b),
                area: a * b
            };
        }

        case "triangle": {
            const a = n("a");
            const b = n("b");
            const c = n("c");

            if (
                a + b <= c ||
                a + c <= b ||
                b + c <= a
            ) {
                throw new Error("Ba cạnh không tạo thành tam giác.");
            }

            const p = (a + b + c) / 2;

            return {
                success: true,
                type,
                perimeter: a + b + c,
                area: Math.sqrt(
                    p * (p - a) * (p - b) * (p - c)
                )
            };
        }

        case "circle": {
            const r = n("r");

            return {
                success: true,
                type,
                circumference: 2 * PI * r,
                area: PI * r * r
            };
        }

        case "cube": {
            const a = n("a");

            return {
                success: true,
                type,
                volume: Math.pow(a, 3),
                surfaceArea: 6 * a * a
            };
        }

        case "cuboid": {
            const a = n("a");
            const b = n("b");
            const c = n("c");

            return {
                success: true,
                type,
                volume: a * b * c,
                surfaceArea: 2 * (a * b + b * c + a * c)
            };
        }

        case "cylinder": {
            const r = n("r");
            const h = n("h");

            return {
                success: true,
                type,
                volume: PI * r * r * h,
                lateralArea: 2 * PI * r * h,
                totalArea: 2 * PI * r * (r + h)
            };
        }

        case "cone": {
            const r = n("r");
            const h = n("h");
            const l = v.l === undefined
                ? Math.sqrt(r * r + h * h)
                : n("l");

            return {
                success: true,
                type,
                volume: PI * r * r * h / 3,
                lateralArea: PI * r * l,
                totalArea: PI * r * (r + l)
            };
        }

        case "sphere": {
            const r = n("r");

            return {
                success: true,
                type,
                volume: 4 * PI * Math.pow(r, 3) / 3,
                surfaceArea: 4 * PI * r * r
            };
        }

        default:
            throw new Error(
                "Hình học hiện hỗ trợ: square, rectangle, triangle, circle, cube, cuboid, cylinder, cone, sphere."
            );
    }
}

/* =========================================================
   16. STATISTICS ENGINE
========================================================= */

function solveStatistics(values = []) {
    const data = values.map(Number);

    if (
        data.length === 0 ||
        data.some(value => !Number.isFinite(value))
    ) {
        throw new Error("Dữ liệu thống kê không hợp lệ.");
    }

    const sorted = data.slice().sort((a, b) => a - b);

    const sum = data.reduce((a, b) => a + b, 0);
    const mean = sum / data.length;

    const middle = Math.floor(sorted.length / 2);

    const median = sorted.length % 2
        ? sorted[middle]
        : (sorted[middle - 1] + sorted[middle]) / 2;

    const frequency = new Map();

    for (const value of data) {
        frequency.set(
            value,
            (frequency.get(value) || 0) + 1
        );
    }

    const maxFrequency = Math.max(...frequency.values());

    const mode = [...frequency.entries()]
        .filter(entry => entry[1] === maxFrequency)
        .map(entry => entry[0]);

    const variance = data.reduce(
        (total, value) => total + Math.pow(value - mean, 2),
        0
    ) / data.length;

    return {
        success: true,
        count: data.length,
        sum: cleanNumber(sum),
        mean: cleanNumber(mean),
        median: cleanNumber(median),
        mode,
        range: cleanNumber(
            sorted[sorted.length - 1] - sorted[0]
        ),
        variance: cleanNumber(variance),
        standardDeviation: cleanNumber(Math.sqrt(variance)),
        sorted
    };
}

/* =========================================================
   17. PROBABILITY ENGINE
========================================================= */

function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) {
        throw new Error("Giai thừa yêu cầu số nguyên từ 0 đến 170.");
    }

    let result = 1;

    for (let i = 2; i <= n; i++) {
        result *= i;
    }

    return result;
}

function permutation(n, r) {
    if (
        !Number.isInteger(n) ||
        !Number.isInteger(r) ||
        n < 0 ||
        r < 0 ||
        r > n
    ) {
        throw new Error("Thông số chỉnh hợp không hợp lệ.");
    }

    return factorial(n) / factorial(n - r);
}

function combination(n, r) {
    if (
        !Number.isInteger(n) ||
        !Number.isInteger(r) ||
        n < 0 ||
        r < 0 ||
        r > n
    ) {
        throw new Error("Thông số tổ hợp không hợp lệ.");
    }

    return factorial(n) /
        (factorial(r) * factorial(n - r));
}

function solveProbability(options = {}) {
    const type = normalizeText(options.type || "");

    if (type === "classical") {
        const favorable = Number(options.favorable);
        const total = Number(options.total);

        if (
            !Number.isFinite(favorable) ||
            !Number.isFinite(total) ||
            total <= 0 ||
            favorable < 0 ||
            favorable > total
        ) {
            throw new Error("Số trường hợp không hợp lệ.");
        }

        return {
            success: true,
            probability: favorable / total,
            percentage: favorable / total * 100
        };
    }

    if (type === "permutation") {
        return {
            success: true,
            result: permutation(
                Number(options.n),
                Number(options.r)
            )
        };
    }

    if (type === "combination") {
        return {
            success: true,
            result: combination(
                Number(options.n),
                Number(options.r)
            )
        };
    }

    if (type === "binomial") {
        const n = Number(options.n);
        const k = Number(options.k);
        const p = Number(options.p);

        if (
            !Number.isInteger(n) ||
            !Number.isInteger(k) ||
            n < 0 ||
            k < 0 ||
            k > n ||
            p < 0 ||
            p > 1
        ) {
            throw new Error("Thông số phân phối nhị thức không hợp lệ.");
        }

        return {
            success: true,
            result: combination(n, k) *
                Math.pow(p, k) *
                Math.pow(1 - p, n - k)
        };
    }

    throw new Error("Loại xác suất chưa được hỗ trợ.");
}

/* =========================================================
   18. OXYZ VECTOR ENGINE
========================================================= */

function vectorAdd(a, b) {
    if (a.length !== b.length) {
        throw new Error("Hai vectơ không cùng số chiều.");
    }

    return a.map((value, i) => value + b[i]);
}

function vectorSubtract(a, b) {
    if (a.length !== b.length) {
        throw new Error("Hai vectơ không cùng số chiều.");
    }

    return a.map((value, i) => value - b[i]);
}

function dotProduct(a, b) {
    if (a.length !== b.length) {
        throw new Error("Hai vectơ không cùng số chiều.");
    }

    return a.reduce(
        (sum, value, i) => sum + value * b[i],
        0
    );
}

function crossProduct(a, b) {
    if (a.length !== 3 || b.length !== 3) {
        throw new Error("Tích có hướng yêu cầu hai vectơ 3 chiều.");
    }

    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

function vectorLength(a) {
    return Math.sqrt(dotProduct(a, a));
}

function pointDistance(a, b) {
    return vectorLength(vectorSubtract(a, b));
}

function scalarMultiplyVector(k, a) {
    return a.map(value => k * value);
}

function pointPlaneDistance(point, plane) {
    const [A, B, C, D] = plane;

    const [x, y, z] = point;

    const denominator = Math.sqrt(
        A * A + B * B + C * C
    );

    if (denominator === 0) {
        throw new Error("Phương trình mặt phẳng không hợp lệ.");
    }

    return Math.abs(
        A * x + B * y + C * z + D
    ) / denominator;
}

function planeFromThreePoints(p1, p2, p3) {
    const u = vectorSubtract(p2, p1);
    const v = vectorSubtract(p3, p1);

    const normal = crossProduct(u, v);

    const [A, B, C] = normal;

    if (vectorLength(normal) < CONFIG.epsilon) {
        throw new Error("Ba điểm không xác định duy nhất một mặt phẳng.");
    }

    const D = -(
        A * p1[0] +
        B * p1[1] +
        C * p1[2]
    );

    return [A, B, C, D];
}

function solveOxyz(options = {}) {
    const operation = options.operation;

    switch (operation) {
        case "add":
            return vectorAdd(options.a, options.b);

        case "subtract":
            return vectorSubtract(options.a, options.b);

        case "dot":
            return dotProduct(options.a, options.b);

        case "cross":
            return crossProduct(options.a, options.b);

        case "length":
            return vectorLength(options.a);

        case "distance":
            return pointDistance(options.a, options.b);

        case "scalar":
            return scalarMultiplyVector(
                options.scalar,
                options.a
            );

        case "pointPlaneDistance":
            return pointPlaneDistance(
                options.point,
                options.plane
            );

        case "planeFromThreePoints":
            return planeFromThreePoints(
                options.p1,
                options.p2,
                options.p3
            );

        default:
            throw new Error("Phép toán OXYZ chưa được hỗ trợ.");
    }
}

/* =========================================================
   19. MATH DOMAIN DETECTION
========================================================= */

function detectMathDomain(input) {
    const text = normalizeText(input);

    const patterns = {
        fraction: [
            "phân số", "quy đồng", "rút gọn phân số"
        ],

        arithmetic: [
            "tính", "cộng", "trừ", "nhân", "chia",
            "số thập phân", "phần trăm"
        ],

        equation: [
            "phương trình", "giải x", "tìm x",
            "hệ phương trình"
        ],

        geometry: [
            "diện tích", "chu vi", "thể tích",
            "hình vuông", "hình chữ nhật",
            "hình tròn", "hình cầu", "tam giác"
        ],

        statistics: [
            "trung bình", "trung vị", "mốt",
            "phương sai", "độ lệch chuẩn", "thống kê"
        ],

        probability: [
            "xác suất", "tổ hợp", "chỉnh hợp",
            "giai thừa", "nhị thức"
        ],

        derivative: [
            "đạo hàm", "đạo hàm cấp"
        ],

        integral: [
            "nguyên hàm", "tích phân"
        ],

        trigonometry: [
            "sin", "cos", "tan", "cot",
            "lượng giác"
        ],

        vector: [
            "vectơ", "vector", "oxyz",
            "tích vô hướng", "tích có hướng",
            "mặt phẳng"
        ],

        algebra: [
            "đa thức", "hằng đẳng thức",
            "rút gọn biểu thức", "phân tích thành nhân tử"
        ]
    };

    for (const [domain, keywords] of Object.entries(patterns)) {
        if (
            keywords.some(keyword => {
                if (
                    ["sin", "cos", "tan", "cot"].includes(keyword)
                ) {
                    return new RegExp(
                        `\\b${keyword}\\b`
                    ).test(text);
                }

                return text.includes(keyword);
            })
        ) {
            return domain;
        }
    }

    if (/[=]/.test(text)) return "equation";

    if (/[+\-*/^]/.test(text)) return "arithmetic";

    return "general";
}

/* =========================================================
   20. MATH QUESTION DISPATCHER
========================================================= */

function solveMathQuestion(question, options = {}) {
    const input = String(question ?? "").trim();

    if (!input) {
        throw new Error("Bạn chưa nhập bài toán.");
    }

    if (input.length > CONFIG.maxInputLength) {
        throw new Error("Bài toán vượt quá giới hạn.");
    }

    const domain = options.domain ||
        detectMathDomain(input);

    if (domain === "derivative") {
        const expression = options.expression;

        if (!expression) {
            return {
                success: false,
                domain,
                message: "Hãy cung cấp biểu thức cần tính đạo hàm qua options.expression."
            };
        }

        return solveDerivative(
            expression,
            options.variable || "x"
        );
    }

    if (domain === "integral") {
        const expression = options.expression;

        if (!expression) {
            return {
                success: false,
                domain,
                message: "Hãy cung cấp biểu thức cần tính nguyên hàm qua options.expression."
            };
        }

        return solveIndefiniteIntegral(
            expression,
            options.variable || "x"
        );
    }

    if (domain === "geometry") {
        if (!options.type) {
            return {
                success: false,
                domain,
                message: "Cần cung cấp loại hình và các kích thước trong options."
            };
        }

        return solveGeometry(options);
    }

    if (domain === "statistics") {
        if (!Array.isArray(options.values)) {
            return {
                success: false,
                domain,
                message: "Cần cung cấp mảng dữ liệu trong options.values."
            };
        }

        return solveStatistics(options.values);
    }

    if (domain === "probability") {
        return solveProbability(options);
    }

    if (domain === "vector") {
        return solveOxyz(options);
    }

    if (domain === "trigonometry") {
        if (options.angle === undefined) {
            return {
                success: false,
                domain,
                message: "Cần cung cấp góc và hàm lượng giác trong options."
            };
        }

        return solveTrigonometry(options);
    }

    if (domain === "equation") {
        if (!input.includes("=")) {
            return {
                success: false,
                domain,
                message: "Chưa nhận diện được phương trình. Hãy nhập dạng ax+b=c hoặc ax²+bx+c=0."
            };
        }

        const degreeTwo =
            /(?:\^2|²)/.test(input);

        const normalizedEquation = input.replace(/²/g, "^2");

        return degreeTwo
            ? solveQuadraticEquation(normalizedEquation)
            : solveLinearEquation(normalizedEquation);
    }

    if (domain === "fraction" && options.fraction) {
        return solveFraction(
            options.fraction.a,
            options.fraction.b,
            options.fraction.operation
        );
    }

    try {
        return solveExpression(input, options.variables || {});
    } catch (error) {
        return {
            success: false,
            domain,
            message:
                "Chưa thể tự động phân tích đầy đủ đề bài này. " +
                "Hãy cung cấp biểu thức hoặc dữ liệu theo cấu trúc phù hợp.",
            error: error.message
        };
    }
}

/* =========================================================
   21. ENGINE REGISTRY
========================================================= */

function registerEngine(name, engine) {
    if (!name || typeof engine !== "function") {
        throw new Error("Engine đăng ký không hợp lệ.");
    }

    engines.set(name, engine);

    return true;
}

function unregisterEngine(name) {
    return engines.delete(name);
}

function getRegisteredEngines() {
    return [...engines.keys()];
}

function selectEngine(domain) {
    return engines.get(domain) || null;
}

function executeMathEngine(domain, input, options = {}) {
    const engine = selectEngine(domain);

    if (!engine) {
        return {
            success: false,
            domain,
            error: "Không tìm thấy engine phù hợp."
        };
    }

    return engine(input, options);
}

/* =========================================================
   22. MATH CORE INTEGRATION
========================================================= */

function registerWithMathCore(mathCore) {
    if (!mathCore) return false;

    if (typeof mathCore.registerSolver === "function") {
        mathCore.registerSolver({
            name: "mathSolver",
            version: VERSION,
            solve: solveMathQuestion,
            capabilities: getSolverCapabilities()
        });

        return true;
    }

    return false;
}

/* =========================================================
   23. SOLVER HISTORY
========================================================= */

function saveSolverHistory(entry) {
    if (!entry) return false;

    solverHistory.push({
        id: `${Date.now()}-${solverHistory.length}`,
        timestamp: new Date().toISOString(),
        entry
    });

    if (solverHistory.length > CONFIG.maxHistory) {
        solverHistory = solverHistory.slice(
            -CONFIG.maxHistory
        );
    }

    return true;
}

function getSolverHistory(limit = 50) {
    const safeLimit = Math.max(
        0,
        Math.min(Number(limit) || 50, CONFIG.maxHistory)
    );

    return solverHistory.slice(-safeLimit);
}

function clearSolverHistory() {
    solverHistory = [];
    return true;
}

/* =========================================================
   24. SOLVER STATUS
========================================================= */

function getSolverStatus() {
    return {
        name: "AI UNIVERSE MATH SOLVER",
        version: VERSION,
        status: "operational",
        offline: true,

        registeredEngines: getRegisteredEngines(),

        historyCount: solverHistory.length,

        domains: DOMAINS,

        capabilities: getSolverCapabilities()
    };
}

function getSolverCapabilities() {
    return {
        expressionParser: true,
        arithmetic: true,
        fractions: true,
        polynomialOperations: true,

        linearEquations: true,
        quadraticEquations: true,
        linearSystems2x2: true,

        geometry: true,
        statistics: true,
        probability: true,

        derivatives: true,
        basicIntegrals: true,
        numericalIntegration: true,

        trigonometry: true,
        vectors: true,
        OXYZ: true,

        naturalLanguageUnderstanding: "limited",
        symbolicAlgebra: "partial",
        equationDegree: 2,

        externalAIRequired: false
    };
}

/* =========================================================
   25. DEFAULT ENGINE REGISTRATION
========================================================= */

registerEngine("arithmetic", solveArithmetic);
registerEngine("equation", solveLinearEquation);
registerEngine("quadratic", solveQuadraticEquation);
registerEngine("geometry", solveGeometry);
registerEngine("statistics", solveStatistics);
registerEngine("probability", solveProbability);
registerEngine("derivative", solveDerivative);
registerEngine("integral", solveIndefiniteIntegral);
registerEngine("trigonometry", solveTrigonometry);
registerEngine("vector", solveOxyz);

/* =========================================================
   26. COMPATIBILITY EXPORTS
========================================================= */

module.exports = {
    VERSION,
    CONFIG,
    DOMAINS,

    normalizeText,
    detectMathDomain,

    tokenize,
    parseMathExpression,
    evaluateExpression,
    formatExpression,

    solveExpression,
    solveArithmetic,
    solveMathQuestion,

    createFraction,
    addFractions,
    subtractFractions,
    multiplyFractions,
    divideFractions,
    fractionToNumber,
    formatFraction,
    solveFraction,

    gcd,
    lcm,

    solveLinearEquation,
    solveQuadraticEquation,
    solveLinearSystem2x2,

    polynomialFromAST,
    addPolynomial,
    subtractPolynomial,
    multiplyPolynomial,

    derivative,
    solveDerivative,

    integrateExpression,
    solveIndefiniteIntegral,
    solveDefiniteIntegral,
    simpsonIntegration,

    solveTrigonometry,

    solveGeometry,
    solveStatistics,
    solveProbability,

    factorial,
    permutation,
    combination,

    vectorAdd,
    vectorSubtract,
    dotProduct,
    crossProduct,
    vectorLength,
    pointDistance,
    scalarMultiplyVector,
    pointPlaneDistance,
    planeFromThreePoints,
    solveOxyz,

    registerEngine,
    unregisterEngine,
    getRegisteredEngines,
    selectEngine,
    executeMathEngine,

    registerWithMathCore,

    saveSolverHistory,
    getSolverHistory,
    clearSolverHistory,

    getSolverStatus,
    getSolverCapabilities
};

/* =========================================================
   INTEGRATED EXTENSION PACK V9.0.0
========================================================= */

/* =========================================================
   AI UNIVERSE MATH SOLVER MAX V4
   EXTENSION PACK - VERSION 9.0.0

   - Polynomial equations up to degree 12
   - Rational equations and inequalities
   - Linear systems and matrix algebra
   - Limits and numerical calculus
   - Function analysis
   - Advanced symbolic derivatives
   - Selected symbolic integrals
   - Adaptive numerical integration
   - Expanded geometry
   - Advanced statistics
   - Probability distributions
   - OXYZ analytic geometry
   - Sequences and word problems
========================================================= */

const MAX_POLYNOMIAL_DEGREE_V9 = 12;
const MAX_MATRIX_SIZE_V9 = 30;
const MAX_NUMERIC_ITERATIONS_V9 = 20000;
const V9_EPSILON = 1e-10;

function v9Num(v) {
    return { type: "number", value: Number(v) };
}

function v9Var(name) {
    return { type: "variable", name };
}

function v9Bin(operator, left, right) {
    return { type: "binary", operator, left, right };
}

function v9Unary(operator, argument) {
    return { type: "unary", operator, argument };
}

function v9Fn(name, argument) {
    return { type: "function", name, argument };
}

function v9IsNum(node, value) {
    return !!node &&
        node.type === "number" &&
        (value === undefined || node.value === value);
}

function v9IsVar(node, name) {
    return !!node &&
        node.type === "variable" &&
        node.name === name;
}

function v9Clone(node) {
    return JSON.parse(JSON.stringify(node));
}

function v9Finite(value, label = "Giá trị") {
    const n = Number(value);

    if (!Number.isFinite(n)) {
        throw new Error(`${label} phải là số hữu hạn.`);
    }

    return n;
}

function v9Norm(value) {
    return String(value ?? "")
        .normalize("NFC")
        .trim()
        .toLowerCase();
}

function v9SplitRelation(input) {
    const match = String(input).match(
        /^(.*?)(<=|>=|!=|<>|=|<|>)(.*)$/
    );

    if (
        !match ||
        !match[1].trim() ||
        !match[3].trim()
    ) {
        throw new Error(
            "Quan hệ phải có hai vế và một dấu =, <, >, <=, >= hoặc !=."
        );
    }

    return {
        left: match[1].trim(),
        operator: match[2],
        right: match[3].trim()
    };
}

/* =========================================================
   A. EXPRESSION NORMALIZATION
========================================================= */

function normalizeMathInputV9(input) {
    const superscripts = {
        "⁰": "0",
        "¹": "1",
        "²": "2",
        "³": "3",
        "⁴": "4",
        "⁵": "5",
        "⁶": "6",
        "⁷": "7",
        "⁸": "8",
        "⁹": "9"
    };

    return String(input ?? "")
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, s =>
            "^" + Array.from(s)
                .map(c => superscripts[c])
                .join("")
        )
        .replace(/[×·]/g, "*")
        .replace(/[÷]/g, "/")
        .replace(/[−–]/g, "-")
        .replace(/π/g, "pi")
        .trim();
}

/* =========================================================
   B. POLYNOMIAL ALGEBRA
   Coefficients are stored in ascending order.
========================================================= */

function v9TrimPoly(poly) {
    const out = poly.map(Number);

    while (
        out.length > 1 &&
        Math.abs(out[out.length - 1]) < 1e-13
    ) {
        out.pop();
    }

    return out.length ? out : [0];
}

function v9AddPoly(a, b) {
    const out = Array(
        Math.max(a.length, b.length)
    ).fill(0);

    for (let i = 0; i < out.length; i++) {
        out[i] = (a[i] || 0) + (b[i] || 0);
    }

    return v9TrimPoly(out);
}

function v9ScalePoly(a, k) {
    return v9TrimPoly(a.map(v => v * k));
}

function v9SubPoly(a, b) {
    return v9AddPoly(a, v9ScalePoly(b, -1));
}

function v9MulPoly(a, b) {
    if (
        a.length + b.length - 2 >
        MAX_POLYNOMIAL_DEGREE_V9
    ) {
        throw new Error(
            `Đa thức vượt bậc ${MAX_POLYNOMIAL_DEGREE_V9}.`
        );
    }

    const out = Array(
        a.length + b.length - 1
    ).fill(0);

    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
            out[i + j] += a[i] * b[j];
        }
    }

    return v9TrimPoly(out);
}

function v9PowPoly(a, n) {
    if (
        !Number.isInteger(n) ||
        n < 0 ||
        n > MAX_POLYNOMIAL_DEGREE_V9
    ) {
        throw new Error(
            "Số mũ đa thức phải là số nguyên không âm, tối đa 12."
        );
    }

    let result = [1];

    for (let i = 0; i < n; i++) {
        result = v9MulPoly(result, a);
    }

    return result;
}

function v9PolyFromAST(node, variable = "x") {
    if (!node) {
        throw new Error("AST đa thức trống.");
    }

    if (node.type === "number") {
        return [
            v9Finite(node.value, "Hệ số")
        ];
    }

    if (node.type === "variable") {
        if (node.name === variable) return [0, 1];
        if (node.name === "pi") return [Math.PI];
        if (node.name === "e") return [Math.E];

        throw new Error(
            `Đa thức có biến ${node.name} ngoài biến ${variable}.`
        );
    }

    if (node.type === "unary") {
        const p = v9PolyFromAST(
            node.argument,
            variable
        );

        return node.operator === "-"
            ? v9ScalePoly(p, -1)
            : p;
    }

    if (node.type !== "binary") {
        throw new Error(
            "Biểu thức chứa hàm không phải đa thức."
        );
    }

    const a = v9PolyFromAST(node.left, variable);
    const b = v9PolyFromAST(node.right, variable);

    switch (node.operator) {
        case "+":
            return v9AddPoly(a, b);

        case "-":
            return v9SubPoly(a, b);

        case "*":
            return v9MulPoly(a, b);

        case "/":
            if (
                b.length !== 1 ||
                Math.abs(b[0]) < 1e-14
            ) {
                throw new Error(
                    "Mẫu đa thức phải là hằng số khác 0."
                );
            }

            return v9ScalePoly(a, 1 / b[0]);

        case "^":
            if (b.length !== 1) {
                throw new Error(
                    "Số mũ đa thức phải là hằng số."
                );
            }

            return v9PowPoly(a, b[0]);

        default:
            throw new Error(
                "Phép toán đa thức không hỗ trợ."
            );
    }
}

function v9PolyEval(c, x) {
    let y = 0;

    for (let i = c.length - 1; i >= 0; i--) {
        y = y * x + c[i];
    }

    return y;
}

function v9PolyDerivative(c) {
    if (c.length <= 1) return [0];

    return v9TrimPoly(
        c.slice(1).map(
            (v, i) => v * (i + 1)
        )
    );
}

function v9PolyScaleAt(c, x) {
    const ax = Math.max(1, Math.abs(x));
    let sum = 0;

    for (let i = 0; i < c.length; i++) {
        sum += Math.abs(c[i]) * Math.pow(ax, i);
    }

    return Math.max(1, sum);
}

function v9BisectPoly(
    c,
    left,
    right,
    tolerance = 1e-11,
    iterations = 2000
) {
    let fl = v9PolyEval(c, left);
    let fr = v9PolyEval(c, right);

    if (
        Math.abs(fl) <=
        tolerance * v9PolyScaleAt(c, left)
    ) {
        return left;
    }

    if (
        Math.abs(fr) <=
        tolerance * v9PolyScaleAt(c, right)
    ) {
        return right;
    }

    if (fl * fr > 0) return null;

    for (let i = 0; i < iterations; i++) {
        const mid = (left + right) / 2;
        const fm = v9PolyEval(c, mid);

        if (
            Math.abs(fm) <=
                tolerance * v9PolyScaleAt(c, mid) ||
            Math.abs(right - left) <=
                tolerance * Math.max(1, Math.abs(mid))
        ) {
            return mid;
        }

        if (fl * fm <= 0) {
            right = mid;
            fr = fm;
        } else {
            left = mid;
            fl = fm;
        }
    }

    return (left + right) / 2;
}

function v9UniqueNumbers(values, tolerance = 1e-7) {
    const sorted = values
        .filter(Number.isFinite)
        .sort((a, b) => a - b);

    const out = [];

    for (const x of sorted) {
        if (
            !out.length ||
            Math.abs(
                x - out[out.length - 1]
            ) > tolerance * Math.max(1, Math.abs(x))
        ) {
            out.push(x);
        } else {
            out[out.length - 1] =
                (out[out.length - 1] + x) / 2;
        }
    }

    return out;
}

function v9RealRoots(c, options = {}) {
    c = v9TrimPoly(c.slice());

    const degree = c.length - 1;

    const tol = Number(options.tolerance) > 0
        ? Number(options.tolerance)
        : 1e-10;

    const maxIterations = Math.max(
        100,
        Math.min(
            10000,
            Number(options.maxIterations) || 2500
        )
    );

    if (degree <= 0) {
        return {
            roots: [],
            criticalPoints: [],
            converged: true
        };
    }

    if (degree === 1) {
        return {
            roots: [-c[0] / c[1]],
            criticalPoints: [],
            converged: true
        };
    }

    const critical = v9RealRoots(
        v9PolyDerivative(c),
        {
            tolerance: tol,
            maxIterations
        }
    ).roots;

    const lead = Math.abs(c[degree]);

    const bound = 1 + Math.max(
        0,
        ...c.slice(0, degree).map(
            v => Math.abs(v / lead)
        )
    );

    const points = [
        -bound,
        ...critical.filter(
            x => x > -bound && x < bound
        ),
        bound
    ].sort((a, b) => a - b);

    const roots = [];

    for (const x of points) {
        if (
            Math.abs(v9PolyEval(c, x)) <=
            tol * 50 * v9PolyScaleAt(c, x)
        ) {
            roots.push(x);
        }
    }

    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];

        const fa = v9PolyEval(c, a);
        const fb = v9PolyEval(c, b);

        if (fa * fb < 0) {
            const root = v9BisectPoly(
                c,
                a,
                b,
                tol,
                maxIterations
            );

            if (root !== null) {
                roots.push(root);
            }
        }
    }

    const unique = v9UniqueNumbers(
        roots,
        Math.max(1e-8, tol * 100)
    );

    return {
        roots: unique,
        criticalPoints: critical,
        bound,
        converged: unique.every(
            x =>
                Math.abs(v9PolyEval(c, x)) <=
                1e-6 * v9PolyScaleAt(c, x)
        )
    };
}

/* =========================================================
   C. COMPLEX POLYNOMIAL ROOTS - DURAND KERNER
========================================================= */

function v9C(re, im = 0) {
    return { re, im };
}

function v9CAdd(a, b) {
    return v9C(a.re + b.re, a.im + b.im);
}

function v9CSub(a, b) {
    return v9C(a.re - b.re, a.im - b.im);
}

function v9CMul(a, b) {
    return v9C(
        a.re * b.re - a.im * b.im,
        a.re * b.im + a.im * b.re
    );
}

function v9CDiv(a, b) {
    const d = b.re * b.re + b.im * b.im;

    if (d < 1e-28) {
        throw new Error("Mẫu số phức gần bằng 0.");
    }

    return v9C(
        (a.re * b.re + a.im * b.im) / d,
        (a.im * b.re - a.re * b.im) / d
    );
}

function v9CAbs(a) {
    return Math.hypot(a.re, a.im);
}

function v9ComplexPolyEval(c, z) {
    let out = v9C(0, 0);

    for (let i = c.length - 1; i >= 0; i--) {
        out = v9CAdd(
            v9CMul(out, z),
            v9C(c[i], 0)
        );
    }

    return out;
}

function v9ComplexRoots(c, options = {}) {
    c = v9TrimPoly(c.slice());

    const degree = c.length - 1;

    if (degree <= 0) {
        return {
            roots: [],
            converged: true,
            iterations: 0,
            maxResidual: 0
        };
    }

    if (degree === 1) {
        return {
            roots: [
                v9C(-c[0] / c[1], 0)
            ],
            converged: true,
            iterations: 0,
            maxResidual: 0
        };
    }

    const radius = Math.max(
        1,
        1 + Math.max(
            0,
            ...c.slice(0, -1).map(
                v => Math.abs(v / c[degree])
            )
        )
    );

    let roots = Array.from(
        { length: degree },
        (_, k) => {
            const angle =
                2 * Math.PI * (k + 0.371) / degree;

            return v9C(
                radius * Math.cos(angle),
                radius * Math.sin(angle)
            );
        }
    );

    const tol = Number(options.tolerance) > 0
        ? Number(options.tolerance)
        : 1e-11;

    const maxIterations = Math.max(
        200,
        Math.min(
            10000,
            Number(options.maxIterations) || 3000
        )
    );

    let converged = false;
    let iteration = 0;

    for (; iteration < maxIterations; iteration++) {
        let maxDelta = 0;

        const next = roots.map((z, i) => {
            let denominator = v9C(1, 0);

            for (let j = 0; j < degree; j++) {
                if (j !== i) {
                    denominator = v9CMul(
                        denominator,
                        v9CSub(z, roots[j])
                    );
                }
            }

            if (v9CAbs(denominator) < 1e-25) {
                denominator = v9CAdd(
                    denominator,
                    v9C(1e-12 * (i + 1), 1e-12)
                );
            }

            let delta = v9C(0, 0);

            try {
                delta = v9CDiv(
                    v9ComplexPolyEval(c, z),
                    denominator
                );
            } catch (_) {}

            maxDelta = Math.max(
                maxDelta,
                v9CAbs(delta)
            );

            return v9CSub(z, delta);
        });

        roots = next;

        if (maxDelta < tol) {
            converged = true;
            iteration++;
            break;
        }
    }

    const maxResidual = Math.max(
        ...roots.map(
            z => v9CAbs(v9ComplexPolyEval(c, z))
        )
    );

    roots.sort(
        (a, b) => a.re - b.re || a.im - b.im
    );

    return {
        roots,
        converged,
        iterations: iteration,
        maxResidual
    };
}

function solvePolynomialEquationV9(equation, options = {}) {
    try {
        const normalized = normalizeMathInputV9(equation);
        const parts = splitEquation(normalized);
        const variable = String(
            options.variable || "x"
        ).toLowerCase();

        const left = v9PolyFromAST(
            parseMathExpression(parts.left),
            variable
        );

        const right = v9PolyFromAST(
            parseMathExpression(parts.right),
            variable
        );

        const coefficients = v9TrimPoly(
            v9SubPoly(left, right)
        );

        const degree = coefficients.length - 1;

        if (degree > MAX_POLYNOMIAL_DEGREE_V9) {
            throw new Error(
                `Chỉ hỗ trợ phương trình đa thức tối đa bậc ${MAX_POLYNOMIAL_DEGREE_V9}.`
            );
        }

        const scale = Math.max(
            1,
            ...coefficients.map(Math.abs)
        );

        const c = coefficients.map(v => v / scale);

        if (degree === 0) {
            return Math.abs(c[0]) < 1e-12
                ? {
                    success: true,
                    type: "identity",
                    degree,
                    solution: "Vô số nghiệm",
                    coefficients
                }
                : {
                    success: true,
                    type: "contradiction",
                    degree,
                    solution: [],
                    conclusion: "Phương trình vô nghiệm.",
                    coefficients
                };
        }

        const real = v9RealRoots(c, options);

        const complex = options.includeComplex === false
            ? null
            : v9ComplexRoots(c, options);

        const realRoots = real.roots.map(
            x => cleanNumber(
                x,
                options.precision || CONFIG.precision
            )
        );

        const complexRoots = complex
            ? complex.roots.map(z => ({
                real: cleanNumber(
                    z.re,
                    options.precision || CONFIG.precision
                ),
                imaginary: cleanNumber(
                    z.im,
                    options.precision || CONFIG.precision
                ),
                residual: cleanNumber(
                    v9CAbs(v9ComplexPolyEval(c, z)),
                    8
                )
            }))
            : undefined;

        return {
            success: true,
            type: degree === 1
                ? "linear"
                : degree === 2
                    ? "quadratic"
                    : "polynomial",

            domain: "equation",
            variable,
            degree,
            coefficients,
            solution: realRoots,
            realRoots,
            complexRoots,
            rootCount: realRoots.length,

            method:
                "Đạo hàm đệ quy + chia đôi cho nghiệm thực; Durand–Kerner cho nghiệm phức",

            approximate: degree >= 3,
            converged:
                real.converged &&
                (!complex || complex.converged),

            iterations: complex
                ? complex.iterations
                : 0,

            maxResidual: complex
                ? cleanNumber(complex.maxResidual, 8)
                : null,

            note:
                "Nghiệm số là nghiệm gần đúng. Nghiệm bội hoặc nghiệm rất gần nhau cần được kiểm tra sai số riêng."
        };
    } catch (error) {
        return {
            success: false,
            domain: "equation",
            message: "Không giải được phương trình đa thức.",
            error: error.message
        };
    }
}

/* =========================================================
   D. RATIONAL FUNCTION AND INEQUALITY SUPPORT
========================================================= */

function v9RationalFromAST(node, variable = "x") {
    if (
        node.type === "number" ||
        node.type === "variable"
    ) {
        return {
            numerator: v9PolyFromAST(node, variable),
            denominator: [1]
        };
    }

    if (node.type === "unary") {
        const r = v9RationalFromAST(
            node.argument,
            variable
        );

        return {
            numerator: node.operator === "-"
                ? v9ScalePoly(r.numerator, -1)
                : r.numerator,
            denominator: r.denominator
        };
    }

    if (node.type !== "binary") {
        throw new Error(
            "Bất phương trình hiện hỗ trợ hàm hữu tỉ, chưa hỗ trợ hàm lượng giác hoặc log."
        );
    }

    const a = v9RationalFromAST(node.left, variable);
    const b = v9RationalFromAST(node.right, variable);

    switch (node.operator) {
        case "+":
            return {
                numerator: v9AddPoly(
                    v9MulPoly(a.numerator, b.denominator),
                    v9MulPoly(b.numerator, a.denominator)
                ),
                denominator: v9MulPoly(
                    a.denominator,
                    b.denominator
                )
            };

        case "-":
            return {
                numerator: v9SubPoly(
                    v9MulPoly(a.numerator, b.denominator),
                    v9MulPoly(b.numerator, a.denominator)
                ),
                denominator: v9MulPoly(
                    a.denominator,
                    b.denominator
                )
            };

        case "*":
            return {
                numerator: v9MulPoly(
                    a.numerator,
                    b.numerator
                ),
                denominator: v9MulPoly(
                    a.denominator,
                    b.denominator
                )
            };

        case "/":
            if (
                b.numerator.length === 1 &&
                Math.abs(b.numerator[0]) < 1e-14
            ) {
                throw new Error("Chia cho 0.");
            }

            return {
                numerator: v9MulPoly(
                    a.numerator,
                    b.denominator
                ),
                denominator: v9MulPoly(
                    a.denominator,
                    b.numerator
                )
            };

        case "^":
            if (
                b.denominator.length !== 1 ||
                b.numerator.length !== 1 ||
                !Number.isInteger(b.numerator[0])
            ) {
                throw new Error(
                    "Số mũ phải là số nguyên."
                );
            }

            if (b.numerator[0] >= 0) {
                return {
                    numerator: v9PowPoly(
                        a.numerator,
                        b.numerator[0]
                    ),
                    denominator: v9PowPoly(
                        a.denominator,
                        b.numerator[0]
                    )
                };
            }

            return {
                numerator: v9PowPoly(
                    a.denominator,
                    -b.numerator[0]
                ),
                denominator: v9PowPoly(
                    a.numerator,
                    -b.numerator[0]
                )
            };

        default:
            throw new Error(
                "Phép toán hữu tỉ không hỗ trợ."
            );
    }
}

function solvePolynomialInequality(inequality, options = {}) {
    try {
        const relation = v9SplitRelation(
            normalizeMathInputV9(inequality)
        );

        if (
            !["<", ">", "<=", ">=", "!=", "<>", "="]
                .includes(relation.operator)
        ) {
            throw new Error(
                "Dấu bất đẳng thức không hợp lệ."
            );
        }

        const variable = String(
            options.variable || "x"
        ).toLowerCase();

        const left = v9RationalFromAST(
            parseMathExpression(relation.left),
            variable
        );

        const right = v9RationalFromAST(
            parseMathExpression(relation.right),
            variable
        );

        const numerator = v9SubPoly(
            v9MulPoly(left.numerator, right.denominator),
            v9MulPoly(right.numerator, left.denominator)
        );

        const denominator = v9MulPoly(
            left.denominator,
            right.denominator
        );

        const zeros = v9RealRoots(
            numerator,
            options
        ).roots;

        const poles = v9RealRoots(
            denominator,
            options
        ).roots;

        const critical = v9UniqueNumbers(
            [...zeros, ...poles].sort((a, b) => a - b),
            1e-8
        );

        const bound =
            Math.max(10, ...critical.map(Math.abs)) * 2 + 10;

        const points = [
            -Infinity,
            ...critical,
            Infinity
        ];

        const intervals = [];

        const test = x => {
            const den = v9PolyEval(denominator, x);

            if (Math.abs(den) < 1e-12) {
                return NaN;
            }

            return v9PolyEval(numerator, x) / den;
        };

        const accepts = value => {
            if (!Number.isFinite(value)) return false;

            switch (relation.operator) {
                case "<":
                    return value < 0;

                case ">":
                    return value > 0;

                case "<=":
                    return value <= 0;

                case ">=":
                    return value >= 0;

                case "!=":
                case "<>":
                    return value !== 0;

                case "=":
                    return value === 0;

                default:
                    return false;
            }
        };

        for (let i = 0; i < points.length - 1; i++) {
            const l = points[i];
            const r = points[i + 1];

            const sample =
                l === -Infinity
                    ? (r - bound)
                    : r === Infinity
                        ? (l + bound)
                        : (l + r) / 2;

            const value = test(sample);

            if (accepts(value)) {
                intervals.push({
                    from: l,
                    to: r,
                    leftClosed: false,
                    rightClosed: false
                });
            }
        }

        const includedPoints = [];

        if (
            ["<=", ">=", "="]
                .includes(relation.operator)
        ) {
            for (const root of zeros) {
                if (
                    !poles.some(
                        p => Math.abs(p - root) < 1e-7
                    )
                ) {
                    includedPoints.push(root);
                }
            }
        }

        return {
            success: true,
            type: "polynomial-inequality",
            variable,
            relation: relation.operator,
            numerator,
            denominator,
            criticalPoints: critical,
            zeros,
            excludedPoles: poles,
            intervals,
            includedPoints,
            solutionText: v9FormatIntervals(
                intervals,
                includedPoints
            ),
            approximate: true,
            note:
                "Các mốc nghiệm được tìm bằng số. Với nghiệm bội hoặc điểm cực gần nhau, cần kiểm tra sai số; hàm lượng giác, căn và log chưa được xử lý đầy đủ trong bộ bất phương trình này."
        };
    } catch (error) {
        return {
            success: false,
            domain: "inequality",
            message: "Không giải được bất phương trình.",
            error: error.message
        };
    }
}

function v9FormatIntervals(intervals, points = []) {
    const parts = intervals.map(v =>
        `(${v.from === -Infinity ? "-∞" : cleanNumber(v.from)}, ${v.to === Infinity ? "+∞" : cleanNumber(v.to)})`
    );

    for (const p of points) {
        parts.push(`{${cleanNumber(p)}}`);
    }

    return parts.length
        ? parts.join(" ∪ ")
        : "∅";
}

/* =========================================================
   E. LINEAR SYSTEMS AND MATRIX ALGEBRA
========================================================= */

function v9ValidateMatrix(matrix, square = false) {
    if (
        !Array.isArray(matrix) ||
        !matrix.length ||
        !Array.isArray(matrix[0])
    ) {
        throw new Error("Ma trận không hợp lệ.");
    }

    const cols = matrix[0].length;

    if (
        !cols ||
        matrix.length > MAX_MATRIX_SIZE_V9 ||
        cols > MAX_MATRIX_SIZE_V9
    ) {
        throw new Error(
            "Kích thước ma trận vượt giới hạn."
        );
    }

    if (
        matrix.some(
            row =>
                !Array.isArray(row) ||
                row.length !== cols ||
                row.some(v => !Number.isFinite(Number(v)))
        )
    ) {
        throw new Error(
            "Các hàng ma trận phải có cùng số cột và chứa số hữu hạn."
        );
    }

    if (square && matrix.length !== cols) {
        throw new Error("Ma trận phải vuông.");
    }

    return matrix.map(row => row.map(Number));
}

function matrixMultiply(A, B) {
    A = v9ValidateMatrix(A);
    B = v9ValidateMatrix(B);

    if (A[0].length !== B.length) {
        throw new Error(
            "Số cột A phải bằng số hàng B."
        );
    }

    return A.map(row =>
        B[0].map((_, j) =>
            row.reduce(
                (s, v, k) => s + v * B[k][j],
                0
            )
        )
    );
}

function matrixTranspose(A) {
    A = v9ValidateMatrix(A);

    return A[0].map(
        (_, j) => A.map(row => row[j])
    );
}

function matrixDeterminant(matrix) {
    const A = v9ValidateMatrix(
        matrix,
        true
    ).map(row => row.slice());

    const n = A.length;
    let det = 1;
    let sign = 1;

    for (let col = 0; col < n; col++) {
        let pivot = col;

        for (let row = col + 1; row < n; row++) {
            if (
                Math.abs(A[row][col]) >
                Math.abs(A[pivot][col])
            ) {
                pivot = row;
            }
        }

        if (Math.abs(A[pivot][col]) < 1e-12) {
            return 0;
        }

        if (pivot !== col) {
            [A[pivot], A[col]] = [
                A[col],
                A[pivot]
            ];

            sign *= -1;
        }

        const p = A[col][col];
        det *= p;

        for (let row = col + 1; row < n; row++) {
            const factor = A[row][col] / p;

            for (let j = col + 1; j < n; j++) {
                A[row][j] -= factor * A[col][j];
            }
        }
    }

    return cleanNumber(sign * det);
}

function matrixInverse(matrix) {
    const A = v9ValidateMatrix(matrix, true);
    const n = A.length;

    const aug = A.map((row, i) => [
        ...row,
        ...Array.from(
            { length: n },
            (_, j) => i === j ? 1 : 0
        )
    ]);

    for (let col = 0; col < n; col++) {
        let pivot = col;

        for (let row = col + 1; row < n; row++) {
            if (
                Math.abs(aug[row][col]) >
                Math.abs(aug[pivot][col])
            ) {
                pivot = row;
            }
        }

        if (Math.abs(aug[pivot][col]) < 1e-12) {
            throw new Error(
                "Ma trận suy biến, không có ma trận nghịch đảo."
            );
        }

        [aug[pivot], aug[col]] = [
            aug[col],
            aug[pivot]
        ];

        const p = aug[col][col];

        for (let j = 0; j < 2 * n; j++) {
            aug[col][j] /= p;
        }

        for (let row = 0; row < n; row++) {
            if (row === col) continue;

            const factor = aug[row][col];

            for (let j = 0; j < 2 * n; j++) {
                aug[row][j] -= factor * aug[col][j];
            }
        }
    }

    return aug.map(
        row => row.slice(n).map(v => cleanNumber(v))
    );
}

function solveLinearSystem(matrix, constants) {
    const A = v9ValidateMatrix(matrix);
    const b = constants.map(Number);

    if (
        A.length !== b.length ||
        b.some(v => !Number.isFinite(v))
    ) {
        throw new Error(
            "Số phương trình và số hằng số không khớp."
        );
    }

    const rows = A.length;
    const cols = A[0].length;

    const aug = A.map(
        (row, i) => [...row, b[i]]
    );

    let pivotRow = 0;
    const pivots = [];

    for (
        let col = 0;
        col < cols && pivotRow < rows;
        col++
    ) {
        let pivot = pivotRow;

        for (let r = pivotRow + 1; r < rows; r++) {
            if (
                Math.abs(aug[r][col]) >
                Math.abs(aug[pivot][col])
            ) {
                pivot = r;
            }
        }

        if (Math.abs(aug[pivot][col]) < 1e-11) {
            continue;
        }

        [aug[pivot], aug[pivotRow]] = [
            aug[pivotRow],
            aug[pivot]
        ];

        const p = aug[pivotRow][col];

        for (let j = col; j <= cols; j++) {
            aug[pivotRow][j] /= p;
        }

        for (let r = 0; r < rows; r++) {
            if (r === pivotRow) continue;

            const factor = aug[r][col];

            for (let j = col; j <= cols; j++) {
                aug[r][j] -= factor * aug[pivotRow][j];
            }
        }

        pivots.push(col);
        pivotRow++;
    }

    for (let r = 0; r < rows; r++) {
        const allZero = aug[r]
            .slice(0, cols)
            .every(v => Math.abs(v) < 1e-10);

        if (
            allZero &&
            Math.abs(aug[r][cols]) >= 1e-10
        ) {
            return {
                success: true,
                type: "inconsistent",
                rank: pivots.length,
                solution: null,
                conclusion: "Hệ vô nghiệm."
            };
        }
    }

    if (pivots.length < cols) {
        return {
            success: true,
            type: "underdetermined",
            rank: pivots.length,
            variables: cols,
            augmentedMatrix: aug,
            pivotColumns: pivots,
            conclusion:
                "Hệ có vô số nghiệm hoặc còn tham số tự do."
        };
    }

    const solution = Array(cols).fill(0);

    pivots.forEach(
        (col, r) => solution[col] = cleanNumber(aug[r][cols])
    );

    return {
        success: true,
        type: "unique",
        rank: pivots.length,
        solution,
        variables: solution.map(
            (v, i) => ({
                name: `x${i + 1}`,
                value: v
            })
        )
    };
}

/* =========================================================
   F. LIMITS AND NUMERICAL CALCULUS
========================================================= */

function v9EvaluateAt(ast, variable, x) {
    return evaluateExpression(
        ast,
        { [variable]: x }
    );
}

function v9EstimateLimit(expression, point, options = {}) {
    const ast = parseMathExpression(expression);
    const variable = String(options.variable || "x");

    const x0 =
        point === "Infinity" ||
        point === "+Infinity"
            ? Infinity
            : point === "-Infinity"
                ? -Infinity
                : Number(point);

    const tolerance = Number(options.tolerance) > 0
        ? Number(options.tolerance)
        : 1e-7;

    const samples = [];
    let values = [];

    if (Number.isFinite(x0)) {
        const direction = options.direction || "both";

        const sides = direction === "left"
            ? [-1]
            : direction === "right"
                ? [1]
                : [-1, 1];

        for (const side of sides) {
            let previous;

            for (let i = 1; i <= 18; i++) {
                const h =
                    Math.pow(10, -i / 2) *
                    Math.max(1, Math.abs(x0));

                const x = x0 + side * h;

                let y;

                try {
                    y = v9EvaluateAt(ast, variable, x);
                } catch (_) {
                    continue;
                }

                if (!Number.isFinite(y)) continue;

                samples.push({
                    x,
                    y,
                    side: side < 0 ? "left" : "right"
                });

                if (
                    previous !== undefined &&
                    Math.abs(y - previous) <=
                    tolerance * Math.max(1, Math.abs(y))
                ) {
                    values.push(y);
                }

                previous = y;
            }
        }
    } else {
        for (let i = 2; i <= 18; i++) {
            const x =
                Math.pow(10, i) *
                (x0 < 0 ? -1 : 1);

            try {
                const y = v9EvaluateAt(ast, variable, x);

                if (Number.isFinite(y)) {
                    samples.push({ x, y });
                    values.push(y);
                }
            } catch (_) {}
        }
    }

    if (!values.length && samples.length) {
        values = samples.slice(-5).map(s => s.y);
    }

    if (!values.length) {
        return {
            success: false,
            expression,
            point,
            message:
                "Không ước lượng được giới hạn từ các mẫu số."
        };
    }

    const tail = values.slice(
        -Math.min(5, values.length)
    );

    const estimate = tail.reduce(
        (a, b) => a + b,
        0
    ) / tail.length;

    const spread = Math.max(
        ...tail.map(v => Math.abs(v - estimate))
    );

    const stable =
        spread <=
        tolerance * Math.max(1, Math.abs(estimate)) * 20;

    const left = samples
        .filter(s => s.side === "left")
        .slice(-3);

    const right = samples
        .filter(s => s.side === "right")
        .slice(-3);

    const leftEstimate = left.length
        ? left.reduce((s, v) => s + v.y, 0) / left.length
        : undefined;

    const rightEstimate = right.length
        ? right.reduce((s, v) => s + v.y, 0) / right.length
        : undefined;

    const twoSidedAgree =
        leftEstimate === undefined ||
        rightEstimate === undefined ||
        Math.abs(leftEstimate - rightEstimate) <=
        tolerance *
        Math.max(
            1,
            Math.abs(leftEstimate),
            Math.abs(rightEstimate)
        ) * 50;

    return {
        success: true,
        expression,
        variable,
        point,
        estimate: cleanNumber(estimate, 10),
        leftEstimate: leftEstimate === undefined
            ? undefined
            : cleanNumber(leftEstimate, 10),
        rightEstimate: rightEstimate === undefined
            ? undefined
            : cleanNumber(rightEstimate, 10),
        stable,
        twoSidedAgree,
        samples: samples.slice(-12),
        method:
            "Ước lượng số bằng dãy điểm tiến đến điểm giới hạn",
        warning:
            "Đây là ước lượng số, không thay thế chứng minh giới hạn bằng biến đổi đại số hoặc định lý giải tích."
    };
}

function solveLimit(expression, point, options = {}) {
    const exact = solveRationalLimit(
        expression,
        point,
        options
    );

    if (exact && exact.success) {
        return exact;
    }

    const result = v9EstimateLimit(
        expression,
        point,
        options
    );

    if (!result.success) return result;

    if (!result.stable || !result.twoSidedAgree) {
        result.conclusion =
            "Chưa đủ bằng chứng số để kết luận giới hạn tồn tại hữu hạn.";
    } else {
        result.conclusion =
            `Giới hạn được ước lượng gần ${result.estimate}.`;
    }

    return result;
}

function solveNumericalDerivative(expression, x, options = {}) {
    const ast = parseMathExpression(expression);
    const variable = String(options.variable || "x");

    x = v9Finite(x, "Điểm tính đạo hàm");

    const h = Number(options.step) > 0
        ? Number(options.step)
        : Math.pow(Number.EPSILON, 1 / 5) *
            Math.max(1, Math.abs(x));

    const f = t => v9EvaluateAt(ast, variable, t);

    const value = (
        f(x - 2 * h) -
        8 * f(x - h) +
        8 * f(x + h) -
        f(x + 2 * h)
    ) / (12 * h);

    return {
        success: Number.isFinite(value),
        expression,
        x,
        derivative: cleanNumber(value),
        method: "Sai phân trung tâm 5 điểm",
        step: h,
        approximate: true
    };
}

function solveNumericalSecondDerivative(
    expression,
    x,
    options = {}
) {
    const ast = parseMathExpression(expression);
    const variable = String(options.variable || "x");

    x = v9Finite(x);

    const h = Number(options.step) > 0
        ? Number(options.step)
        : Math.pow(Number.EPSILON, 1 / 4) *
            Math.max(1, Math.abs(x));

    const f = t => v9EvaluateAt(ast, variable, t);

    const value = (
        -f(x + 2 * h) +
        16 * f(x + h) -
        30 * f(x) +
        16 * f(x - h) -
        f(x - 2 * h)
    ) / (12 * h * h);

    return {
        success: Number.isFinite(value),
        expression,
        x,
        secondDerivative: cleanNumber(value),
        method: "Sai phân trung tâm 5 điểm",
        step: h,
        approximate: true
    };
}

/* =========================================================
   G. FUNCTION ANALYSIS
========================================================= */

function analyzeFunction(expression, options = {}) {
    const ast = parseMathExpression(expression);
    const variable = String(options.variable || "x");

    const from = Number(options.from ?? -10);
    const to = Number(options.to ?? 10);

    const samples = Math.max(
        50,
        Math.min(
            5000,
            Number(options.samples) || 500
        )
    );

    if (
        !Number.isFinite(from) ||
        !Number.isFinite(to) ||
        from >= to
    ) {
        throw new Error(
            "Khoảng khảo sát không hợp lệ."
        );
    }

    const f = x => v9EvaluateAt(ast, variable, x);
    const step = (to - from) / samples;

    const points = [];

    let min = null;
    let max = null;

    for (let i = 0; i <= samples; i++) {
        const x = from + i * step;

        try {
            const y = f(x);

            if (Number.isFinite(y)) {
                points.push({ x, y });

                if (!min || y < min.y) {
                    min = { x, y };
                }

                if (!max || y > max.y) {
                    max = { x, y };
                }
            }
        } catch (_) {}
    }

    const roots = [];

    for (let i = 0; i < points.length - 1; i++) {
        if (points[i].y === 0) {
            roots.push(points[i].x);
        } else if (
            points[i].y * points[i + 1].y < 0
        ) {
            let l = points[i].x;
            let r = points[i + 1].x;
            let fl = points[i].y;

            for (let k = 0; k < 60; k++) {
                const m = (l + r) / 2;
                const fm = f(m);

                if (Math.abs(fm) < 1e-10) {
                    l = r = m;
                    break;
                }

                if (fl * fm <= 0) {
                    r = m;
                } else {
                    l = m;
                    fl = fm;
                }
            }

            roots.push((l + r) / 2);
        }
    }

    const slopes = [];

    for (let i = 1; i < points.length - 1; i++) {
        const left =
            (points[i].y - points[i - 1].y) / step;

        const right =
            (points[i + 1].y - points[i].y) / step;

        slopes.push({
            x: points[i].x,
            derivative: (left + right) / 2
        });
    }

    const critical = [];

    for (let i = 1; i < slopes.length; i++) {
        if (
            slopes[i - 1].derivative *
            slopes[i].derivative < 0
        ) {
            critical.push(slopes[i].x);
        }
    }

    const monotonic = [];

    let start = from;
    let trend = null;

    for (let i = 1; i < points.length; i++) {
        const next =
            points[i].y > points[i - 1].y
                ? "increasing"
                : points[i].y < points[i - 1].y
                    ? "decreasing"
                    : "constant";

        if (trend === null) {
            trend = next;
        }

        if (next !== trend) {
            monotonic.push({
                from: start,
                to: points[i - 1].x,
                trend
            });

            start = points[i - 1].x;
            trend = next;
        }
    }

    if (trend !== null) {
        monotonic.push({
            from: start,
            to,
            trend
        });
    }

    return {
        success: true,
        expression,
        interval: [from, to],
        sampleCount: points.length,
        approximate: true,
        roots: v9UniqueNumbers(roots),
        approximateCriticalPoints:
            v9UniqueNumbers(critical),
        approximateMinimum: min,
        approximateMaximum: max,
        monotonicIntervals: monotonic,
        method:
            "Khảo sát số trên lưới điểm; không tự chứng minh các kết luận toàn cục.",
        warning:
            "Các điểm cực trị, nghiệm tiếp xúc và tiệm cận có thể bị bỏ sót nếu bước lấy mẫu chưa đủ nhỏ."
    };
}

/* =========================================================
   H. SEQUENCES AND ELEMENTARY WORD PROBLEMS
========================================================= */

function solveArithmeticSequence(options = {}) {
    const a1 = v9Finite(options.a1, "a1");
    const d = v9Finite(options.d, "Công sai");
    const n = Number(options.n);

    if (!Number.isInteger(n) || n < 1) {
        throw new Error(
            "n phải là số nguyên dương."
        );
    }

    const an = a1 + (n - 1) * d;
    const sum = n * (2 * a1 + (n - 1) * d) / 2;

    return {
        success: true,
        type: "arithmetic-sequence",
        a1,
        d,
        n,
        an: cleanNumber(an),
        sum: cleanNumber(sum),
        formula:
            "a_n = a_1 + (n-1)d; S_n = n(a_1+a_n)/2"
    };
}

function solveGeometricSequence(options = {}) {
    const a1 = v9Finite(options.a1, "a1");
    const q = v9Finite(options.q, "Công bội");
    const n = Number(options.n);

    if (!Number.isInteger(n) || n < 1) {
        throw new Error(
            "n phải là số nguyên dương."
        );
    }

    const an = a1 * Math.pow(q, n - 1);

    const sum = Math.abs(q - 1) < 1e-14
        ? a1 * n
        : a1 * (1 - Math.pow(q, n)) / (1 - q);

    return {
        success: true,
        type: "geometric-sequence",
        a1,
        q,
        n,
        an: cleanNumber(an),
        sum: cleanNumber(sum),
        formula:
            "a_n = a_1 q^(n-1); S_n = a_1(1-q^n)/(1-q), q ≠ 1"
    };
}

function solveWordProblem(options = {}) {
    const type = v9Norm(
        options.type || ""
    ).replace(/[\s_-]+/g, "");

    const r = Number(options.ratio);

    if (
        type === "sumdifference" ||
        type === "tonghieu"
    ) {
        const sum = v9Finite(options.sum, "Tổng");
        const diff = v9Finite(options.difference, "Hiệu");

        return {
            success: true,
            type: "sum-difference",
            larger: (sum + diff) / 2,
            smaller: (sum - diff) / 2,
            steps: [
                "Số lớn = (Tổng + Hiệu)/2.",
                "Số bé = (Tổng - Hiệu)/2."
            ]
        };
    }

    if (
        type === "ratio" ||
        type === "tongti"
    ) {
        const sum = v9Finite(options.sum, "Tổng");

        if (!(r > 0)) {
            throw new Error(
                "Tỉ số phải dương."
            );
        }

        return {
            success: true,
            type: "ratio",
            first: sum / (1 + r),
            second: sum * r / (1 + r),
            ratio: r,
            steps: [
                "Quy phần thứ nhất là 1 phần.",
                "Phần thứ hai là ratio phần.",
                "Tổng số phần = 1 + ratio.",
                "Tìm giá trị một phần rồi suy ra hai số."
            ]
        };
    }

    if (
        type === "distance" ||
        type === "speedtime"
    ) {
        const speed = v9Finite(
            options.speed,
            "Vận tốc"
        );

        const time = v9Finite(
            options.time,
            "Thời gian"
        );

        return {
            success: true,
            type: "distance",
            distance: speed * time,
            formula: "s = v × t"
        };
    }

    if (
        type === "work" ||
        type === "workrate"
    ) {
        const rateA = v9Finite(
            options.rateA,
            "Năng suất A"
        );

        const rateB = v9Finite(
            options.rateB,
            "Năng suất B"
        );

        if (rateA <= 0 || rateB <= 0) {
            throw new Error(
                "Năng suất phải dương."
            );
        }

        return {
            success: true,
            type: "workrate",
            combinedRate: rateA + rateB,
            time: 1 / (rateA + rateB),
            formula:
                "Thời gian cùng làm = 1/(năng suất A + năng suất B)"
        };
    }

    throw new Error(
        "Dạng toán lời văn chưa hỗ trợ. Hiện có: sumDifference, ratio, distance, work."
    );
}

/* =========================================================
   I. DOMAIN DETECTION AND UNIVERSAL DISPATCHER
========================================================= */

function detectMathDomainV9(input) {
    const s = v9Norm(input)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d");

    if (/gioi han|lim\b/.test(s)) return "limit";

    if (
        /bat phuong trinh|bất phương trình|<=|>=/.test(s) ||
        /\d\s*[<>]\s*\d/.test(s)
    ) {
        return "inequality";
    }

    if (/dao ham|vi phan/.test(s)) return "derivative";

    if (/nguyen ham|tich phan/.test(s)) return "integral";

    if (/cap so cong|day so cong|so hang thu/.test(s)) return "sequence";

    if (
        /phan tram|\d+(?:[.,]\d+)?\s*%|tang .*%|giam .*%/.test(s)
    ) {
        return "percentage";
    }

    if (/doi .*don vi|chuyen doi don vi/.test(s)) {
        return "unit";
    }

    if (/cap so nhan|day so nhan/.test(s)) return "sequence";

    if (/ma tran|dinh thuc|nghich dao ma tran/.test(s)) {
        return "matrix";
    }

    if (/he phuong trinh/.test(s)) return "system";

    if (
        /xac suat|to hop|chinh hop|bayes|poisson|phan phoi/.test(s)
    ) {
        return "probability";
    }

    if (
        /thong ke|trung binh|trung vi|phuong sai|do lech chuan|tu phan vi/.test(s)
    ) {
        return "statistics";
    }

    if (
        /vect[oơ]|vector|oxyz|mat phang|duong thang|tich vo huong|tich co huong/.test(s)
    ) {
        return "vector";
    }

    if (
        /dien tich|chu vi|the tich|tam giac|hinh vuong|hinh tron|hinh cau|hinh tru|hinh non|hinh thang|hinh chop|hinh lap phuong/.test(s)
    ) {
        return "geometry";
    }

    if (/sin|cos|tan|cot|luong giac/.test(s)) {
        return "trigonometry";
    }

    if (
        /phuong trinh|tim x|giai x/.test(s) ||
        s.includes("=")
    ) {
        return "equation";
    }

    if (/phan so|quy dong|rut gon phan so/.test(s)) {
        return "fraction";
    }

    if (
        /tong va hieu|tong va ti|van toc|quang duong|nang suat/.test(s)
    ) {
        return "wordProblem";
    }

    return detectMathDomain(input);
}

function solveMathQuestionV9(question, options = {}) {
    const input = normalizeMathInputV9(question);

    if (!input) {
        return {
            success: false,
            message: "Bạn chưa nhập bài toán."
        };
    }

    if (input.length > CONFIG.maxInputLength) {
        return {
            success: false,
            message: "Bài toán vượt quá giới hạn."
        };
    }

    const domain =
        options.domain ||
        detectMathDomainV9(input);

    try {
        if (domain === "limit") {
            const m = input.match(
                /(?:lim|giới hạn|gioi han)\s*(?:\{?\s*x\s*->\s*([^}\s]+)\s*\}?)?\s*(?:của|cua)?\s*(.+)$/i
            );

            if (
                options.expression &&
                options.point !== undefined
            ) {
                return solveLimit(
                    options.expression,
                    options.point,
                    options
                );
            }

            if (m) {
                return solveLimit(
                    m[2],
                    m[1] || options.point,
                    options
                );
            }

            return {
                success: false,
                domain,
                message:
                    "Cung cấp options.expression và options.point, ví dụ solveLimit('sin(x)/x',0)."
            };
        }

        if (domain === "inequality") {
            const inequality = input.replace(
                /^(?:bất phương trình|bat phuong trinh)\s*[:：]?\s*/i,
                ""
            );

            return solvePolynomialInequality(
                inequality,
                options
            );
        }

        if (domain === "equation") {
            let equation = input.replace(
                /^(?:(?:giải|giai)\s+(?:phương trình|phuong trinh)|(?:giải|giai|phương trình|phuong trinh))\s*[:：]?\s*/i,
                ""
            );

            if (
                !equation.includes("=") &&
                options.expression
            ) {
                equation = options.expression + "=0";
            }

            const polynomialResult =
                solvePolynomialEquationV9(
                    equation,
                    options
                );

            if (polynomialResult.success) {
                return polynomialResult;
            }

            const rationalResult = solveRationalEquation(
                equation,
                options
            );

            if (rationalResult.success) {
                return rationalResult;
            }

            return solveGeneralEquationV9(
                equation,
                options
            );
        }

        if (domain === "derivative") {
            const expression =
                options.expression ||
                input.replace(
                    /^(?:tính\s+)?(?:đạo hàm(?:\s+của)?|dao ham(?: cua)?)\s*[:：]?\s*/i,
                    ""
                );

            return solveDerivativeV9(
                expression,
                options.variable || "x"
            );
        }

        if (domain === "integral") {
            if (
                options.lowerBound !== undefined &&
                options.upperBound !== undefined
            ) {
                return solveDefiniteIntegralV9(
                    options.expression,
                    options.lowerBound,
                    options.upperBound,
                    options
                );
            }

            const expression =
                options.expression ||
                input.replace(
                    /^(?:tính\s+)?(?:nguyên hàm(?:\s+của)?|tích phân(?:\s+của)?)\s*[:：]?\s*/i,
                    ""
                );

            return solveIndefiniteIntegralV9(
                expression,
                options.variable || "x"
            );
        }

        if (domain === "system") {
            return solveLinearSystem(
                options.matrix,
                options.constants
            );
        }

        if (domain === "matrix") {
            return solveMatrixOperation(options);
        }

        if (domain === "geometry") {
            return solveGeometryV9(options);
        }

        if (domain === "statistics") {
            return solveStatisticsV9(
                options.values || [],
                options
            );
        }

        if (domain === "probability") {
            return solveProbabilityV9(options);
        }

        if (domain === "vector") {
            return solveOxyzV9(options);
        }

        if (domain === "trigonometry") {
            return solveTrigonometryV9(options);
        }

        if (domain === "sequence") {
            return solveSequenceV9(options);
        }

        if (domain === "wordProblem") {
            return solveWordProblem(options);
        }

        if (domain === "percentage") {
            if (options.type) {
                return solvePercentage(options);
            }

            const pm = input.match(
                /(-?\d+(?:[.,]\d+)?)\s*%\s*(?:của|cua)\s*(-?\d+(?:[.,]\d+)?) /i
            );

            if (pm) {
                return solvePercentage({
                    type: "of",
                    percent: Number(pm[1].replace(",", ".")),
                    value: Number(pm[2].replace(",", "."))
                });
            }

            return {
                success: false,
                domain,
                message:
                    "Truyền options.type, options.percent và giá trị tương ứng để giải bài toán phần trăm."
            };
        }

        if (domain === "unit") {
            return convertUnit(
                options.value,
                options.from,
                options.to,
                options.category
            );
        }

        if (
            domain === "fraction" &&
            options.fraction
        ) {
            return solveFraction(
                options.fraction.a,
                options.fraction.b,
                options.fraction.operation
            );
        }

        const arithmeticExpression =
            options.expression ||
            input.replace(
                /^(?:tính|tinh|tính giá trị biểu thức|tinh gia tri bieu thuc)\s*[:：]?\s*/i,
                ""
            );

        return solveExpression(
            arithmeticExpression,
            options.variables || {}
        );
    } catch (error) {
        return {
            success: false,
            domain,
            message:
                "Không thể giải bài toán theo dữ liệu hiện tại.",
            error: error.message
        };
    }
}

/* =========================================================
   J. HIGH-LEVEL ADAPTERS
========================================================= */

function solveDerivativeV9(expression, variable = "x") {
    const ast = parseMathExpression(expression);

    const result = simplifyMathExpressionAST(
        v9DerivativeAST(ast, variable)
    );

    return {
        success: true,
        original: expression,
        derivative: formatExpression(result),
        ast: result,
        method:
            "Quy tắc đạo hàm tổng, hiệu, tích, thương và hàm hợp"
    };
}

function v9DerivativeAST(ast, variable = "x") {
    if (ast.type === "number") return v9Num(0);

    if (ast.type === "variable") {
        return v9Num(ast.name === variable ? 1 : 0);
    }

    if (ast.type === "unary") {
        return v9Unary(
            ast.operator,
            v9DerivativeAST(ast.argument, variable)
        );
    }

    if (ast.type === "binary") {
        const u = ast.left;
        const v = ast.right;

        const du = v9DerivativeAST(u, variable);
        const dv = v9DerivativeAST(v, variable);

        if (
            ast.operator === "+" ||
            ast.operator === "-"
        ) {
            return v9Bin(ast.operator, du, dv);
        }

        if (ast.operator === "*") {
            return v9Bin(
                "+",
                v9Bin("*", du, v9Clone(v)),
                v9Bin("*", v9Clone(u), dv)
            );
        }

        if (ast.operator === "/") {
            return v9Bin(
                "/",
                v9Bin(
                    "-",
                    v9Bin("*", du, v9Clone(v)),
                    v9Bin("*", v9Clone(u), dv)
                ),
                v9Bin(
                    "^",
                    v9Clone(v),
                    v9Num(2)
                )
            );
        }

        if (ast.operator === "^") {
            if (v.type === "number") {
                return v9Bin(
                    "*",
                    v9Bin(
                        "*",
                        v9Num(v.value),
                        v9Bin(
                            "^",
                            v9Clone(u),
                            v9Num(v.value - 1)
                        )
                    ),
                    du
                );
            }

            return v9Bin(
                "*",
                v9Bin("^", v9Clone(u), v9Clone(v)),
                v9Bin(
                    "+",
                    v9Bin(
                        "*",
                        dv,
                        v9Fn(
                            "ln",
                            v9Fn("abs", v9Clone(u))
                        )
                    ),
                    v9Bin(
                        "/",
                        v9Bin("*", v9Clone(v), du),
                        v9Clone(u)
                    )
                )
            );
        }
    }

    if (ast.type === "function") {
        const u = ast.argument;
        const du = v9DerivativeAST(u, variable);
        const one = v9Num(1);
        const two = v9Num(2);

        let outer;

        switch (ast.name) {
            case "sin":
                outer = v9Fn("cos", v9Clone(u));
                break;

            case "cos":
                outer = v9Unary(
                    "-",
                    v9Fn("sin", v9Clone(u))
                );
                break;

            case "tan":
                outer = v9Bin(
                    "/",
                    one,
                    v9Bin(
                        "^",
                        v9Fn("cos", v9Clone(u)),
                        two
                    )
                );
                break;

            case "cot":
                outer = v9Unary(
                    "-",
                    v9Bin(
                        "/",
                        one,
                        v9Bin(
                            "^",
                            v9Fn("sin", v9Clone(u)),
                            two
                        )
                    )
                );
                break;

            case "exp":
                outer = v9Fn("exp", v9Clone(u));
                break;

            case "ln":
                outer = v9Bin("/", one, v9Clone(u));
                break;

            case "log":
                outer = v9Bin(
                    "/",
                    one,
                    v9Bin(
                        "*",
                        v9Clone(u),
                        v9Num(Math.LN10)
                    )
                );
                break;

            case "sqrt":
                outer = v9Bin(
                    "/",
                    one,
                    v9Bin(
                        "*",
                        two,
                        v9Fn("sqrt", v9Clone(u))
                    )
                );
                break;

            case "asin":
                outer = v9Bin(
                    "/",
                    one,
                    v9Fn(
                        "sqrt",
                        v9Bin(
                            "-",
                            one,
                            v9Bin("^", v9Clone(u), two)
                        )
                    )
                );
                break;

            case "acos":
                outer = v9Unary(
                    "-",
                    v9Bin(
                        "/",
                        one,
                        v9Fn(
                            "sqrt",
                            v9Bin(
                                "-",
                                one,
                                v9Bin("^", v9Clone(u), two)
                            )
                        )
                    )
                );
                break;

            case "atan":
                outer = v9Bin(
                    "/",
                    one,
                    v9Bin(
                        "+",
                        one,
                        v9Bin("^", v9Clone(u), two)
                    )
                );
                break;

            case "sinh":
                outer = v9Fn("cosh", v9Clone(u));
                break;

            case "cosh":
                outer = v9Fn("sinh", v9Clone(u));
                break;

            case "tanh":
                outer = v9Bin(
                    "/",
                    one,
                    v9Bin(
                        "^",
                        v9Fn("cosh", v9Clone(u)),
                        two
                    )
                );
                break;

            case "abs":
                outer = v9Bin(
                    "/",
                    v9Clone(u),
                    v9Fn("abs", v9Clone(u))
                );
                break;

            default:
                throw new Error(
                    `Chưa hỗ trợ đạo hàm của ${ast.name}.`
                );
        }

        return v9Bin("*", outer, du);
    }

    throw new Error(
        "Không thể lấy đạo hàm biểu thức."
    );
}

function simplifyMathExpressionAST(ast) {
    if (
        ast.type === "number" ||
        ast.type === "variable"
    ) {
        return v9Clone(ast);
    }

    if (ast.type === "unary") {
        const a = simplifyMathExpressionAST(ast.argument);

        if (a.type === "number") {
            return v9Num(
                ast.operator === "-"
                    ? -a.value
                    : a.value
            );
        }

        return v9Unary(ast.operator, a);
    }

    if (ast.type === "function") {
        const a = simplifyMathExpressionAST(ast.argument);

        if (a.type === "number") {
            try {
                const v = evaluateExpression({
                    type: "function",
                    name: ast.name,
                    argument: a
                }, {});

                if (Number.isFinite(v)) {
                    return v9Num(v);
                }
            } catch (_) {}
        }

        return v9Fn(ast.name, a);
    }

    if (ast.type === "binary") {
        const a = simplifyMathExpressionAST(ast.left);
        const b = simplifyMathExpressionAST(ast.right);
        const op = ast.operator;

        if (
            a.type === "number" &&
            b.type === "number"
        ) {
            try {
                const v = evaluateExpression({
                    type: "binary",
                    operator: op,
                    left: a,
                    right: b
                }, {});

                if (Number.isFinite(v)) {
                    return v9Num(v);
                }
            } catch (_) {}
        }

        if (op === "+" && v9IsNum(a, 0)) return b;
        if (op === "+" && v9IsNum(b, 0)) return a;
        if (op === "-" && v9IsNum(b, 0)) return a;

        if (
            op === "*" &&
            (v9IsNum(a, 0) || v9IsNum(b, 0))
        ) {
            return v9Num(0);
        }

        if (op === "*" && v9IsNum(a, 1)) return b;
        if (op === "*" && v9IsNum(b, 1)) return a;

        if (op === "/" && v9IsNum(b, 1)) return a;
        if (op === "^" && v9IsNum(b, 0)) return v9Num(1);
        if (op === "^" && v9IsNum(b, 1)) return a;

        return v9Bin(op, a, b);
    }

    return v9Clone(ast);
}

function solveIndefiniteIntegralV9(expression, variable = "x") {
    const ast = parseMathExpression(expression);

    const result = simplifyMathExpressionAST(
        v9IntegrateAST(ast, variable)
    );

    return {
        success: true,
        original: expression,
        integral: formatExpression(result) + " + C",
        ast: result,
        method:
            "Nguyên hàm ký hiệu theo các dạng chuẩn đã hỗ trợ"
    };
}

function v9LinearInAST(ast, variable) {
    try {
        const p = v9PolyFromAST(ast, variable);

        return p.length <= 2
            ? {
                a: p[1] || 0,
                b: p[0] || 0
            }
            : null;
    } catch (_) {
        return null;
    }
}

function v9IntegrateAST(ast, variable = "x") {
    if (ast.type === "number") {
        return v9Bin(
            "*",
            v9Clone(ast),
            v9Var(variable)
        );
    }

    if (ast.type === "variable") {
        return ast.name === variable
            ? v9Bin(
                "/",
                v9Bin(
                    "^",
                    v9Var(variable),
                    v9Num(2)
                ),
                v9Num(2)
            )
            : v9Bin(
                "*",
                v9Clone(ast),
                v9Var(variable)
            );
    }

    if (ast.type === "unary") {
        return v9Unary(
            ast.operator,
            v9IntegrateAST(ast.argument, variable)
        );
    }

    if (ast.type === "binary") {
        const u = ast.left;
        const v = ast.right;
        const op = ast.operator;

        if (op === "+" || op === "-") {
            return v9Bin(
                op,
                v9IntegrateAST(u, variable),
                v9IntegrateAST(v, variable)
            );
        }

        if (op === "*") {
            try {
                const p = v9PolyFromAST(u, variable);

                if (p.length === 1) {
                    return v9Bin(
                        "*",
                        v9Num(p[0]),
                        v9IntegrateAST(v, variable)
                    );
                }
            } catch (_) {}

            try {
                const p = v9PolyFromAST(v, variable);

                if (p.length === 1) {
                    return v9Bin(
                        "*",
                        v9Num(p[0]),
                        v9IntegrateAST(u, variable)
                    );
                }
            } catch (_) {}
        }

        if (op === "/") {
            const line = v9LinearInAST(v, variable);

            if (
                v9IsNum(u, 1) &&
                line &&
                Math.abs(line.a) > 1e-14
            ) {
                return v9Bin(
                    "/",
                    v9Fn(
                        "ln",
                        v9Fn("abs", v9Clone(v))
                    ),
                    v9Num(line.a)
                );
            }
        }

        if (op === "^") {
            if (
                v9IsVar(u, variable) &&
                v.type === "number"
            ) {
                const n = v.value;

                if (Math.abs(n + 1) < 1e-12) {
                    return v9Fn(
                        "ln",
                        v9Fn("abs", v9Var(variable))
                    );
                }

                return v9Bin(
                    "/",
                    v9Bin(
                        "^",
                        v9Var(variable),
                        v9Num(n + 1)
                    ),
                    v9Num(n + 1)
                );
            }

            if (v.type === "number") {
                const line = v9LinearInAST(u, variable);

                if (
                    line &&
                    Math.abs(line.a) > 1e-14
                ) {
                    const n = v.value;

                    if (Math.abs(n + 1) < 1e-12) {
                        return v9Bin(
                            "/",
                            v9Fn(
                                "ln",
                                v9Fn("abs", v9Clone(u))
                            ),
                            v9Num(line.a)
                        );
                    }

                    return v9Bin(
                        "/",
                        v9Bin(
                            "^",
                            v9Clone(u),
                            v9Num(n + 1)
                        ),
                        v9Num(line.a * (n + 1))
                    );
                }
            }
        }

        try {
            const p = v9PolyFromAST(ast, variable);
            const out = Array(p.length + 1).fill(0);

            for (let i = 0; i < p.length; i++) {
                out[i + 1] = p[i] / (i + 1);
            }

            let result = v9Num(0);

            for (let i = out.length - 1; i >= 0; i--) {
                if (Math.abs(out[i]) <= 1e-14) continue;

                const term = i === 0
                    ? v9Num(out[i])
                    : v9Bin(
                        "*",
                        v9Num(out[i]),
                        i === 1
                            ? v9Var(variable)
                            : v9Bin(
                                "^",
                                v9Var(variable),
                                v9Num(i)
                            )
                    );

                result = v9IsNum(result, 0)
                    ? term
                    : v9Bin("+", result, term);
            }

            return result;
        } catch (_) {}
    }

    if (ast.type === "function") {
        const line = v9LinearInAST(
            ast.argument,
            variable
        );

        const a = line && line.a;

        if (line && Math.abs(a) > 1e-14) {
            const u = v9Clone(ast.argument);
            const inv = 1 / a;

            switch (ast.name) {
                case "sin":
                    return v9Bin(
                        "*",
                        v9Num(-inv),
                        v9Fn("cos", u)
                    );

                case "cos":
                    return v9Bin(
                        "*",
                        v9Num(inv),
                        v9Fn("sin", u)
                    );

                case "exp":
                    return v9Bin(
                        "*",
                        v9Num(inv),
                        v9Fn("exp", u)
                    );

                case "sinh":
                    return v9Bin(
                        "*",
                        v9Num(inv),
                        v9Fn("cosh", u)
                    );

                case "cosh":
                    return v9Bin(
                        "*",
                        v9Num(inv),
                        v9Fn("sinh", u)
                    );

                case "tan":
                    return v9Bin(
                        "*",
                        v9Num(-inv),
                        v9Fn(
                            "ln",
                            v9Fn(
                                "abs",
                                v9Fn("cos", u)
                            )
                        )
                    );

                case "cot":
                    return v9Bin(
                        "*",
                        v9Num(inv),
                        v9Fn(
                            "ln",
                            v9Fn(
                                "abs",
                                v9Fn("sin", u)
                            )
                        )
                    );
            }
        }
    }

    throw new Error(
        "Chưa có công thức nguyên hàm ký hiệu cho dạng này. Hãy sử dụng tích phân xác định số nếu có cận."
    );
}

function solveDefiniteIntegralV9(
    expression,
    a,
    b,
    options = {}
) {
    const variable = typeof options === "string"
        ? options
        : String(options.variable || "x");

    const opts = typeof options === "object"
        ? options
        : {};

    const ast = parseMathExpression(expression);

    const result = adaptiveSimpsonV9(
        x => evaluateExpression(
            ast,
            { [variable]: x }
        ),
        Number(a),
        Number(b),
        opts.tolerance,
        opts.maxDepth
    );

    return {
        success: true,
        expression,
        lowerBound: Number(a),
        upperBound: Number(b),
        result: result.value,
        estimatedError: result.error,
        evaluations: result.evaluations,
        converged: result.converged,
        method: "Adaptive Simpson",
        approximate: true
    };
}

function adaptiveSimpsonV9(
    fn,
    a,
    b,
    tolerance = 1e-9,
    maxDepth = 22
) {
    a = v9Finite(a, "Cận dưới");
    b = v9Finite(b, "Cận trên");

    tolerance = Number(tolerance) > 0
        ? Number(tolerance)
        : 1e-9;

    if (a === b) {
        return {
            value: 0,
            error: 0,
            evaluations: 0,
            converged: true
        };
    }

    if (b < a) {
        const r = adaptiveSimpsonV9(
            fn,
            b,
            a,
            tolerance,
            maxDepth
        );

        return {
            ...r,
            value: -r.value
        };
    }

    let evaluations = 0;

    const f = x => {
        const y = Number(fn(x));
        evaluations++;

        if (!Number.isFinite(y)) {
            throw new Error(
                `Hàm không hữu hạn tại x=${x}; có thể có gián đoạn hoặc tiệm cận.`
            );
        }

        return y;
    };

    const fa = f(a);
    const fb = f(b);
    const m = (a + b) / 2;
    const fm = f(m);

    const whole =
        (b - a) * (fa + 4 * fm + fb) / 6;

    function recurse(
        l,
        r,
        fl,
        fm0,
        fr,
        estimate,
        tol,
        depth
    ) {
        const mid = (l + r) / 2;
        const lm = (l + mid) / 2;
        const rm = (mid + r) / 2;

        const flm = f(lm);
        const frm = f(rm);

        const left =
            (mid - l) * (fl + 4 * flm + fm0) / 6;

        const right =
            (r - mid) * (fm0 + 4 * frm + fr) / 6;

        const delta = left + right - estimate;

        if (
            depth <= 0 ||
            Math.abs(delta) <= 15 * tol
        ) {
            return {
                value: left + right + delta / 15,
                error: Math.abs(delta) / 15,
                converged: Math.abs(delta) <= 15 * tol
            };
        }

        const L = recurse(
            l,
            mid,
            fl,
            flm,
            fm0,
            left,
            tol / 2,
            depth - 1
        );

        const R = recurse(
            mid,
            r,
            fm0,
            frm,
            fr,
            right,
            tol / 2,
            depth - 1
        );

        return {
            value: L.value + R.value,
            error: L.error + R.error,
            converged: L.converged && R.converged
        };
    }

    const out = recurse(
        a,
        b,
        fa,
        fm,
        fb,
        whole,
        tolerance,
        Math.max(1, Math.min(24, Number(maxDepth) || 22))
    );

    return {
        ...out,
        value: cleanNumber(out.value),
        evaluations
    };
}

/* =========================================================
   K0. STATISTICAL EXTENSIONS
========================================================= */

function factorialBigInt(n) {
    if (
        !Number.isInteger(n) ||
        n < 0 ||
        n > 10000
    ) {
        throw new Error(
            "Giai thừa BigInt hỗ trợ số nguyên từ 0 đến 10000."
        );
    }

    let out = 1n;

    for (let i = 2n; i <= BigInt(n); i++) {
        out *= i;
    }

    return out;
}

function combinationBigInt(n, r) {
    if (
        !Number.isInteger(n) ||
        !Number.isInteger(r) ||
        n < 0 ||
        r < 0 ||
        r > n
    ) {
        throw new Error(
            "Thông số tổ hợp không hợp lệ."
        );
    }

    r = Math.min(r, n - r);

    let out = 1n;

    for (let i = 1; i <= r; i++) {
        out =
            out * BigInt(n - r + i) /
            BigInt(i);
    }

    return out;
}

function permutationBigInt(n, r) {
    if (
        !Number.isInteger(n) ||
        !Number.isInteger(r) ||
        n < 0 ||
        r < 0 ||
        r > n
    ) {
        throw new Error(
            "Thông số chỉnh hợp không hợp lệ."
        );
    }

    let out = 1n;

    for (let i = 0; i < r; i++) {
        out *= BigInt(n - i);
    }

    return out;
}

function solveCovariance(xValues, yValues, sample = false) {
    if (
        !Array.isArray(xValues) ||
        !Array.isArray(yValues) ||
        xValues.length !== yValues.length ||
        xValues.length < 2
    ) {
        throw new Error(
            "Hai dãy dữ liệu phải có cùng độ dài và ít nhất 2 phần tử."
        );
    }

    const x = xValues.map(Number);
    const y = yValues.map(Number);

    if ([...x, ...y].some(v => !Number.isFinite(v))) {
        throw new Error(
            "Dữ liệu phải là số hữu hạn."
        );
    }

    const mx = x.reduce((a, b) => a + b, 0) / x.length;
    const my = y.reduce((a, b) => a + b, 0) / y.length;

    const den = x.length - (sample ? 1 : 0);

    return x.reduce(
        (s, v, i) => s + (v - mx) * (y[i] - my),
        0
    ) / den;
}

function solveLinearRegression(xValues, yValues) {
    if (
        !Array.isArray(xValues) ||
        !Array.isArray(yValues) ||
        xValues.length !== yValues.length ||
        xValues.length < 2
    ) {
        throw new Error(
            "Hồi quy cần hai dãy dữ liệu cùng độ dài, tối thiểu 2 điểm."
        );
    }

    const x = xValues.map(Number);
    const y = yValues.map(Number);

    if ([...x, ...y].some(v => !Number.isFinite(v))) {
        throw new Error(
            "Dữ liệu hồi quy không hợp lệ."
        );
    }

    const mx = x.reduce((a, b) => a + b, 0) / x.length;
    const my = y.reduce((a, b) => a + b, 0) / y.length;

    const sxx = x.reduce(
        (s, v) => s + (v - mx) ** 2,
        0
    );

    const sxy = x.reduce(
        (s, v, i) => s + (v - mx) * (y[i] - my),
        0
    );

    if (sxx === 0) {
        throw new Error(
            "Không thể hồi quy khi mọi giá trị x đều bằng nhau."
        );
    }

    const slope = sxy / sxx;
    const intercept = my - slope * mx;

    const syy = y.reduce(
        (s, v) => s + (v - my) ** 2,
        0
    );

    const correlation = syy === 0
        ? 0
        : sxy / Math.sqrt(sxx * syy);

    return {
        success: true,
        slope,
        intercept,
        correlation,
        rSquared: correlation ** 2,
        equation:
            `y = ${cleanNumber(slope)}x + ${cleanNumber(intercept)}`
    };
}

function solveStatisticsV9(values = [], options = {}) {
    if (
        !Array.isArray(values) &&
        values &&
        Array.isArray(values.values)
    ) {
        options = values;
        values = values.values;
    }

    const data = values.map(Number);

    if (
        !data.length ||
        data.some(v => !Number.isFinite(v))
    ) {
        throw new Error(
            "Dữ liệu thống kê phải là mảng số hữu hạn và không rỗng."
        );
    }

    const sorted = data.slice().sort((a, b) => a - b);
    const n = data.length;

    const sum = data.reduce((a, b) => a + b, 0);
    const mean = sum / n;

    const quantile = p => {
        const pos = (n - 1) * p;
        const lo = Math.floor(pos);
        const hi = Math.ceil(pos);

        return sorted[lo] +
            (sorted[hi] - sorted[lo]) * (pos - lo);
    };

    const frequencies = new Map();

    for (const x of data) {
        frequencies.set(
            x,
            (frequencies.get(x) || 0) + 1
        );
    }

    const maxFrequency = Math.max(
        ...frequencies.values()
    );

    const mode = [...frequencies]
        .filter(([, f]) => f === maxFrequency)
        .map(([x]) => x);

    const ss = data.reduce(
        (s, x) => s + (x - mean) ** 2,
        0
    );

    const popVar = ss / n;
    const sampleVar = n > 1 ? ss / (n - 1) : null;
    const sd = Math.sqrt(popVar);

    const skew = sd === 0
        ? 0
        : data.reduce(
            (s, x) => s + ((x - mean) / sd) ** 3,
            0
        ) / n;

    const kurt = sd === 0
        ? 0
        : data.reduce(
            (s, x) => s + ((x - mean) / sd) ** 4,
            0
        ) / n - 3;

    return {
        success: true,
        count: n,
        sum: cleanNumber(sum),
        mean: cleanNumber(mean),
        median: cleanNumber(quantile(0.5)),
        mode,
        range: cleanNumber(sorted[n - 1] - sorted[0]),
        minimum: sorted[0],
        maximum: sorted[n - 1],
        q1: cleanNumber(quantile(0.25)),
        q2: cleanNumber(quantile(0.5)),
        q3: cleanNumber(quantile(0.75)),
        interquartileRange: cleanNumber(
            quantile(0.75) - quantile(0.25)
        ),
        variance: cleanNumber(popVar),
        populationVariance: cleanNumber(popVar),
        sampleVariance: sampleVar === null
            ? null
            : cleanNumber(sampleVar),
        standardDeviation: cleanNumber(sd),
        populationStandardDeviation: cleanNumber(sd),
        sampleStandardDeviation: sampleVar === null
            ? null
            : cleanNumber(Math.sqrt(sampleVar)),
        skewness: cleanNumber(skew),
        excessKurtosis: cleanNumber(kurt),
        sorted
    };
}

/* =========================================================
   K1. EXPANDED GEOMETRY ADAPTER
========================================================= */

function solveGeometryV9(options = {}) {
    const type = String(options.type || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");

    const v = options.values || options;

    const n = (key, optional = false) => {
        if (optional && v[key] === undefined) {
            return undefined;
        }

        const z = Number(v[key]);

        if (!Number.isFinite(z) || z < 0) {
            throw new Error(
                `Kích thước ${key} phải là số không âm.`
            );
        }

        return z;
    };

    switch (type) {
        case "square": {
            const a = n("a");

            return {
                success: true,
                type,
                perimeter: 4 * a,
                area: a * a,
                diagonal: a * Math.SQRT2
            };
        }

        case "rectangle": {
            const a = n("a");
            const b = n("b");

            return {
                success: true,
                type,
                perimeter: 2 * (a + b),
                area: a * b,
                diagonal: Math.hypot(a, b)
            };
        }

        case "triangle": {
            const a = n("a", true);
            const b = n("b", true);
            const c = n("c", true);

            if (
                a !== undefined &&
                b !== undefined &&
                c !== undefined
            ) {
                if (
                    a + b <= c ||
                    a + c <= b ||
                    b + c <= a
                ) {
                    throw new Error(
                        "Ba cạnh không tạo thành tam giác."
                    );
                }

                const p = (a + b + c) / 2;

                const area = Math.sqrt(
                    Math.max(
                        0,
                        p * (p - a) * (p - b) * (p - c)
                    )
                );

                return {
                    success: true,
                    type,
                    perimeter: a + b + c,
                    semiperimeter: p,
                    area,
                    altitudeA: 2 * area / a,
                    altitudeB: 2 * area / b,
                    altitudeC: 2 * area / c
                };
            }

            const base = n("base", true);
            const h = n("h", true);

            if (
                base !== undefined &&
                h !== undefined
            ) {
                return {
                    success: true,
                    type,
                    area: base * h / 2,
                    base,
                    height: h
                };
            }

            throw new Error(
                "Tam giác cần a, b, c hoặc base, h."
            );
        }

        case "circle": {
            const r = n("r");

            return {
                success: true,
                type,
                diameter: 2 * r,
                circumference: 2 * Math.PI * r,
                area: Math.PI * r * r
            };
        }

        case "trapezoid": {
            const a = n("a");
            const b = n("b");
            const h = n("h");
            const c = n("c", true);
            const d = n("d", true);

            return {
                success: true,
                type,
                area: (a + b) * h / 2,
                midline: (a + b) / 2,
                perimeter:
                    c === undefined || d === undefined
                        ? undefined
                        : a + b + c + d
            };
        }

        case "parallelogram": {
            const a = n("a");
            const b = n("b");
            const h = n("h", true);

            const theta = v.angle === undefined
                ? undefined
                : Number(v.angle) * Math.PI / 180;

            const area = h !== undefined
                ? a * h
                : theta !== undefined
                    ? a * b * Math.sin(theta)
                    : NaN;

            if (!Number.isFinite(area)) {
                throw new Error(
                    "Cần chiều cao hoặc góc xen giữa hai cạnh."
                );
            }

            return {
                success: true,
                type,
                area,
                perimeter: 2 * (a + b)
            };
        }

        case "rhombus": {
            const d1 = n("d1");
            const d2 = n("d2");

            const a = n("a", true) ??
                Math.hypot(d1 / 2, d2 / 2);

            return {
                success: true,
                type,
                area: d1 * d2 / 2,
                side: a,
                perimeter: 4 * a
            };
        }

        case "ellipse": {
            const a = n("a");
            const b = n("b");

            const h = (a - b) ** 2 / (a + b) ** 2;

            return {
                success: true,
                type,
                area: Math.PI * a * b,
                approxPerimeter:
                    Math.PI * (a + b) *
                    (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h)))
            };
        }

        case "regularpolygon": {
            const sides = n("n");
            const a = n("a");

            if (
                !Number.isInteger(sides) ||
                sides < 3
            ) {
                throw new Error(
                    "Đa giác đều cần ít nhất 3 cạnh."
                );
            }

            const perimeter = sides * a;
            const apothem =
                a / (2 * Math.tan(Math.PI / sides));

            return {
                success: true,
                type,
                sides,
                perimeter,
                apothem,
                area: perimeter * apothem / 2,
                interiorAngle:
                    (sides - 2) * 180 / sides
            };
        }

        case "cube": {
            const a = n("a");

            return {
                success: true,
                type,
                volume: a ** 3,
                lateralArea: 4 * a * a,
                totalArea: 6 * a * a,
                faceDiagonal: a * Math.SQRT2,
                spaceDiagonal: a * Math.sqrt(3)
            };
        }

        case "cuboid": {
            const a = n("a");
            const b = n("b");
            const c = n("c");

            return {
                success: true,
                type,
                volume: a * b * c,
                totalArea: 2 * (
                    a * b + b * c + a * c
                ),
                spaceDiagonal: Math.hypot(a, b, c)
            };
        }

        case "cylinder": {
            const r = n("r");
            const h = n("h");

            return {
                success: true,
                type,
                volume: Math.PI * r * r * h,
                lateralArea: 2 * Math.PI * r * h,
                totalArea: 2 * Math.PI * r * (r + h)
            };
        }

        case "cone": {
            const r = n("r");
            const h = n("h");
            const l = n("l", true) ?? Math.hypot(r, h);

            if (l < h) {
                throw new Error(
                    "Đường sinh không thể nhỏ hơn chiều cao."
                );
            }

            return {
                success: true,
                type,
                volume: Math.PI * r * r * h / 3,
                lateralArea: Math.PI * r * l,
                totalArea: Math.PI * r * (r + l)
            };
        }

        case "sphere": {
            const r = n("r");

            return {
                success: true,
                type,
                volume: 4 * Math.PI * r ** 3 / 3,
                surfaceArea: 4 * Math.PI * r * r
            };
        }

        case "prism": {
            const baseArea = n("baseArea");
            const perimeter = n("perimeter");
            const h = n("h");

            return {
                success: true,
                type,
                volume: baseArea * h,
                lateralArea: perimeter * h,
                totalArea:
                    2 * baseArea + perimeter * h
            };
        }

        case "pyramid": {
            const baseArea = n("baseArea");
            const h = n("h");
            const perimeter = n("perimeter", true);
            const slant = n("slantHeight", true);

            return {
                success: true,
                type,
                volume: baseArea * h / 3,
                lateralArea:
                    perimeter === undefined ||
                    slant === undefined
                        ? undefined
                        : perimeter * slant / 2,
                totalArea:
                    perimeter === undefined ||
                    slant === undefined
                        ? undefined
                        : baseArea + perimeter * slant / 2
            };
        }

        case "frustum": {
            const R = n("R");
            const r = n("r");
            const h = n("h");
            const l = n("l", true) ??
                Math.hypot(h, R - r);

            if (r > R) {
                throw new Error(
                    "Bán kính đáy nhỏ không thể lớn hơn đáy lớn."
                );
            }

            return {
                success: true,
                type,
                volume:
                    Math.PI * h * (
                        R * R + R * r + r * r
                    ) / 3,
                lateralArea: Math.PI * (R + r) * l,
                totalArea:
                    Math.PI * (R * R + r * r) +
                    Math.PI * (R + r) * l
            };
        }

        default:
            return solveGeometry(options);
    }
}

/* =========================================================
   K2. EXPANDED PROBABILITY AND TRIGONOMETRY
========================================================= */

function solveProbabilityV9(options = {}) {
    const type = String(
        options.type ||
        options.distribution ||
        "classical"
    ).toLowerCase().replace(/[\s_-]+/g, "");

    if (
        type === "classical" ||
        type === "basic"
    ) {
        const f = v9Finite(
            options.favorable,
            "Số trường hợp thuận lợi"
        );

        const t = v9Finite(
            options.total,
            "Tổng số trường hợp"
        );

        if (t <= 0 || f < 0 || f > t) {
            throw new Error(
                "Số trường hợp không hợp lệ."
            );
        }

        return {
            success: true,
            type: "classical",
            probability: f / t,
            percentage: 100 * f / t,
            complement: 1 - f / t
        };
    }

    if (type === "binomial") {
        const n = Number(options.n);
        const k = Number(options.k);
        const p = Number(options.p);

        if (
            !Number.isInteger(n) ||
            n < 0 ||
            n > 5000 ||
            !Number.isInteger(k) ||
            k < 0 ||
            k > n ||
            p < 0 ||
            p > 1
        ) {
            throw new Error(
                "Thông số nhị thức không hợp lệ."
            );
        }

        const comb = Number(
            combinationBigInt(n, k)
        );

        const value =
            p === 0
                ? (k === 0 ? 1 : 0)
                : p === 1
                    ? (k === n ? 1 : 0)
                    : comb * p ** k * (1 - p) ** (n - k);

        let cdf = 0;

        for (let i = 0; i <= k; i++) {
            cdf += p === 0
                ? (i === 0 ? 1 : 0)
                : p === 1
                    ? (i === n ? 1 : 0)
                    : Number(combinationBigInt(n, i)) *
                        p ** i *
                        (1 - p) ** (n - i);
        }

        return {
            success: true,
            type,
            n,
            k,
            p,
            probability: value,
            cumulativeProbability: Math.min(1, cdf),
            upperTailProbability: Math.max(0, 1 - cdf)
        };
    }

    if (type === "hypergeometric") {
        const N = Number(options.population);
        const K = Number(options.successes);
        const draws = Number(options.draws);
        const k = Number(options.k);

        if (
            ![N, K, draws, k].every(Number.isInteger) ||
            N < 0 ||
            K < 0 ||
            K > N ||
            draws < 0 ||
            draws > N ||
            k < Math.max(0, draws - (N - K)) ||
            k > Math.min(draws, K)
        ) {
            throw new Error(
                "Thông số siêu bội không hợp lệ."
            );
        }

        return {
            success: true,
            type,
            probability:
                Number(combinationBigInt(K, k)) *
                Number(combinationBigInt(N - K, draws - k)) /
                Number(combinationBigInt(N, draws))
        };
    }

    if (type === "poisson") {
        const lambda = Number(
            options.lambda ?? options.mean
        );

        const k = Number(options.k);

        if (
            lambda < 0 ||
            !Number.isFinite(lambda) ||
            !Number.isInteger(k) ||
            k < 0 ||
            k > 10000
        ) {
            throw new Error(
                "Thông số Poisson không hợp lệ."
            );
        }

        let lf = 0;

        for (let i = 2; i <= k; i++) {
            lf += Math.log(i);
        }

        return {
            success: true,
            type,
            probability:
                lambda === 0
                    ? (k === 0 ? 1 : 0)
                    : Math.exp(
                        -lambda +
                        k * Math.log(lambda) -
                        lf
                    )
        };
    }

    if (type === "geometric") {
        const p = Number(options.p);
        const k = Number(options.k);

        if (
            !(p > 0 && p <= 1) ||
            !Number.isInteger(k) ||
            k < 1
        ) {
            throw new Error(
                "Thông số hình học không hợp lệ."
            );
        }

        return {
            success: true,
            type,
            probability: (1 - p) ** (k - 1) * p,
            cumulativeProbability:
                1 - (1 - p) ** k
        };
    }

    if (type === "normal") {
        const mean = Number(options.mean ?? 0);

        const sd = Number(
            options.sd ?? options.standardDeviation
        );

        const x = Number(options.x);

        if (
            !(sd > 0) ||
            ![mean, sd, x].every(Number.isFinite)
        ) {
            throw new Error(
                "Thông số chuẩn không hợp lệ."
            );
        }

        const z = (x - mean) / sd;
        const t = 1 / (
            1 + 0.2316419 * Math.abs(z)
        );

        const d = 0.3989423 * Math.exp(-z * z / 2);

        const q = 1 - d * t * (
            0.3193815 +
            t * (
                -0.3565638 +
                t * (
                    1.781478 +
                    t * (
                        -1.821256 +
                        t * 1.330274
                    )
                )
            )
        );

        return {
            success: true,
            type,
            zScore: z,
            cumulativeProbability: z >= 0 ? q : 1 - q,
            density:
                Math.exp(-z * z / 2) /
                (sd * Math.sqrt(2 * Math.PI)),
            approximate: true
        };
    }

    if (type === "bayes") {
        const prior = Number(options.prior);
        const likelihood = Number(options.likelihood);

        const falsePositive = Number(
            options.falsePositive ?? 0
        );

        if (
            [prior, likelihood, falsePositive].some(
                v =>
                    !Number.isFinite(v) ||
                    v < 0 ||
                    v > 1
            )
        ) {
            throw new Error(
                "Xác suất Bayes phải thuộc [0,1]."
            );
        }

        const d =
            likelihood * prior +
            falsePositive * (1 - prior);

        if (d === 0) {
            throw new Error(
                "Không thể áp dụng Bayes vì xác suất điều kiện bằng 0."
            );
        }

        return {
            success: true,
            type,
            posterior: likelihood * prior / d,
            denominator: d
        };
    }

    return solveProbability(options);
}

function solveTrigonometryV9(options = {}) {
    const fn = String(
        options.function || "sin"
    ).toLowerCase();

    const angle = Number(options.angle);

    if (!Number.isFinite(angle)) {
        throw new Error("Góc không hợp lệ.");
    }

    const mode = String(
        options.angleMode || "rad"
    ).toLowerCase();

    const inverse = [
        "asin",
        "acos",
        "atan"
    ].includes(fn);

    const rad = inverse
        ? angle
        : [
            "deg",
            "degree",
            "degrees",
            "độ"
        ].includes(mode)
            ? angle * Math.PI / 180
            : angle;

    const fns = {
        sin: Math.sin,
        cos: Math.cos,
        tan: Math.tan,
        cot: x => 1 / Math.tan(x),
        sec: x => 1 / Math.cos(x),
        csc: x => 1 / Math.sin(x),
        asin: Math.asin,
        acos: Math.acos,
        atan: Math.atan,
        sinh: Math.sinh,
        cosh: Math.cosh,
        tanh: Math.tanh
    };

    if (!fns[fn]) {
        throw new Error(
            `Hàm ${fn} chưa hỗ trợ.`
        );
    }

    if (
        inverse &&
        fn !== "atan" &&
        (angle < -1 || angle > 1)
    ) {
        throw new Error(
            "Đối số asin và acos phải thuộc [-1,1]."
        );
    }

    if (
        !inverse &&
        ["tan", "sec"].includes(fn) &&
        Math.abs(Math.cos(rad)) < 1e-12
    ) {
        throw new Error(
            "Giá trị không xác định."
        );
    }

    if (
        !inverse &&
        ["cot", "csc"].includes(fn) &&
        Math.abs(Math.sin(rad)) < 1e-12
    ) {
        throw new Error(
            "Giá trị không xác định."
        );
    }

    const result = fns[fn](inverse ? angle : rad);

    return inverse
        ? {
            success: true,
            function: fn,
            input: angle,
            resultRadians: result,
            resultDegrees: result * 180 / Math.PI
        }
        : {
            success: true,
            function: fn,
            angle,
            angleMode: mode,
            radians: rad,
            result: cleanNumber(result)
        };
}

/* =========================================================
   K3. EXPANDED OXYZ OPERATIONS
========================================================= */

function solveOxyzV9(options = {}) {
    const op = String(
        options.operation || options.type || ""
    ).toLowerCase().replace(/[\s_-]+/g, "");

    const vec = (x, name) => {
        if (
            !Array.isArray(x) ||
            x.length !== 3 ||
            x.some(v => !Number.isFinite(Number(v)))
        ) {
            throw new Error(
                `${name} cần 3 tọa độ hữu hạn.`
            );
        }

        return x.map(Number);
    };

    const angle = (r, mode) =>
        [
            "deg",
            "degree",
            "degrees"
        ].includes(String(mode || "rad").toLowerCase())
            ? r * 180 / Math.PI
            : r;

    if (op === "angle") {
        const a = vec(options.a, "Vectơ a");
        const b = vec(options.b, "Vectơ b");

        const den =
            vectorLength(a) * vectorLength(b);

        if (!den) {
            throw new Error(
                "Không xác định góc với vectơ không."
            );
        }

        return angle(
            Math.acos(
                Math.max(
                    -1,
                    Math.min(
                        1,
                        dotProduct(a, b) / den
                    )
                )
            ),
            options.angleMode
        );
    }

    if (op === "projection") {
        const a = vec(options.a, "Vectơ a");
        const b = vec(options.b, "Vectơ b");

        const den = dotProduct(b, b);

        if (!den) {
            throw new Error(
                "Không thể chiếu lên vectơ không."
            );
        }

        return scalarMultiplyVector(
            dotProduct(a, b) / den,
            b
        );
    }

    if (op === "pointlinedistance") {
        const p = vec(options.point, "Điểm");
        const q = vec(
            options.linePoint,
            "Điểm đường thẳng"
        );

        const u = vec(
            options.direction,
            "Vectơ chỉ phương"
        );

        return vectorLength(
            crossProduct(
                vectorSubtract(p, q),
                u
            )
        ) / vectorLength(u);
    }

    if (op === "trianglearea") {
        const a = vec(options.a, "A");
        const b = vec(options.b, "B");
        const c = vec(options.c, "C");

        return vectorLength(
            crossProduct(
                vectorSubtract(b, a),
                vectorSubtract(c, a)
            )
        ) / 2;
    }

    if (op === "parallelogramarea") {
        return vectorLength(
            crossProduct(
                vec(options.a, "Vectơ a"),
                vec(options.b, "Vectơ b")
            )
        );
    }

    if (
        op === "scalartriple" ||
        op === "parallelepipedvolume"
    ) {
        const value = dotProduct(
            vec(options.a, "a"),
            crossProduct(
                vec(options.b, "b"),
                vec(options.c, "c")
            )
        );

        return op === "parallelepipedvolume"
            ? Math.abs(value)
            : value;
    }

    if (op === "normalvector") {
        return crossProduct(
            vectorSubtract(
                vec(options.p2, "P2"),
                vec(options.p1, "P1")
            ),
            vectorSubtract(
                vec(options.p3, "P3"),
                vec(options.p1, "P1")
            )
        );
    }

    if (op === "planefromnormalpoint") {
        const n = vec(options.normal, "Pháp tuyến");
        const p = vec(options.point, "Điểm");

        return [
            ...n,
            -dotProduct(n, p)
        ];
    }

    if (op === "lineplaneintersection") {
        const p = vec(
            options.linePoint,
            "Điểm đường thẳng"
        );

        const u = vec(
            options.direction,
            "Chỉ phương"
        );

        const plane = options.plane;

        if (
            !Array.isArray(plane) ||
            plane.length !== 4
        ) {
            throw new Error(
                "Mặt phẳng cần [A,B,C,D]."
            );
        }

        const n = plane.slice(0, 3).map(Number);
        const den = dotProduct(n, u);

        const num = -(
            dotProduct(n, p) + Number(plane[3])
        );

        if (Math.abs(den) < 1e-12) {
            return Math.abs(num) < 1e-12
                ? { type: "contained" }
                : { type: "parallel" };
        }

        const t = num / den;

        return {
            type: "intersection",
            parameter: t,
            point: p.map(
                (v, i) => v + t * u[i]
            )
        };
    }

    return solveOxyz(options);
}

/* =========================================================
   K4. ADAPTIVE FUNCTION AND DOMAIN-SPECIFIC WRAPPERS
========================================================= */

function solveLinearSystemV9(matrix, constants) {
    return solveLinearSystem(matrix, constants);
}

function solveSequenceV9(options = {}) {
    const type = String(options.type || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");

    if (
        type === "arithmetic" ||
        type === "capsocong"
    ) {
        return solveArithmeticSequence(options);
    }

    if (
        type === "geometric" ||
        type === "capsonhan"
    ) {
        return solveGeometricSequence(options);
    }

    throw new Error(
        "Dãy số cần type arithmetic hoặc geometric."
    );
}

function solveMatrixOperation(options = {}) {
    const op = String(
        options.operation || options.type || ""
    ).toLowerCase().replace(/[\s_-]+/g, "");

    if (
        op === "det" ||
        op === "determinant"
    ) {
        return matrixDeterminant(options.matrix);
    }

    if (op === "inverse") {
        return matrixInverse(options.matrix);
    }

    if (op === "transpose") {
        return matrixTranspose(options.matrix);
    }

    if (op === "multiply") {
        return matrixMultiply(options.A, options.B);
    }

    if (
        op === "solve" ||
        op === "system"
    ) {
        return solveLinearSystem(
            options.matrix,
            options.constants
        );
    }

    throw new Error(
        "Ma trận hỗ trợ determinant, inverse, transpose, multiply và solve."
    );
}

function solveGeometryDispatchV9(options = {}) {
    return solveGeometryV9(options);
}

function solveStatisticsDispatchV9(values = [], options = {}) {
    return solveStatisticsV9(values, options);
}

function solveProbabilityDispatchV9(options = {}) {
    return solveProbabilityV9(options);
}

function solveOxyzDispatchV9(options = {}) {
    return solveOxyzV9(options);
}

function solveTrigonometryDispatchV9(options = {}) {
    return solveTrigonometryV9(options);
}

/* =========================================================
   PRE-K0. GENERAL EQUATIONS, UNIT CONVERSION AND PERCENTAGE
========================================================= */

function solveGeneralEquationV9(equation, options = {}) {
    try {
        const relation = v9SplitRelation(
            normalizeMathInputV9(equation)
        );

        if (relation.operator !== "=") {
            throw new Error(
                "Đây không phải phương trình."
            );
        }

        const left = parseMathExpression(relation.left);
        const right = parseMathExpression(relation.right);

        const variable = String(
            options.variable || "x"
        );

        const f = x =>
            evaluateExpression(left, { [variable]: x }) -
            evaluateExpression(right, { [variable]: x });

        const from = Number(options.from ?? -100);
        const to = Number(options.to ?? 100);

        const count = Math.max(
            200,
            Math.min(
                20000,
                Number(options.samples) || 4000
            )
        );

        if (
            !Number.isFinite(from) ||
            !Number.isFinite(to) ||
            from >= to
        ) {
            throw new Error(
                "Khoảng tìm nghiệm không hợp lệ."
            );
        }

        const step = (to - from) / count;
        const roots = [];

        let prevX = from;
        let prevY;

        try {
            prevY = f(prevX);
        } catch (_) {
            prevY = NaN;
        }

        for (let i = 1; i <= count; i++) {
            const x = from + i * step;

            let y;

            try {
                y = f(x);
            } catch (_) {
                y = NaN;
            }

            if (
                Number.isFinite(y) &&
                Math.abs(y) < 1e-9
            ) {
                roots.push(x);
            }

            if (
                Number.isFinite(prevY) &&
                Number.isFinite(y) &&
                prevY * y < 0
            ) {
                let l = prevX;
                let r = x;
                let fl = prevY;

                for (let j = 0; j < 100; j++) {
                    const mid = (l + r) / 2;

                    let fm;

                    try {
                        fm = f(mid);
                    } catch (_) {
                        fm = NaN;
                    }

                    if (!Number.isFinite(fm)) break;

                    if (
                        Math.abs(fm) < 1e-12 ||
                        Math.abs(r - l) <
                            1e-12 * Math.max(1, Math.abs(mid))
                    ) {
                        l = r = mid;
                        break;
                    }

                    if (fl * fm <= 0) {
                        r = mid;
                    } else {
                        l = mid;
                        fl = fm;
                    }
                }

                roots.push((l + r) / 2);
            }

            prevX = x;
            prevY = y;
        }

        const unique = v9UniqueNumbers(
            roots,
            1e-7
        );

        return {
            success: true,
            type: "general-nonlinear-equation",
            variable,
            roots: unique,
            solution: unique,
            interval: [from, to],
            method:
                "Quét khoảng + chia đôi trên các khoảng đổi dấu",
            approximate: true,
            warning:
                "Phương pháp số có thể bỏ sót nghiệm bội hoặc nghiệm ngoài khoảng khảo sát; hãy đặt options.from và options.to phù hợp."
        };
    } catch (error) {
        return {
            success: false,
            domain: "equation",
            error: error.message,
            message: "Không giải được phương trình tổng quát."
        };
    }
}

function solveRationalEquation(equation, options = {}) {
    try {
        const relation = v9SplitRelation(
            normalizeMathInputV9(equation)
        );

        if (relation.operator !== "=") {
            throw new Error(
                "Cần phương trình có dấu bằng."
            );
        }

        const variable = String(
            options.variable || "x"
        );

        const A = v9RationalFromAST(
            parseMathExpression(relation.left),
            variable
        );

        const B = v9RationalFromAST(
            parseMathExpression(relation.right),
            variable
        );

        const numerator = v9SubPoly(
            v9MulPoly(A.numerator, B.denominator),
            v9MulPoly(B.numerator, A.denominator)
        );

        const denominator = v9MulPoly(
            A.denominator,
            B.denominator
        );

        const roots = v9RealRoots(
            numerator,
            options
        ).roots;

        const poles = v9RealRoots(
            denominator,
            options
        ).roots;

        const solutions = roots.filter(
            x => !poles.some(
                p => Math.abs(p - x) < 1e-7
            )
        );

        return {
            success: true,
            type: "rational-equation",
            variable,
            numerator,
            denominator,
            solutions,
            excludedValues: poles,
            approximate: true,
            steps: [
                "Quy đồng và chuyển vế.",
                "Giải phương trình tử số bằng 0.",
                "Loại các nghiệm làm mẫu số bằng 0."
            ]
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

function solveRationalLimit(expression, point, options = {}) {
    try {
        const variable = String(
            options.variable || "x"
        );

        const ast = parseMathExpression(expression);

        const rational = v9RationalFromAST(
            ast,
            variable
        );

        const p = point;

        if (
            p === "Infinity" ||
            p === "+Infinity" ||
            p === "∞" ||
            p === "+∞" ||
            p === "-Infinity" ||
            p === "-∞"
        ) {
            const sign =
                p === "-Infinity" || p === "-∞"
                    ? -1
                    : 1;

            const n = rational.numerator;
            const d = rational.denominator;

            const dn = n.length - 1;
            const dd = d.length - 1;

            if (dn < dd) {
                return {
                    success: true,
                    expression,
                    point: p,
                    limit: 0,
                    exact: true,
                    method:
                        "So sánh bậc tử và mẫu"
                };
            }

            if (dn === dd) {
                return {
                    success: true,
                    expression,
                    point: p,
                    limit: cleanNumber(n[dn] / d[dd]),
                    exact: true,
                    method:
                        "Tỉ số hệ số dẫn đầu"
                };
            }

            const lead = n[dn] / d[dd];

            return {
                success: true,
                expression,
                point: p,
                limit:
                    sign < 0 && ((dn - dd) % 2 === 1)
                        ? (lead > 0 ? "-Infinity" : "+Infinity")
                        : lead > 0
                            ? "+Infinity"
                            : "-Infinity",
                exact: true,
                method:
                    "So sánh bậc tử và mẫu"
            };
        }

        const x0 = Number(p);

        if (!Number.isFinite(x0)) return null;

        let numerator = rational.numerator.slice();
        let denominator = rational.denominator.slice();

        let numeratorOrder = 0;
        let denominatorOrder = 0;

        while (
            numerator.length > 1 &&
            Math.abs(v9PolyEval(numerator, x0)) <
                1e-8 * v9PolyScaleAt(numerator, x0)
        ) {
            const divided = v9SyntheticDivide(
                numerator,
                x0
            );

            if (
                Math.abs(divided.remainder) >
                1e-6 * v9PolyScaleAt(numerator, x0)
            ) {
                break;
            }

            numerator = divided.quotient;
            numeratorOrder++;
        }

        while (
            denominator.length > 1 &&
            Math.abs(v9PolyEval(denominator, x0)) <
                1e-8 * v9PolyScaleAt(denominator, x0)
        ) {
            const divided = v9SyntheticDivide(
                denominator,
                x0
            );

            if (
                Math.abs(divided.remainder) >
                1e-6 * v9PolyScaleAt(denominator, x0)
            ) {
                break;
            }

            denominator = divided.quotient;
            denominatorOrder++;
        }

        if (
            Math.abs(v9PolyEval(denominator, x0)) >
            1e-10 * v9PolyScaleAt(denominator, x0)
        ) {
            return {
                success: true,
                expression,
                point: x0,
                limit: cleanNumber(
                    v9PolyEval(numerator, x0) /
                    v9PolyEval(denominator, x0)
                ),
                exact: true,
                method:
                    "Thay trực tiếp sau khi rút gọn nhân tử chung",
                cancelledFactors:
                    Math.min(numeratorOrder, denominatorOrder)
            };
        }

        if (numeratorOrder > denominatorOrder) {
            return {
                success: true,
                expression,
                point: x0,
                limit: 0,
                exact: true,
                method:
                    "Khử nhân tử chung và so sánh bậc triệt tiêu"
            };
        }

        if (numeratorOrder === denominatorOrder) {
            const value =
                v9PolyEval(numerator, x0) /
                v9PolyEval(denominator, x0);

            if (Number.isFinite(value)) {
                return {
                    success: true,
                    expression,
                    point: x0,
                    limit: cleanNumber(value),
                    exact: true,
                    method:
                        "Khử nhân tử chung"
                };
            }
        }

        return null;
    } catch (_) {
        return null;
    }
}

function v9SyntheticDivide(coefficients, root) {
    const c = v9TrimPoly(coefficients.slice());

    if (c.length <= 1) {
        return {
            quotient: [0],
            remainder: c[0] || 0
        };
    }

    const n = c.length - 1;
    const q = Array(n).fill(0);

    q[n - 1] = c[n];

    for (let k = n - 1; k >= 1; k--) {
        q[k - 1] = c[k] + root * q[k];
    }

    return {
        quotient: v9TrimPoly(q),
        remainder: c[0] + root * q[0]
    };
}

/* =========================================================
   PRE-K1. UNIT CONVERSION AND PERCENTAGE
========================================================= */

const UNIT_TABLE_V9 = Object.freeze({
    length: {
        mm: 0.001,
        cm: 0.01,
        dm: 0.1,
        m: 1,
        km: 1000
    },

    mass: {
        mg: 0.000001,
        g: 0.001,
        kg: 1,
        t: 1000
    },

    area: {
        mm2: 1e-6,
        cm2: 1e-4,
        dm2: 0.01,
        m2: 1,
        ha: 10000,
        km2: 1e6
    },

    volume: {
        ml: 0.001,
        l: 1,
        dm3: 1,
        m3: 1000,
        cm3: 0.001
    },

    time: {
        s: 1,
        min: 60,
        h: 3600,
        day: 86400
    },

    speed: {
        mps: 1,
        kmh: 1 / 3.6
    }
});

function convertUnit(value, from, to, category) {
    value = v9Finite(value, "Giá trị");
    category = String(category || "").toLowerCase();

    const table = UNIT_TABLE_V9[category];

    if (
        !table ||
        table[from] === undefined ||
        table[to] === undefined
    ) {
        throw new Error(
            "Đơn vị hoặc nhóm đơn vị không được hỗ trợ."
        );
    }

    return {
        success: true,
        value,
        from,
        to,
        category,
        result: cleanNumber(
            value * table[from] / table[to]
        ),
        formula:
            `${value} × ${table[from]} / ${table[to]}`
    };
}

function solvePercentage(options = {}) {
    const type = String(
        options.type || "of"
    ).toLowerCase();

    const percent = v9Finite(
        options.percent,
        "Phần trăm"
    );

    if (
        type === "of" ||
        type === "percentof"
    ) {
        const value = v9Finite(
            options.value,
            "Giá trị"
        );

        return {
            success: true,
            type,
            result: cleanNumber(value * percent / 100),
            formula: `${percent}% × ${value}`
        };
    }

    if (type === "increase") {
        const value = v9Finite(
            options.value,
            "Giá trị"
        );

        return {
            success: true,
            type,
            result: cleanNumber(
                value * (1 + percent / 100)
            ),
            change: cleanNumber(
                value * percent / 100
            )
        };
    }

    if (type === "decrease") {
        const value = v9Finite(
            options.value,
            "Giá trị"
        );

        return {
            success: true,
            type,
            result: cleanNumber(
                value * (1 - percent / 100)
            ),
            change: cleanNumber(
                -value * percent / 100
            )
        };
    }

    if (type === "findpercent") {
        const part = v9Finite(options.part, "Phần");
        const whole = v9Finite(options.whole, "Toàn thể");

        if (whole === 0) {
            throw new Error(
                "Giá trị toàn thể không được bằng 0."
            );
        }

        return {
            success: true,
            type,
            percent: part / whole * 100
        };
    }

    if (type === "findwhole") {
        const part = v9Finite(options.part, "Phần");

        if (percent === 0) {
            throw new Error(
                "Phần trăm không được bằng 0."
            );
        }

        return {
            success: true,
            type,
            whole: part / (percent / 100)
        };
    }

    throw new Error(
        "Loại phần trăm hỗ trợ of, increase, decrease, findPercent, findWhole."
    );
}

/* =========================================================
   K4. VERSION 9 OVERRIDES AND UNIVERSAL DISPATCHER
========================================================= */

function solveMathQuestionV9(question, options = {}) {
    const input = normalizeMathInputV9(question);

    if (!input) {
        return {
            success: false,
            message: "Bạn chưa nhập bài toán."
        };
    }

    if (input.length > CONFIG.maxInputLength) {
        return {
            success: false,
            message: "Bài toán vượt quá giới hạn."
        };
    }

    const domain =
        options.domain ||
        detectMathDomainV9(input);

    try {
        if (domain === "limit") {
            if (
                options.expression &&
                options.point !== undefined
            ) {
                return solveLimit(
                    options.expression,
                    options.point,
                    options
                );
            }

            return {
                success: false,
                domain,
                message:
                    "Hãy cung cấp options.expression và options.point để giải giới hạn."
            };
        }

        if (domain === "inequality") {
            const inequality = input.replace(
                /^(?:bất phương trình|bat phuong trinh)\s*[:：]?\s*/i,
                ""
            );

            return solvePolynomialInequality(
                inequality,
                options
            );
        }

        if (domain === "equation") {
            let equation = input.replace(
                /^(?:(?:giải|giai)\s+(?:phương trình|phuong trinh)|(?:giải|giai|phương trình|phuong trinh))\s*[:：]?\s*/i,
                ""
            );

            if (
                !equation.includes("=") &&
                options.expression
            ) {
                equation = options.expression + "=0";
            }

            const polynomialResult =
                solvePolynomialEquationV9(
                    equation,
                    options
                );

            if (polynomialResult.success) {
                return polynomialResult;
            }

            const rationalResult =
                solveRationalEquation(
                    equation,
                    options
                );

            if (rationalResult.success) {
                return rationalResult;
            }

            return solveGeneralEquationV9(
                equation,
                options
            );
        }

        if (domain === "derivative") {
            const expression =
                options.expression ||
                input.replace(
                    /^(?:tính\s+)?(?:đạo hàm(?:\s+của)?|dao ham(?: cua)?)\s*[:：]?\s*/i,
                    ""
                );

            return solveDerivativeV9(
                expression,
                options.variable || "x"
            );
        }

        if (domain === "integral") {
            if (
                options.lowerBound !== undefined &&
                options.upperBound !== undefined
            ) {
                return solveDefiniteIntegralV9(
                    options.expression,
                    options.lowerBound,
                    options.upperBound,
                    options
                );
            }

            const expression =
                options.expression ||
                input.replace(
                    /^(?:tính\s+)?(?:nguyên hàm(?:\s+của)?|tích phân(?:\s+của)?)\s*[:：]?\s*/i,
                    ""
                );

            return solveIndefiniteIntegralV9(
                expression,
                options.variable || "x"
            );
        }

        if (domain === "system") {
            return solveLinearSystem(
                options.matrix,
                options.constants
            );
        }

        if (domain === "matrix") {
            return solveMatrixOperation(options);
        }

        if (domain === "geometry") {
            return solveGeometryV9(options);
        }

        if (domain === "statistics") {
            return solveStatisticsV9(
                options.values || [],
                options
            );
        }

        if (domain === "probability") {
            return solveProbabilityV9(options);
        }

        if (domain === "vector") {
            return solveOxyzV9(options);
        }

        if (domain === "trigonometry") {
            return solveTrigonometryV9(options);
        }

        if (domain === "sequence") {
            return solveSequenceV9(options);
        }

        if (domain === "wordProblem") {
            return solveWordProblem(options);
        }

        if (domain === "percentage") {
            if (options.type) {
                return solvePercentage(options);
            }

            return {
                success: false,
                domain,
                message:
                    "Hãy cung cấp loại phép tính phần trăm và các dữ liệu tương ứng."
            };
        }

        if (domain === "unit") {
            return convertUnit(
                options.value,
                options.from,
                options.to,
                options.category
            );
        }

        if (
            domain === "fraction" &&
            options.fraction
        ) {
            return solveFraction(
                options.fraction.a,
                options.fraction.b,
                options.fraction.operation
            );
        }

        const arithmeticExpression =
            options.expression ||
            input.replace(
                /^(?:tính|tinh|tính giá trị biểu thức|tinh gia tri bieu thuc)\s*[:：]?\s*/i,
                ""
            );

        return solveExpression(
            arithmeticExpression,
            options.variables || {}
        );
    } catch (error) {
        return {
            success: false,
            domain,
            message:
                "Không thể giải bài toán theo dữ liệu hiện tại.",
            error: error.message
        };
    }
}

/* =========================================================
   45. ENGINE REGISTRATION
========================================================= */

registerEngine("equation", solvePolynomialEquationV9);
registerEngine("polynomial", solvePolynomialEquationV9);
registerEngine("inequality", solvePolynomialInequality);
registerEngine("system", solveLinearSystem);
registerEngine("matrix", solveMatrixOperation);
registerEngine("limit", solveLimit);
registerEngine("functionAnalysis", analyzeFunction);
registerEngine("sequence", solveSequenceV9);
registerEngine("wordProblem", solveWordProblem);
registerEngine("derivative", solveDerivativeV9);
registerEngine("integral", solveIndefiniteIntegralV9);

/* =========================================================
   46. CAPABILITIES AND STATUS
========================================================= */

const MATH_SOLVER_MAX_V4_CAPABILITIES = Object.freeze({
    primaryScope: "Toán phổ thông lớp 1–12",

    arithmetic: true,
    fractions: true,
    decimals: true,
    percentages: true,

    polynomialDegree: 12,
    approximateComplexPolynomialRoots: true,

    polynomialInequalities: true,
    rationalInequalities: true,

    linearSystems: true,
    matrixOperations: true,

    symbolicDerivatives: true,
    selectedSymbolicIntegrals: true,

    adaptiveNumericalIntegration: true,
    numericalLimits: true,
    numericalFunctionAnalysis: true,

    elementaryGeometry: true,
    descriptiveStatistics: true,
    regression: true,
    probabilityDistributions: true,

    OXYZ: true,
    arithmeticSequences: true,
    geometricSequences: true,
    elementaryWordProblems: true,

    fullyAutomaticGeometryProofs: false,
    completeNaturalLanguageMathUnderstanding: false,
    exactClosedFormForEveryIntegral: false
});

function getSolverCapabilitiesV9() {
    return {
        ...getSolverCapabilities(),

        version: "9.0.0",
        equationDegree: MAX_POLYNOMIAL_DEGREE_V9,

        polynomialInequalities: true,
        rationalInequalities: true,

        linearSystems: true,
        matrixOperations: true,

        symbolicDerivatives: true,
        selectedSymbolicIntegrals: true,

        adaptiveNumericalIntegration: true,
        numericalLimits: true,
        numericalFunctionAnalysis: true,

        advancedStatistics: true,
        regression: true,
        expandedProbability: true,
        expandedOXYZ: true,

        sequences: true,
        elementaryWordProblems: true,

        externalAIRequired: false,

        limitations: [
            "Chứng minh hình học tổng quát chưa tự động hóa đầy đủ.",
            "Nguyên hàm ký hiệu chỉ hỗ trợ các dạng chuẩn đã lập trình.",
            "Giới hạn và khảo sát hàm số bằng số là ước lượng, không thay thế chứng minh giải tích.",
            "Bài toán lời văn phức tạp cần dữ liệu có cấu trúc hoặc mô hình ngôn ngữ bổ trợ."
        ]
    };
}

function getSolverStatusV9() {
    return {
        name: "AI UNIVERSE MATH SOLVER MAX V4",
        version: "9.0.0",
        status: "operational",
        offline: true,
        registeredEngines: getRegisteredEngines(),
        historyCount: solverHistory.length,
        domains: DOMAINS,
        capabilities: getSolverCapabilitiesV9()
    };
}

function registerWithMathCoreV9(mathCore) {
    if (
        !mathCore ||
        typeof mathCore.registerSolver !== "function"
    ) {
        return false;
    }

    mathCore.registerSolver({
        name: "mathSolver",
        version: "9.0.0",
        solve: solveMathQuestionV9,
        capabilities: getSolverCapabilitiesV9()
    });

    return true;
}

/* =========================================================
   47. BACKWARD-COMPATIBLE PUBLIC API
========================================================= */

Object.assign(module.exports, {
    VERSION: "9.0.0",

    CONFIG: Object.freeze({
        ...CONFIG,
        version: "9.0.0",
        maxPolynomialDegree: 12,
        maxPolynomialEquationDegree: 12
    }),

    MATH_SOLVER_MAX_V4_CAPABILITIES,

    normalizeMathInputV9,

    solveMathQuestion: solveMathQuestionV9,
    detectMathDomain: detectMathDomainV9,

    solvePolynomialEquation: solvePolynomialEquationV9,
    solvePolynomialInequality,

    solveLinearSystem: solveLinearSystemV9,

    matrixMultiply,
    matrixTranspose,
    matrixDeterminant,
    matrixInverse,
    solveMatrixOperation,

    solveLimit,
    v9EstimateLimit,

    solveNumericalDerivative,
    solveNumericalSecondDerivative,
    analyzeFunction,

    solveDerivative: solveDerivativeV9,
    derivative: v9DerivativeAST,
    simplifyMathAST: simplifyMathExpressionAST,

    solveIndefiniteIntegral: solveIndefiniteIntegralV9,
    integrateExpression: v9IntegrateAST,
    solveDefiniteIntegral: solveDefiniteIntegralV9,
    adaptiveSimpsonIntegration: adaptiveSimpsonV9,

    solveGeometry: solveGeometryV9,
    solveStatistics: solveStatisticsV9,
    solveProbability: solveProbabilityV9,
    solveOxyz: solveOxyzV9,
    solveTrigonometry: solveTrigonometryV9,

    solveArithmeticSequence,
    solveGeometricSequence,
    solveSequence: solveSequenceV9,
    solveWordProblem,

    solveCovariance,
    solveLinearRegression,

    factorialBigInt,
    combinationBigInt,
    permutationBigInt,

    getSolverCapabilities: getSolverCapabilitiesV9,
    getSolverStatus: getSolverStatusV9,

    solveGeneralEquation: solveGeneralEquationV9,
    solveRationalEquation,
    solveRationalLimit,

    convertUnit,
    solvePercentage,

    registerWithMathCore: registerWithMathCoreV9,

    solveInequality: solvePolynomialInequality
});

/* =========================================================
   48. GENERATION 2 COMPATIBILITY AND ORCHESTRATION LAYER
   Version: 2.0.0
   Preserves the complete V9 calculation engine above.
========================================================= */

const MATH_GEN2_VERSION = "2.0.0";
const MATH_GEN2_GENERATION = "GENERATION_2";

const MATH_GEN2_CAPABILITIES = Object.freeze({
    inputFormats: ["string", "object"],
    outputFormat: "normalized-object",
    asyncCompatible: true,
    coreRegistration: true,
    backwardCompatible: true,
    underlyingEngine: "9.0.0",
    calculationCapabilities: getSolverCapabilitiesV9()
});

function normalizeMathInputV2(input, options = {}) {
    let question = "";
    let embeddedOptions = {};

    if (typeof input === "string" || typeof input === "number") {
        question = String(input);
    } else if (input && typeof input === "object" && !Array.isArray(input)) {
        const candidates = [
            input.question,
            input.problem,
            input.expression,
            input.input,
            input.text
        ];
        const selected = candidates.find(value =>
            typeof value === "string" || typeof value === "number"
        );
        if (selected !== undefined) question = String(selected);
        if (input.options && typeof input.options === "object" && !Array.isArray(input.options)) {
            embeddedOptions = input.options;
        }

        // Allow solver options directly on the input object as well.
        const directOptions = { ...input };
        ["question", "problem", "expression", "input", "text", "options"].forEach(key => {
            delete directOptions[key];
        });
        embeddedOptions = { ...directOptions, ...embeddedOptions };
    }

    question = question.trim();
    const safeOptions = options && typeof options === "object" && !Array.isArray(options)
        ? options
        : {};

    return {
        success: question.length > 0,
        question,
        options: { ...embeddedOptions, ...safeOptions }
    };
}

function normalizeMathOutputV2(rawResult, question) {
    if (rawResult === null || rawResult === undefined) {
        return {
            success: false,
            question,
            answer: null,
            explanation: [],
            error: "EMPTY_SOLVER_RESULT",
            message: "Bộ giải không trả về kết quả.",
            verification: { verified: false }
        };
    }

    if (typeof rawResult !== "object") {
        return {
            success: true,
            question,
            answer: rawResult,
            result: rawResult,
            explanation: [],
            verification: { verified: false },
            solverVersion: MATH_GEN2_VERSION,
            generation: MATH_GEN2_GENERATION
        };
    }

    const explanation = Array.isArray(rawResult.explanation)
        ? rawResult.explanation
        : Array.isArray(rawResult.steps)
            ? rawResult.steps
            : [];

    const answer = rawResult.answer !== undefined
        ? rawResult.answer
        : rawResult.result !== undefined
            ? rawResult.result
            : null;

    return {
        ...rawResult,
        success: rawResult.success === true,
        question,
        answer,
        explanation,
        verification: rawResult.verification || { verified: false },
        solverVersion: MATH_GEN2_VERSION,
        engineVersion: "9.0.0",
        generation: MATH_GEN2_GENERATION
    };
}

async function solveMathQuestionV2(input, options = {}) {
    const normalized = normalizeMathInputV2(input, options);

    if (!normalized.success) {
        return {
            success: false,
            error: "EMPTY_INPUT",
            message: "Bạn chưa nhập bài toán.",
            question: "",
            answer: null,
            explanation: [],
            verification: { verified: false },
            solverVersion: MATH_GEN2_VERSION,
            generation: MATH_GEN2_GENERATION
        };
    }

    try {
        const rawResult = await Promise.resolve(
            solveMathQuestionV9(normalized.question, normalized.options)
        );
        return normalizeMathOutputV2(rawResult, normalized.question);
    } catch (error) {
        return {
            success: false,
            error: "MATH_SOLVER_EXECUTION_ERROR",
            message: error && error.message ? error.message : "Đã xảy ra lỗi khi giải toán.",
            question: normalized.question,
            answer: null,
            explanation: [],
            verification: { verified: false },
            solverVersion: MATH_GEN2_VERSION,
            generation: MATH_GEN2_GENERATION
        };
    }
}

function registerMathSolverWithCoreV2(mathCore) {
    if (!mathCore || typeof mathCore.registerSolver !== "function") {
        return {
            success: false,
            registered: false,
            error: "INVALID_MATH_CORE",
            message: "Math Core không có API registerSolver hợp lệ."
        };
    }

    try {
        const registration = mathCore.registerSolver({
            name: "mathSolver",
            version: MATH_GEN2_VERSION,
            generation: MATH_GEN2_GENERATION,
            solve: solveMathQuestionV2,
            capabilities: MATH_GEN2_CAPABILITIES
        });

        const accepted = registration === true || !!(registration && registration.success === true);
        const present = typeof mathCore.hasSolver === "function"
            ? mathCore.hasSolver("mathSolver")
            : accepted;

        if (!accepted || !present) {
            return {
                success: false,
                registered: false,
                error: "REGISTRATION_NOT_CONFIRMED",
                details: registration || null
            };
        }

        return {
            success: true,
            registered: true,
            name: "mathSolver",
            version: MATH_GEN2_VERSION,
            generation: MATH_GEN2_GENERATION
        };
    } catch (error) {
        return {
            success: false,
            registered: false,
            error: "REGISTRATION_ERROR",
            message: error && error.message ? error.message : "Không thể đăng ký Math Solver."
        };
    }
}

function getMathSolverStatusV2() {
    let engineStatus = null;
    try {
        engineStatus = getSolverStatusV9();
    } catch (error) {
        engineStatus = { status: "error", message: error.message };
    }

    const operational = !!(
        engineStatus &&
        engineStatus.status === "operational" &&
        typeof solveMathQuestionV9 === "function"
    );

    return {
        name: "AI UNIVERSE MATH SOLVER MAX V2",
        version: MATH_GEN2_VERSION,
        generation: MATH_GEN2_GENERATION,
        status: operational ? "operational" : "degraded",
        operational,
        offline: true,
        engineVersion: "9.0.0",
        registeredEngines: engineStatus && engineStatus.registeredEngines || [],
        historyCount: engineStatus && engineStatus.historyCount || 0,
        capabilities: MATH_GEN2_CAPABILITIES,
        engineStatus,
        timestamp: new Date().toISOString()
    };
}

function getMathSolverGenerationV2() {
    return {
        name: "MATH SOLVER MAX V2",
        version: MATH_GEN2_VERSION,
        generation: MATH_GEN2_GENERATION,
        underlyingEngine: "9.0.0",
        capabilities: MATH_GEN2_CAPABILITIES
    };
}

// Keep every legacy export; replace only the public entry points with V2 wrappers.
Object.assign(module.exports, {
    VERSION: MATH_GEN2_VERSION,
    GENERATION: MATH_GEN2_GENERATION,
    CAPABILITIES: MATH_GEN2_CAPABILITIES,
    solveMathQuestion: solveMathQuestionV2,
    registerWithMathCore: registerMathSolverWithCoreV2,
    getSolverStatus: getMathSolverStatusV2,
    normalizeMathInput: normalizeMathInputV2,
    normalizeMathOutput: normalizeMathOutputV2,
    getMathSolverGeneration: getMathSolverGenerationV2
});

/* ================= END GENERATION 2 LAYER ================= */
