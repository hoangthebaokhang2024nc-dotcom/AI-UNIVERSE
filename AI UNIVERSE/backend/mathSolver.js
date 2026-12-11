"use strict";

/* =========================================================
   AI UNIVERSE
   MATH SOLVER FULL MAX
   Version 6.0.0

   MODULES:
   1. Expression Parser
   2. Algebra Engine
   3. Derivative Engine
   4. Integral Engine
   5. Trigonometry Engine
   6. OXYZ Vector Engine
   7. Numerical Integration
   8. Engine Registry
   9. Math Core Integration
========================================================= */

const VERSION = "6.0.0";

const CONFIG = Object.freeze({
    maxInputLength: 30000,
    maxHistory: 1000,
    maxSteps: 500,
    maxVariables: 20,
    maxDegree: 10,
    maxIterations: 10000,
    epsilon: 1e-10,
    maxResults: 1000,
    integrationSteps: 1000
});


/* =========================================================
   1. BASIC UTILITIES
========================================================= */

function normalizeText(value) {
    return String(value ?? "")
        .normalize("NFC")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

function cleanNumber(value) {
    if (!Number.isFinite(value)) {
        throw new Error("Kết quả không hợp lệ hoặc vượt giới hạn tính toán.");
    }

    if (Math.abs(value) < CONFIG.epsilon) return 0;

    return Number(value.toFixed(12));
}

function isNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}

function validateInput(input) {
    if (typeof input !== "string") {
        throw new Error("Đầu vào phải là chuỗi văn bản.");
    }

    if (!input.trim()) {
        throw new Error("Bạn chưa nhập biểu thức toán học.");
    }

    if (input.length > CONFIG.maxInputLength) {
        throw new Error("Biểu thức vượt quá giới hạn cho phép.");
    }

    return input.trim();
}


/* =========================================================
   2. MATH DOMAINS
========================================================= */

const DOMAINS = {
    algebra: [
        "đại số", "rút gọn", "biểu thức",
        "phân tích", "hằng đẳng thức"
    ],

    equation: [
        "phương trình", "giải phương trình",
        "ẩn số", "nghiệm"
    ],

    derivative: [
        "đạo hàm", "vi phân", "đạo hàm cấp"
    ],

    integral: [
        "tích phân", "nguyên hàm",
        "tích phân xác định"
    ],

    trigonometry: [
        "lượng giác", "sin", "cos",
        "tan", "cot", "góc"
    ],

    oxyz: [
        "oxyz", "vectơ", "vector",
        "tích vô hướng", "tích có hướng",
        "tọa độ không gian"
    ],

    geometry: [
        "hình học", "tam giác", "đường tròn"
    ],

    probability: [
        "xác suất", "biến cố"
    ],

    statistics: [
        "thống kê", "trung bình", "phương sai"
    ]
};


function detectMathDomain(question) {
    const text = normalizeText(question);

    const priority = [
        "oxyz",
        "derivative",
        "integral",
        "trigonometry",
        "equation",
        "probability",
        "statistics",
        "geometry",
        "algebra"
    ];

    for (const domain of priority) {
        const keywords = DOMAINS[domain] || [];

        if (keywords.some(word => text.includes(word))) {
            return domain;
        }
    }

    return "general";
}


/* =========================================================
   3. EXPRESSION TOKENIZER
========================================================= */

function tokenize(expression) {
    const source = String(expression)
        .replace(/π/g, "pi")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")
        .replace(/\s+/g, "");

    const tokens = [];
    const regex =
        /(?:\d+\.?\d*|\.\d+)|(?:[a-zA-Z_][a-zA-Z0-9_]*)|[+\-*/^(),]/g;

    let match;
    let position = 0;

    while ((match = regex.exec(source)) !== null) {
        if (match.index !== position) {
            throw new Error(
                "Không thể phân tích biểu thức tại vị trí " + position
            );
        }

        tokens.push(match[0]);
        position = regex.lastIndex;
    }

    if (position !== source.length) {
        throw new Error("Biểu thức chứa ký tự không được hỗ trợ.");
    }

    // Implicit multiplication: 2x, 3(x+1), 2sin(x)
    const output = [];

    for (let i = 0; i < tokens.length; i++) {
        const current = tokens[i];
        const previous = output[output.length - 1];

        const previousEndsValue =
            previous &&
            (
                /^[0-9.]+$/.test(previous) ||
                /^[a-zA-Z_]/.test(previous) ||
                previous === ")"
            );

        const currentStartsValue =
            /^[a-zA-Z_]/.test(current) ||
            current === "(";

        const isFunctionCall =
            previous &&
            /^(sin|cos|tan|cot|sqrt|ln|log|exp|abs)$/.test(previous) &&
            current === "(";

        if (
            previousEndsValue &&
            currentStartsValue &&
            !isFunctionCall
        ) {
            output.push("*");
        }

        output.push(current);
    }

    return output;
}


/* =========================================================
   4. EXPRESSION PARSER
========================================================= */

function parseMathExpression(expression) {
    const tokens = tokenize(expression);
    let index = 0;

    function peek() {
        return tokens[index];
    }

    function consume() {
        return tokens[index++];
    }

    function expect(value) {
        if (consume() !== value) {
            throw new Error("Thiếu ký hiệu: " + value);
        }
    }

    function parsePrimary() {
        const token = consume();

        if (token === undefined) {
            throw new Error("Biểu thức chưa hoàn chỉnh.");
        }

        if (token === "+") {
            return parsePrimary();
        }

        if (token === "-") {
            return {
                type: "neg",
                value: parsePrimary()
            };
        }

        if (token === "(") {
            const value = parseAddSub();
            expect(")");
            return value;
        }

        if (/^\d+\.?\d*$|^\.\d+$/.test(token)) {
            return {
                type: "number",
                value: Number(token)
            };
        }

        if (/^[a-zA-Z_]/.test(token)) {
            const name = token.toLowerCase();

            if (peek() === "(") {
                consume();

                const argument = parseAddSub();
                expect(")");

                const functions = [
                    "sin", "cos", "tan", "cot",
                    "sqrt", "ln", "log", "exp", "abs"
                ];

                if (!functions.includes(name)) {
                    throw new Error("Hàm chưa được hỗ trợ: " + name);
                }

                return {
                    type: "function",
                    name,
                    argument
                };
            }

            return {
                type: "variable",
                name
            };
        }

        throw new Error("Không thể đọc ký hiệu: " + token);
    }

    function parsePower() {
        let left = parsePrimary();

        if (peek() === "^") {
            consume();

            left = {
                type: "power",
                left,
                right: parseUnary()
            };
        }

        return left;
    }

    function parseUnary() {
        if (peek() === "-") {
            consume();

            return {
                type: "neg",
                value: parseUnary()
            };
        }

        return parsePower();
    }

    function parseMultiplyDivide() {
        let left = parseUnary();

        while (peek() === "*" || peek() === "/") {
            const operator = consume();
            const right = parseUnary();

            left = {
                type: operator === "*" ? "multiply" : "divide",
                left,
                right
            };
        }

        return left;
    }

    function parseAddSub() {
        let left = parseMultiplyDivide();

        while (peek() === "+" || peek() === "-") {
            const operator = consume();
            const right = parseMultiplyDivide();

            left = {
                type: operator === "+" ? "add" : "subtract",
                left,
                right
            };
        }

        return left;
    }

    const result = parseAddSub();

    if (index !== tokens.length) {
        throw new Error("Biểu thức còn ký hiệu chưa được xử lý.");
    }

    return result;
}


/* =========================================================
   5. NUMERIC EXPRESSION EVALUATION
========================================================= */

function evaluateExpression(node, variables = {}) {
    switch (node.type) {
        case "number":
            return node.value;

        case "variable": {
            const name = node.name;

            if (name === "pi") return Math.PI;
            if (name === "e") return Math.E;

            if (!(name in variables)) {
                throw new Error("Chưa có giá trị cho biến " + name);
            }

            return Number(variables[name]);
        }

        case "neg":
            return -evaluateExpression(node.value, variables);

        case "add":
            return evaluateExpression(node.left, variables) +
                evaluateExpression(node.right, variables);

        case "subtract":
            return evaluateExpression(node.left, variables) -
                evaluateExpression(node.right, variables);

        case "multiply":
            return evaluateExpression(node.left, variables) *
                evaluateExpression(node.right, variables);

        case "divide": {
            const denominator =
                evaluateExpression(node.right, variables);

            if (Math.abs(denominator) < CONFIG.epsilon) {
                throw new Error("Không thể chia cho 0.");
            }

            return evaluateExpression(node.left, variables) /
                denominator;
        }

        case "power":
            return Math.pow(
                evaluateExpression(node.left, variables),
                evaluateExpression(node.right, variables)
            );

        case "function": {
            const x = evaluateExpression(node.argument, variables);

            switch (node.name) {
                case "sin": return Math.sin(x);
                case "cos": return Math.cos(x);
                case "tan": return Math.tan(x);
                case "cot": return 1 / Math.tan(x);
                case "sqrt": return Math.sqrt(x);
                case "ln": return Math.log(x);
                case "log": return Math.log10(x);
                case "exp": return Math.exp(x);
                case "abs": return Math.abs(x);
                default:
                    throw new Error("Hàm chưa được hỗ trợ.");
            }
        }

        default:
            throw new Error("Không nhận diện được cấu trúc biểu thức.");
    }
}


/* =========================================================
   6. SYMBOLIC DIFFERENTIATION
========================================================= */

function derivative(node, variable = "x") {
    const zero = () => ({ type: "number", value: 0 });
    const one = () => ({ type: "number", value: 1 });

    const add = (a, b) => ({
        type: "add", left: a, right: b
    });

    const multiply = (a, b) => ({
        type: "multiply", left: a, right: b
    });

    const power = (a, b) => ({
        type: "power", left: a, right: b
    });

    const constant = value => ({
        type: "number", value
    });

    switch (node.type) {
        case "number":
            return zero();

        case "variable":
            return node.name === variable ? one() : zero();

        case "neg":
            return {
                type: "neg",
                value: derivative(node.value, variable)
            };

        case "add":
        case "subtract":
            return {
                type: node.type,
                left: derivative(node.left, variable),
                right: derivative(node.right, variable)
            };

        case "multiply":
            return add(
                multiply(
                    derivative(node.left, variable),
                    node.right
                ),
                multiply(
                    node.left,
                    derivative(node.right, variable)
                )
            );

        case "divide":
            return {
                type: "divide",
                left: {
                    type: "subtract",
                    left: multiply(
                        derivative(node.left, variable),
                        node.right
                    ),
                    right: multiply(
                        node.left,
                        derivative(node.right, variable)
                    )
                },
                right: power(node.right, constant(2))
            };

        case "power": {
            if (
                node.right.type !== "number"
            ) {
                throw new Error(
                    "Đạo hàm lũy thừa hiện hỗ trợ số mũ hằng."
                );
            }

            const exponent = node.right.value;

            return multiply(
                multiply(
                    constant(exponent),
                    power(node.left, constant(exponent - 1))
                ),
                derivative(node.left, variable)
            );
        }

        case "function": {
            const u = node.argument;
            const du = derivative(u, variable);

            let outer;

            switch (node.name) {
                case "sin":
                    outer = {
                        type: "function",
                        name: "cos",
                        argument: u
                    };
                    break;

                case "cos":
                    outer = {
                        type: "neg",
                        value: {
                            type: "function",
                            name: "sin",
                            argument: u
                        }
                    };
                    break;

                case "tan":
                    outer = {
                        type: "divide",
                        left: one(),
                        right: power(
                            {
                                type: "function",
                                name: "cos",
                                argument: u
                            },
                            constant(2)
                        )
                    };
                    break;

                case "exp":
                    outer = {
                        type: "function",
                        name: "exp",
                        argument: u
                    };
                    break;

                case "ln":
                    outer = {
                        type: "divide",
                        left: one(),
                        right: u
                    };
                    break;

                case "sqrt":
                    outer = {
                        type: "divide",
                        left: one(),
                        right: multiply(
                            constant(2),
                            {
                                type: "function",
                                name: "sqrt",
                                argument: u
                            }
                        )
                    };
                    break;

                default:
                    throw new Error(
                        "Chưa hỗ trợ đạo hàm hàm " + node.name
                    );
            }

            return multiply(outer, du);
        }

        default:
            throw new Error("Không thể tính đạo hàm dạng này.");
    }
}


/* =========================================================
   7. EXPRESSION FORMATTER
========================================================= */

function formatExpression(node) {
    switch (node.type) {
        case "number":
            return String(cleanNumber(node.value));

        case "variable":
            return node.name;

        case "neg":
            return "-(" + formatExpression(node.value) + ")";

        case "add":
            return "(" +
                formatExpression(node.left) + " + " +
                formatExpression(node.right) + ")";

        case "subtract":
            return "(" +
                formatExpression(node.left) + " - " +
                formatExpression(node.right) + ")";

        case "multiply":
            return "(" +
                formatExpression(node.left) + " * " +
                formatExpression(node.right) + ")";

        case "divide":
            return "(" +
                formatExpression(node.left) + " / " +
                formatExpression(node.right) + ")";

        case "power":
            return "(" +
                formatExpression(node.left) + " ^ " +
                formatExpression(node.right) + ")";

        case "function":
            return node.name + "(" +
                formatExpression(node.argument) + ")";

        default:
            return "?";
    }
}


/* =========================================================
   8. DERIVATIVE ENGINE
========================================================= */

function solveDerivative(expression, variable = "x", order = 1) {
    if (!Number.isInteger(order) || order < 1 || order > 10) {
        throw new Error("Cấp đạo hàm phải từ 1 đến 10.");
    }

    let tree = parseMathExpression(expression);
    const results = [];

    for (let i = 0; i < order; i++) {
        tree = derivative(tree, variable);
        results.push(formatExpression(tree));
    }

    return {
        success: true,
        engine: "derivative",
        expression,
        variable,
        order,
        result: formatExpression(tree),
        steps: results
    };
}


/* =========================================================
   9. SYMBOLIC INTEGRATION
========================================================= */

function integrateExpression(node, variable = "x") {
    const number = value => ({
        type: "number",
        value
    });

    const multiply = (a, b) => ({
        type: "multiply",
        left: a,
        right: b
    });

    const power = (a, b) => ({
        type: "power",
        left: a,
        right: b
    });

    const x = {
        type: "variable",
        name: variable
    };

    switch (node.type) {
        case "number":
            return multiply(node, x);

        case "variable":
            if (node.name !== variable) {
                return multiply(node, x);
            }

            return multiply(
                number(0.5),
                power(x, number(2))
            );

        case "neg":
            return {
                type: "neg",
                value: integrateExpression(node.value, variable)
            };

        case "add":
        case "subtract":
            return {
                type: node.type,
                left: integrateExpression(node.left, variable),
                right: integrateExpression(node.right, variable)
            };

        case "function":
            if (node.argument.type !== "variable" ||
                node.argument.name !== variable) {
                throw new Error(
                    "Nguyên hàm hiện hỗ trợ hàm lượng giác cơ bản theo x."
                );
            }

            if (node.name === "sin") {
                return {
                    type: "neg",
                    value: {
                        type: "function",
                        name: "cos",
                        argument: x
                    }
                };
            }

            if (node.name === "cos") {
                return {
                    type: "function",
                    name: "sin",
                    argument: x
                };
            }

            if (node.name === "exp") {
                return {
                    type: "function",
                    name: "exp",
                    argument: x
                };
            }

            throw new Error(
                "Chưa hỗ trợ nguyên hàm hàm " + node.name
            );

        case "power":
            if (
                node.left.type === "variable" &&
                node.left.name === variable &&
                node.right.type === "number"
            ) {
                const n = node.right.value;

                if (n === -1) {
                    throw new Error(
                        "Nguyên hàm 1/x là ln|x| + C, chưa hỗ trợ ký hiệu này."
                    );
                }

                return multiply(
                    number(1 / (n + 1)),
                    power(x, number(n + 1))
                );
            }

            throw new Error(
                "Chưa hỗ trợ nguyên hàm lũy thừa dạng này."
            );

        case "multiply":
            if (
                node.left.type === "number"
            ) {
                return multiply(
                    node.left,
                    integrateExpression(node.right, variable)
                );
            }

            if (
                node.right.type === "number"
            ) {
                return multiply(
                    node.right,
                    integrateExpression(node.left, variable)
                );
            }

            throw new Error(
                "Nguyên hàm tích hai biểu thức chưa được hỗ trợ."
            );

        default:
            throw new Error(
                "Biểu thức chưa thuộc phạm vi nguyên hàm hỗ trợ."
            );
    }
}


function solveIndefiniteIntegral(expression, variable = "x") {
    const tree = parseMathExpression(expression);
    const result = integrateExpression(tree, variable);

    return {
        success: true,
        engine: "integral",
        type: "indefinite",
        expression,
        variable,
        result: formatExpression(result) + " + C"
    };
}


/* =========================================================
   10. NUMERICAL DEFINITE INTEGRATION
========================================================= */

function simpsonIntegration(expression, a, b, steps = 1000) {
    a = Number(a);
    b = Number(b);

    if (!isNumber(a) || !isNumber(b)) {
        throw new Error("Cận tích phân không hợp lệ.");
    }

    if (!Number.isInteger(steps) || steps < 2) {
        throw new Error("Số bước tích phân không hợp lệ.");
    }

    if (steps % 2 !== 0) steps++;

    if (steps > CONFIG.maxIterations) {
        throw new Error("Số bước vượt giới hạn.");
    }

    const tree = parseMathExpression(expression);
    const h = (b - a) / steps;

    let sum = evaluateExpression(tree, { x: a }) +
        evaluateExpression(tree, { x: b });

    for (let i = 1; i < steps; i++) {
        const x = a + i * h;
        const value = evaluateExpression(tree, { x });

        sum += (i % 2 === 0 ? 2 : 4) * value;
    }

    return cleanNumber((h / 3) * sum);
}


function solveDefiniteIntegral(expression, a, b, steps) {
    const result = simpsonIntegration(
        expression,
        a,
        b,
        steps || CONFIG.integrationSteps
    );

    return {
        success: true,
        engine: "integral",
        type: "definite",
        expression,
        lowerBound: Number(a),
        upperBound: Number(b),
        result,
        method: "Simpson"
    };
}


/* =========================================================
   11. TRIGONOMETRY ENGINE
========================================================= */

function toRadians(angle, unit = "degree") {
    return normalizeText(unit).startsWith("rad")
        ? angle
        : angle * Math.PI / 180;
}

function solveTrigonometry(functionName, angle, unit = "degree") {
    const name = normalizeText(functionName);
    const value = Number(angle);

    if (!Number.isFinite(value)) {
        throw new Error("Góc không hợp lệ.");
    }

    const radians = toRadians(value, unit);

    let result;

    switch (name) {
        case "sin":
            result = Math.sin(radians);
            break;

        case "cos":
            result = Math.cos(radians);
            break;

        case "tan":
            if (Math.abs(Math.cos(radians)) < CONFIG.epsilon) {
                throw new Error("Tan không xác định tại góc này.");
            }
            result = Math.tan(radians);
            break;

        case "cot":
            if (Math.abs(Math.sin(radians)) < CONFIG.epsilon) {
                throw new Error("Cot không xác định tại góc này.");
            }
            result = 1 / Math.tan(radians);
            break;

        case "asin":
        case "arcsin":
            if (value < -1 || value > 1) {
                throw new Error("Miền xác định của arcsin là [-1,1].");
            }
            result = Math.asin(value);
            break;

        case "acos":
        case "arccos":
            if (value < -1 || value > 1) {
                throw new Error("Miền xác định của arccos là [-1,1].");
            }
            result = Math.acos(value);
            break;

        case "atan":
        case "arctan":
            result = Math.atan(value);
            break;

        default:
            throw new Error("Hàm lượng giác chưa được hỗ trợ.");
    }

    const inverse =
        ["asin", "arcsin", "acos", "arccos", "atan", "arctan"]
            .includes(name);

    if (inverse && !normalizeText(unit).startsWith("rad")) {
        result = result * 180 / Math.PI;
    }

    return {
        success: true,
        engine: "trigonometry",
        function: name,
        input: value,
        unit,
        result: cleanNumber(result)
    };
}


/* =========================================================
   12. OXYZ VECTOR UTILITIES
========================================================= */

function vector3(value) {
    if (!Array.isArray(value) || value.length !== 3) {
        throw new Error("Vectơ phải có đúng 3 tọa độ.");
    }

    const result = value.map(Number);

    if (!result.every(Number.isFinite)) {
        throw new Error("Tọa độ vectơ không hợp lệ.");
    }

    return result;
}


function vectorAdd(a, b) {
    a = vector3(a);
    b = vector3(b);

    return a.map((value, i) => cleanNumber(value + b[i]));
}


function vectorSubtract(a, b) {
    a = vector3(a);
    b = vector3(b);

    return a.map((value, i) => cleanNumber(value - b[i]));
}


function dotProduct(a, b) {
    a = vector3(a);
    b = vector3(b);

    return cleanNumber(
        a[0] * b[0] +
        a[1] * b[1] +
        a[2] * b[2]
    );
}


function crossProduct(a, b) {
    a = vector3(a);
    b = vector3(b);

    return [
        cleanNumber(a[1] * b[2] - a[2] * b[1]),
        cleanNumber(a[2] * b[0] - a[0] * b[2]),
        cleanNumber(a[0] * b[1] - a[1] * b[0])
    ];
}


function vectorLength(a) {
    a = vector3(a);

    return cleanNumber(
        Math.sqrt(a.reduce((sum, value) => sum + value * value, 0))
    );
}


function pointDistance(a, b) {
    return vectorLength(vectorSubtract(a, b));
}


function scalarMultiplyVector(k, a) {
    k = Number(k);
    a = vector3(a);

    if (!Number.isFinite(k)) {
        throw new Error("Hệ số không hợp lệ.");
    }

    return a.map(value => cleanNumber(k * value));
}


function pointPlaneDistance(point, plane) {
    point = vector3(point);

    if (!Array.isArray(plane) || plane.length !== 4) {
        throw new Error("Mặt phẳng cần dạng Ax + By + Cz + D = 0.");
    }

    const [A, B, C, D] = plane.map(Number);

    if (![A, B, C, D].every(Number.isFinite)) {
        throw new Error("Phương trình mặt phẳng không hợp lệ.");
    }

    const denominator = Math.sqrt(A * A + B * B + C * C);

    if (denominator < CONFIG.epsilon) {
        throw new Error("Vectơ pháp tuyến không hợp lệ.");
    }

    const numerator = Math.abs(
        A * point[0] +
        B * point[1] +
        C * point[2] +
        D
    );

    return cleanNumber(numerator / denominator);
}


function planeFromThreePoints(p1, p2, p3) {
    p1 = vector3(p1);
    p2 = vector3(p2);
    p3 = vector3(p3);

    const u = vectorSubtract(p2, p1);
    const v = vectorSubtract(p3, p1);

    const normal = crossProduct(u, v);

    if (vectorLength(normal) < CONFIG.epsilon) {
        throw new Error("Ba điểm không xác định được một mặt phẳng duy nhất.");
    }

    const [A, B, C] = normal;

    const D = -(
        A * p1[0] +
        B * p1[1] +
        C * p1[2]
    );

    return {
        A,
        B,
        C,
        D: cleanNumber(D),
        equation:
            `${A}x + ${B}y + ${C}z + ${cleanNumber(D)} = 0`
    };
}


/* =========================================================
   13. OXYZ ENGINE
========================================================= */

function solveOxyz(operation, data = {}) {
    switch (normalizeText(operation)) {
        case "add":
        case "cong":
            return {
                success: true,
                engine: "oxyz",
                operation: "vector_add",
                result: vectorAdd(data.a, data.b)
            };

        case "subtract":
        case "tru":
            return {
                success: true,
                engine: "oxyz",
                operation: "vector_subtract",
                result: vectorSubtract(data.a, data.b)
            };

        case "dot":
        case "tich vo huong":
            return {
                success: true,
                engine: "oxyz",
                operation: "dot_product",
                result: dotProduct(data.a, data.b)
            };

        case "cross":
        case "tich co huong":
            return {
                success: true,
                engine: "oxyz",
                operation: "cross_product",
                result: crossProduct(data.a, data.b)
            };

        case "length":
        case "do dai":
            return {
                success: true,
                engine: "oxyz",
                operation: "vector_length",
                result: vectorLength(data.a)
            };

        case "distance":
        case "khoang cach":
            return {
                success: true,
                engine: "oxyz",
                operation: "point_distance",
                result: pointDistance(data.a, data.b)
            };

        case "scalar":
            return {
                success: true,
                engine: "oxyz",
                operation: "scalar_multiply",
                result: scalarMultiplyVector(data.k, data.a)
            };

        case "plane_distance":
            return {
                success: true,
                engine: "oxyz",
                operation: "point_plane_distance",
                result: pointPlaneDistance(data.point, data.plane)
            };

        case "plane":
            return {
                success: true,
                engine: "oxyz",
                operation: "plane_from_three_points",
                result: planeFromThreePoints(
                    data.p1,
                    data.p2,
                    data.p3
                )
            };

        default:
            throw new Error("Phép toán Oxyz chưa được hỗ trợ.");
    }
}


/* =========================================================
   14. BASIC ALGEBRA ENGINE
========================================================= */

function solveExpression(expression, variables = {}) {
    const tree = parseMathExpression(expression);
    const result = evaluateExpression(tree, variables);

    return {
        success: true,
        engine: "algebra",
        expression,
        result: cleanNumber(result)
    };
}


/* =========================================================
   15. ENGINE REGISTRY
========================================================= */

const ENGINE_REGISTRY = new Map();


function registerEngine(name, handler, options = {}) {
    if (typeof name !== "string" || !name.trim()) {
        throw new Error("Tên engine không hợp lệ.");
    }

    if (typeof handler !== "function") {
        throw new Error("Engine handler phải là function.");
    }

    ENGINE_REGISTRY.set(name, {
        name,
        handler,
        categories: options.categories || [],
        priority: Number(options.priority || 0),
        description: options.description || ""
    });

    return true;
}


function unregisterEngine(name) {
    return ENGINE_REGISTRY.delete(name);
}


function getRegisteredEngines() {
    return Array.from(ENGINE_REGISTRY.values()).map(engine => ({
        name: engine.name,
        categories: engine.categories,
        priority: engine.priority,
        description: engine.description
    }));
}


function selectEngine(category) {
    return Array.from(ENGINE_REGISTRY.values())
        .filter(engine => engine.categories.includes(category))
        .sort((a, b) => b.priority - a.priority);
}


async function executeMathEngine(name, payload) {
    const engine = ENGINE_REGISTRY.get(name);

    if (!engine) {
        throw new Error("Không tìm thấy engine: " + name);
    }

    return await engine.handler(payload);
}


/* =========================================================
   16. REGISTER BUILT-IN ENGINES
========================================================= */

registerEngine(
    "algebra_engine",
    payload => solveExpression(payload.question, payload.variables || {}),
    {
        categories: ["algebra", "general"],
        priority: 10,
        description: "Tính giá trị biểu thức đại số."
    }
);

registerEngine(
    "derivative_engine",
    payload => solveDerivative(
        payload.expression || payload.question,
        payload.variable || "x",
        payload.order || 1
    ),
    {
        categories: ["derivative", "calculus"],
        priority: 20,
        description: "Tính đạo hàm ký hiệu."
    }
);

registerEngine(
    "integral_engine",
    payload => {
        if (
            payload.lowerBound !== undefined &&
            payload.upperBound !== undefined
        ) {
            return solveDefiniteIntegral(
                payload.expression || payload.question,
                payload.lowerBound,
                payload.upperBound,
                payload.steps
            );
        }

        return solveIndefiniteIntegral(
            payload.expression || payload.question,
            payload.variable || "x"
        );
    },
    {
        categories: ["integral", "calculus"],
        priority: 20,
        description: "Tính nguyên hàm và tích phân xác định."
    }
);

registerEngine(
    "trigonometry_engine",
    payload => solveTrigonometry(
        payload.function,
        payload.angle,
        payload.unit
    ),
    {
        categories: ["trigonometry"],
        priority: 20,
        description: "Máy tính lượng giác."
    }
);

registerEngine(
    "oxyz_engine",
    payload => solveOxyz(
        payload.operation,
        payload.data || payload
    ),
    {
        categories: ["oxyz", "vector", "analytic_geometry"],
        priority: 20,
        description: "Tính toán vectơ và hình học Oxyz."
    }
);


/* =========================================================
   17. QUESTION ROUTER
========================================================= */

function extractExpression(question) {
    return String(question)
        .replace(/^(hãy\s*)?(tính|giải|đạo hàm|tìm đạo hàm|nguyên hàm)\s*/i, "")
        .replace(/^(của|biểu thức)\s*/i, "")
        .trim();
}


function solveMathQuestion(question, options = {}) {
    try {
        validateInput(question);

        const category =
            options.category || detectMathDomain(question);

        if (category === "derivative") {
            const expression =
                options.expression || extractExpression(question);

            return solveDerivative(
                expression,
                options.variable || "x",
                options.order || 1
            );
        }

        if (category === "integral") {
            const expression =
                options.expression || extractExpression(question);

            if (
                options.lowerBound !== undefined &&
                options.upperBound !== undefined
            ) {
                return solveDefiniteIntegral(
                    expression,
                    options.lowerBound,
                    options.upperBound,
                    options.steps
                );
            }

            return solveIndefiniteIntegral(
                expression,
                options.variable || "x"
            );
        }

        if (category === "trigonometry") {
            if (
                options.function &&
                options.angle !== undefined
            ) {
                return solveTrigonometry(
                    options.function,
                    options.angle,
                    options.unit || "degree"
                );
            }

            return {
                success: false,
                engine: "trigonometry",
                error:
                    "Cần cung cấp function và angle trong options."
            };
        }

        if (category === "oxyz") {
            if (!options.operation) {
                return {
                    success: false,
                    engine: "oxyz",
                    error:
                        "Cần cung cấp operation và dữ liệu tọa độ trong options."
                };
            }

            return solveOxyz(
                options.operation,
                options.data || options
            );
        }

        const expression =
            options.expression || extractExpression(question);

        return solveExpression(
            expression,
            options.variables || {}
        );

    } catch (error) {
        return {
            success: false,
            error: error.message,
            version: VERSION
        };
    }
}


/* =========================================================
   18. MATH CORE INTEGRATION
========================================================= */

function registerWithMathCore(mathCore) {
    if (
        !mathCore ||
        typeof mathCore.registerSolver !== "function"
    ) {
        return {
            success: false,
            error: "Math Core không hợp lệ."
        };
    }

    mathCore.registerSolver(
        "math_solver_2",
        async payload => {
            const question =
                typeof payload === "string"
                    ? payload
                    : payload.question;

            const options =
                typeof payload === "object" && payload
                    ? payload.options || {}
                    : {};

            const result = solveMathQuestion(question, {
                ...options,
                category:
                    options.category ||
                    payload.category
            });

            return result;
        },
        {
            categories: [
                "general",
                "algebra",
                "equation",
                "derivative",
                "integral",
                "calculus",
                "trigonometry",
                "oxyz",
                "vector",
                "analytic_geometry"
            ],
            priority: 100
        }
    );

    return {
        success: true,
        registered: "math_solver_2"
    };
}


/* =========================================================
   19. SOLVER HISTORY
========================================================= */

const solverHistory = [];


function saveSolverHistory(question, result) {
    const record = {
        id: Date.now().toString(36) +
            Math.random().toString(36).slice(2, 8),

        question: String(question),
        result,
        timestamp: new Date().toISOString()
    };

    solverHistory.unshift(record);

    if (solverHistory.length > CONFIG.maxHistory) {
        solverHistory.length = CONFIG.maxHistory;
    }

    return record;
}


function getSolverHistory(limit = 50) {
    const safeLimit = Math.max(
        0,
        Math.min(Number(limit) || 50, CONFIG.maxHistory)
    );

    return solverHistory.slice(0, safeLimit);
}


function clearSolverHistory() {
    solverHistory.length = 0;
    return true;
}


/* =========================================================
   20. STATUS AND CAPABILITIES
========================================================= */

function getSolverStatus() {
    return {
        name: "AI UNIVERSE MATH SOLVER",
        version: VERSION,
        status: "online",
        engines: ENGINE_REGISTRY.size,
        historyRecords: solverHistory.length,
        capabilities: getSolverCapabilities()
    };
}


function getSolverCapabilities() {
    return {
        algebra: true,
        expressionParser: true,
        symbolicDerivative: true,
        derivativeOrder: 10,
        indefiniteIntegral: true,
        definiteIntegral: true,
        numericalIntegration: "Simpson",
        trigonometry: [
            "sin",
            "cos",
            "tan",
            "cot",
            "arcsin",
            "arccos",
            "arctan"
        ],
        angleUnits: ["degree", "radian"],
        oxyz: [
            "vector_add",
            "vector_subtract",
            "dot_product",
            "cross_product",
            "vector_length",
            "point_distance",
            "scalar_multiply",
            "point_plane_distance",
            "plane_from_three_points"
        ],
        engineRegistry: true,
        mathCoreIntegration: true
    };
}


/* =========================================================
   21. MODULE EXPORTS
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
    solveMathQuestion,

    derivative,
    solveDerivative,

    integrateExpression,
    solveIndefiniteIntegral,
    solveDefiniteIntegral,
    simpsonIntegration,

    solveTrigonometry,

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