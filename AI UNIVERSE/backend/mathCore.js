"use strict";

/* =====================================================
   AI UNIVERSE
   MATH SOLVER MAX
   Version 3.0.0

   Offline symbolic polynomial solver.
   No eval(), no external dependencies.
===================================================== */

const VERSION = "3.0.0";

const CONFIG = Object.freeze({

    MAX_INPUT_LENGTH: 20000,

    MAX_TOKENS: 2000,

    MAX_DEGREE: 2,

    MAX_COEFFICIENT: 1e12,

    EPSILON: 1e-10,

    MAX_OUTPUT_LENGTH: 20000

});


/* =====================================================
   1. UTILITIES
===================================================== */

function cleanText(value) {

    if (typeof value !== "string") {
        return "";
    }

    return value
        .normalize("NFC")
        .trim()
        .slice(0, CONFIG.MAX_INPUT_LENGTH);

}


function isZero(value) {

    return Math.abs(value) < CONFIG.EPSILON;

}


function cleanNumber(value) {

    if (!Number.isFinite(value)) {

        throw new Error(
            "Kết quả chứa giá trị không hữu hạn."
        );

    }

    if (Math.abs(value) > CONFIG.MAX_COEFFICIENT) {

        throw new Error(
            "Hệ số vượt giới hạn xử lý."
        );

    }

    return isZero(value) ? 0 : value;

}


function formatNumber(value) {

    value = cleanNumber(value);

    if (Number.isInteger(value)) {
        return String(value);
    }

    return Number(value.toPrecision(12)).toString();

}


function clonePolynomial(poly) {

    return new Map(poly);

}


function createError(message) {

    return {

        success: false,

        version: VERSION,

        error: message,

        answer: null,

        explanation: [],

        verification: {

            verified: false,

            message: "Không thể kiểm chứng."

        }

    };

}


/* =====================================================
   2. POLYNOMIAL REPRESENTATION

   Map:
   "0,0" => constant
   "1,0" => x
   "0,1" => y
   "2,0" => x²
   "1,1" => xy
   "0,2" => y²
===================================================== */

function keyOf(x, y) {

    return `${x},${y}`;

}


function createPolynomial(value = 0) {

    const poly = new Map();

    if (!isZero(value)) {

        poly.set(
            keyOf(0, 0),
            cleanNumber(value)
        );

    }

    return poly;

}


function createVariable(name) {

    if (name === "x") {

        return new Map([
            [keyOf(1, 0), 1]
        ]);

    }

    if (name === "y") {

        return new Map([
            [keyOf(0, 1), 1]
        ]);

    }

    throw new Error(
        `Biến không được hỗ trợ: ${name}`
    );

}


function getCoefficient(poly, x, y) {

    return poly.get(keyOf(x, y)) || 0;

}


function cleanPolynomial(poly) {

    const result = new Map();

    for (const [key, value] of poly.entries()) {

        const coefficient = cleanNumber(value);

        if (!isZero(coefficient)) {

            result.set(key, coefficient);

        }

    }

    return result;

}


function polynomialDegree(poly) {

    let degree = 0;

    for (const key of poly.keys()) {

        const [x, y] = key
            .split(",")
            .map(Number);

        degree = Math.max(
            degree,
            x + y
        );

    }

    return degree;

}


function polynomialVariables(poly) {

    const variables = new Set();

    for (const key of poly.keys()) {

        const [x, y] = key
            .split(",")
            .map(Number);

        if (x > 0) {
            variables.add("x");
        }

        if (y > 0) {
            variables.add("y");
        }

    }

    return [...variables];

}


/* =====================================================
   3. POLYNOMIAL OPERATIONS
===================================================== */

function addPolynomial(a, b) {

    const result = clonePolynomial(a);

    for (const [key, value] of b.entries()) {

        result.set(
            key,
            (result.get(key) || 0) + value
        );

    }

    return cleanPolynomial(result);

}


function subtractPolynomial(a, b) {

    const result = clonePolynomial(a);

    for (const [key, value] of b.entries()) {

        result.set(
            key,
            (result.get(key) || 0) - value
        );

    }

    return cleanPolynomial(result);

}


function multiplyPolynomial(a, b) {

    const result = new Map();

    for (const [keyA, valueA] of a.entries()) {

        const [ax, ay] = keyA
            .split(",")
            .map(Number);

        for (const [keyB, valueB] of b.entries()) {

            const [bx, by] = keyB
                .split(",")
                .map(Number);

            const x = ax + bx;

            const y = ay + by;

            if (x + y > CONFIG.MAX_DEGREE) {

                throw new Error(
                    "Biểu thức vượt quá bậc đa thức hỗ trợ."
                );

            }

            const key = keyOf(x, y);

            result.set(
                key,
                (result.get(key) || 0) +
                valueA * valueB
            );

        }

    }

    return cleanPolynomial(result);

}


function dividePolynomial(a, b) {

    if (b.size === 0) {

        throw new Error(
            "Không thể chia cho 0."
        );

    }

    if (
        b.size !== 1 ||
        !b.has(keyOf(0, 0))
    ) {

        throw new Error(
            "Bộ giải hiện chỉ hỗ trợ chia cho hằng số khác 0."
        );

    }

    const divisor = getCoefficient(b, 0, 0);

    if (isZero(divisor)) {

        throw new Error(
            "Không thể chia cho 0."
        );

    }

    const result = new Map();

    for (const [key, value] of a.entries()) {

        result.set(
            key,
            value / divisor
        );

    }

    return cleanPolynomial(result);

}


function powerPolynomial(poly, exponent) {

    if (
        !Number.isInteger(exponent) ||
        exponent < 0 ||
        exponent > CONFIG.MAX_DEGREE
    ) {

        throw new Error(
            "Số mũ phải là số nguyên từ 0 đến 2."
        );

    }

    if (exponent === 0) {
        return createPolynomial(1);
    }

    if (exponent === 1) {
        return clonePolynomial(poly);
    }

    return multiplyPolynomial(poly, poly);

}


function negatePolynomial(poly) {

    const result = new Map();

    for (const [key, value] of poly.entries()) {

        result.set(key, -value);

    }

    return cleanPolynomial(result);

}


/* =====================================================
   4. TOKENIZER
===================================================== */

function tokenize(expression) {

    let text = cleanText(expression);

    if (!text) {

        throw new Error(
            "Biểu thức đang trống."
        );

    }

    /*
       Hỗ trợ dấu phẩy thập phân trong số:
       1,5 -> 1.5

       Dấu phẩy phân cách tọa độ không được
       dùng trong cùng một biểu thức.
    */

    text = text.replace(
        /(\d),(\d)/g,
        "$1.$2"
    );

    const tokens = [];

    let index = 0;

    while (index < text.length) {

        const char = text[index];

        if (/\s/.test(char)) {

            index++;

            continue;

        }

        const numberMatch = text
            .slice(index)
            .match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);

        if (numberMatch) {

            const value = Number(numberMatch[0]);

            if (!Number.isFinite(value)) {

                throw new Error(
                    "Số không hợp lệ."
                );

            }

            tokens.push({

                type: "number",

                value

            });

            index += numberMatch[0].length;

            continue;

        }

        const identifierMatch = text
            .slice(index)
            .match(/^[a-zA-Z_][a-zA-Z0-9_]*/);

        if (identifierMatch) {

            const name = identifierMatch[0].toLowerCase();

            tokens.push({

                type: "identifier",

                value: name

            });

            index += identifierMatch[0].length;

            continue;

        }

        if ("+-*/^()".includes(char)) {

            tokens.push({

                type: "operator",

                value: char

            });

            index++;

            continue;

        }

        throw new Error(
            `Ký tự không được hỗ trợ: ${char}`
        );

    }

    if (tokens.length > CONFIG.MAX_TOKENS) {

        throw new Error(
            "Biểu thức có quá nhiều thành phần."
        );

    }

    /*
       Thêm phép nhân ngầm:
       2x -> 2*x
       2(x+1) -> 2*(x+1)
       (x+1)(x-1) -> (x+1)*(x-1)
    */

    const expanded = [];

    for (let i = 0; i < tokens.length; i++) {

        const current = tokens[i];

        const previous = expanded[
            expanded.length - 1
        ];

        if (previous) {

            const previousEndsValue =

                previous.type === "number" ||

                (
                    previous.type === "identifier" &&
                    ["x", "y"].includes(previous.value)
                ) ||

                previous.value === ")";

            const currentStartsValue =

                current.type === "number" ||

                current.type === "identifier" ||

                current.value === "(";

            if (
                previousEndsValue &&
                currentStartsValue
            ) {

                expanded.push({

                    type: "operator",

                    value: "*"

                });

            }

        }

        expanded.push(current);

    }

    return expanded;

}


/* =====================================================
   5. RECURSIVE DESCENT PARSER

   Grammar:
   expression = term ((+|-) term)*
   term       = unary ((*|/) unary)*
   unary      = (+|-) unary | power
   power      = primary (^ unary)?
   primary    = number | variable | sqrt(...) | (...)
===================================================== */

function parseMathExpression(expression) {

    const tokens = tokenize(expression);

    let position = 0;

    function peek() {

        return tokens[position] || null;

    }


    function consume(value) {

        const token = peek();

        if (!token || token.value !== value) {

            throw new Error(
                `Thiếu hoặc sai ký hiệu: ${value}`
            );

        }

        position++;

        return token;

    }


    function parsePrimary() {

        const token = peek();

        if (!token) {

            throw new Error(
                "Biểu thức chưa hoàn chỉnh."
            );

        }

        if (token.type === "number") {

            position++;

            return createPolynomial(
                token.value
            );

        }

        if (token.type === "identifier") {

            position++;

            if (
                token.value === "x" ||
                token.value === "y"
            ) {

                return createVariable(
                    token.value
                );

            }

            if (token.value === "sqrt") {

                consume("(");

                const inside = parseExpression();

                consume(")");

                if (
                    inside.size === 0
                ) {

                    return createPolynomial(0);

                }

                if (
                    inside.size !== 1 ||
                    !inside.has(keyOf(0, 0))
                ) {

                    throw new Error(
                        "Căn bậc hai hiện chỉ hỗ trợ hằng số."
                    );

                }

                const value = getCoefficient(
                    inside,
                    0,
                    0
                );

                if (value < 0) {

                    throw new Error(
                        "Không hỗ trợ căn bậc hai của số âm trong tập số thực."
                    );

                }

                return createPolynomial(
                    Math.sqrt(value)
                );

            }

            throw new Error(
                `Tên hàm hoặc biến không được hỗ trợ: ${token.value}`
            );

        }

        if (token.value === "(") {

            position++;

            const result = parseExpression();

            consume(")");

            return result;

        }

        throw new Error(
            `Không thể phân tích thành phần: ${token.value}`
        );

    }


    function parsePower() {

        let left = parsePrimary();

        if (
            peek() &&
            peek().value === "^"
        ) {

            position++;

            const exponentPoly = parseUnary();

            if (
                exponentPoly.size !== 1 ||
                !exponentPoly.has(keyOf(0, 0))
            ) {

                throw new Error(
                    "Số mũ phải là hằng số."
                );

            }

            const exponent = getCoefficient(
                exponentPoly,
                0,
                0
            );

            left = powerPolynomial(
                left,
                exponent
            );

        }

        return left;

    }


    function parseUnary() {

        const token = peek();

        if (token && token.value === "+") {

            position++;

            return parseUnary();

        }

        if (token && token.value === "-") {

            position++;

            return negatePolynomial(
                parseUnary()
            );

        }

        return parsePower();

    }


    function parseTerm() {

        let left = parseUnary();

        while (peek()) {

            const operator = peek().value;

            if (
                operator !== "*" &&
                operator !== "/"
            ) {
                break;
            }

            position++;

            const right = parseUnary();

            left = operator === "*"

                ? multiplyPolynomial(left, right)

                : dividePolynomial(left, right);

        }

        return left;

    }


    function parseExpression() {

        let left = parseTerm();

        while (peek()) {

            const operator = peek().value;

            if (
                operator !== "+" &&
                operator !== "-"
            ) {
                break;
            }

            position++;

            const right = parseTerm();

            left = operator === "+"

                ? addPolynomial(left, right)

                : subtractPolynomial(left, right);

        }

        return left;

    }


    const result = parseExpression();

    if (position !== tokens.length) {

        throw new Error(
            `Biểu thức còn ký hiệu chưa xử lý: ${tokens[position].value}`
        );

    }

    return cleanPolynomial(result);

}


/* =====================================================
   6. POLYNOMIAL FORMATTING
===================================================== */

function formatPolynomial(poly) {

    const terms = Array.from(poly.entries())

        .map(([key, coefficient]) => {

            const [x, y] = key
                .split(",")
                .map(Number);

            return {

                coefficient,

                x,

                y,

                degree: x + y

            };

        })

        .sort((a, b) => {

            if (a.degree !== b.degree) {
                return b.degree - a.degree;
            }

            if (a.x !== b.x) {
                return b.x - a.x;
            }

            return b.y - a.y;

        });

    if (!terms.length) {
        return "0";
    }

    const output = [];

    for (const term of terms) {

        const coefficient = term.coefficient;

        const negative = coefficient < 0;

        const absolute = Math.abs(coefficient);

        let variablePart = "";

        if (term.x > 0) {

            variablePart += term.x === 1
                ? "x"
                : `x^${term.x}`;

        }

        if (term.y > 0) {

            variablePart += term.y === 1
                ? "y"
                : `y^${term.y}`;

        }

        const coefficientPart =

            variablePart && isZero(absolute - 1)

                ? ""

                : formatNumber(absolute);

        const body =
            coefficientPart + variablePart;

        if (!output.length) {

            output.push(
                negative ? `-${body}` : body
            );

        } else {

            output.push(
                negative
                    ? ` - ${body}`
                    : ` + ${body}`
            );

        }

    }

    return output.join("");

}


/* =====================================================
   7. EQUATION PARSER
===================================================== */

function parseEquation(equation) {

    const text = cleanText(equation);

    const parts = text.split("=");

    if (parts.length !== 2) {

        throw new Error(
            "Phương trình phải có đúng một dấu bằng."
        );

    }

    const left = parseMathExpression(parts[0]);

    const right = parseMathExpression(parts[1]);

    return subtractPolynomial(
        left,
        right
    );

}


/* =====================================================
   8. SINGLE VARIABLE EXTRACTION
===================================================== */

function extractSingleVariable(poly) {

    const variables = polynomialVariables(poly);

    if (variables.length > 1) {

        throw new Error(
            "Phương trình có nhiều hơn một biến."
        );

    }

    const variable = variables[0] || "x";

    if (variable === "x") {

        return {

            variable,

            a: getCoefficient(poly, 1, 0),

            b: getCoefficient(poly, 0, 0),

            c: getCoefficient(poly, 2, 0)

        };

    }

    return {

        variable,

        a: getCoefficient(poly, 0, 1),

        b: getCoefficient(poly, 0, 0),

        c: getCoefficient(poly, 0, 2)

    };

}


/* =====================================================
   9. VERIFY SINGLE VARIABLE
===================================================== */

function evaluateSingleVariable(
    poly,
    variable,
    value
) {

    let result = 0;

    for (const [key, coefficient] of poly.entries()) {

        const [x, y] = key
            .split(",")
            .map(Number);

        const exponent =
            variable === "x" ? x : y;

        result += coefficient *
            Math.pow(value, exponent);

    }

    return result;

}


function verifySingleVariable(
    equation,
    solution
) {

    try {

        const poly = parseEquation(equation);

        const variable =
            extractSingleVariable(poly).variable;

        const residual = evaluateSingleVariable(
            poly,
            variable,
            solution
        );

        return {

            verified: Math.abs(residual) < 1e-7,

            residual,

            message:
                Math.abs(residual) < 1e-7
                    ? "Nghiệm thỏa mãn phương trình."
                    : "Nghiệm không thỏa mãn phương trình."

        };

    } catch (error) {

        return {

            verified: false,

            error: error.message

        };

    }

}


/* =====================================================
   10. LINEAR EQUATION
===================================================== */

function solveLinearEquation(equation) {

    const poly = parseEquation(equation);

    const data = extractSingleVariable(poly);

    const { variable, a, b, c } = data;

    if (!isZero(c)) {

        throw new Error(
            "Phương trình vượt quá bậc nhất."
        );

    }

    if (isZero(a)) {

        if (isZero(b)) {

            return {

                success: false,

                type: "identity",

                classification: "infinite_solutions",

                answer: "Phương trình có vô số nghiệm.",

                solutions: null

            };

        }

        return {

            success: false,

            type: "contradiction",

            classification: "no_solution",

            answer: "Phương trình vô nghiệm.",

            solutions: []

        };

    }

    const solution = cleanNumber(-b / a);

    const verification = verifySingleVariable(
        equation,
        solution
    );

    return {

        success: verification.verified,

        type: "linear",

        variable,

        equation,

        answer:
            `${variable} = ${formatNumber(solution)}`,

        solutions: [solution],

        explanation: [

            `Chuyển các hạng tử về một vế: ${formatPolynomial(poly)} = 0.`,

            `Cô lập biến ${variable}.`,

            `Tính nghiệm: ${variable} = ${formatNumber(solution)}.`

        ],

        verification

    };

}


/* =====================================================
   11. QUADRATIC EQUATION
===================================================== */

function solveQuadraticEquation(equation) {

    const poly = parseEquation(equation);

    const data = extractSingleVariable(poly);

    const {
        variable,
        a,
        b,
        c
    } = data;

    if (isZero(a)) {

        return solveLinearEquation(equation);

    }

    const discriminant =
        b * b - 4 * a * c;

    const explanation = [

        `Xác định hệ số: a = ${formatNumber(a)}, b = ${formatNumber(b)}, c = ${formatNumber(c)}.`,

        `Tính biệt thức: Δ = b² - 4ac = ${formatNumber(discriminant)}.`

    ];

    if (discriminant < -CONFIG.EPSILON) {

        return {

            success: true,

            type: "quadratic",

            classification: "no_real_solution",

            variable,

            equation,

            discriminant,

            answer:
                "Phương trình vô nghiệm trong tập số thực.",

            solutions: [],

            explanation,

            verification: {

                verified: true,

                message:
                    "Biệt thức âm nên phương trình không có nghiệm thực."

            }

        };

    }

    if (isZero(discriminant)) {

        const root = cleanNumber(
            -b / (2 * a)
        );

        const verification = verifySingleVariable(
            equation,
            root
        );

        return {

            success: verification.verified,

            type: "quadratic",

            classification: "double_root",

            variable,

            equation,

            discriminant: 0,

            answer:
                `${variable} = ${formatNumber(root)}`,

            solutions: [root],

            explanation: [

                ...explanation,

                `Nghiệm kép: ${variable} = -b/(2a) = ${formatNumber(root)}.`

            ],

            verification

        };

    }

    const sqrtDelta = Math.sqrt(
        discriminant
    );

    const root1 = cleanNumber(
        (-b + sqrtDelta) / (2 * a)
    );

    const root2 = cleanNumber(
        (-b - sqrtDelta) / (2 * a)
    );

    const verification1 = verifySingleVariable(
        equation,
        root1
    );

    const verification2 = verifySingleVariable(
        equation,
        root2
    );

    return {

        success:
            verification1.verified &&
            verification2.verified,

        type: "quadratic",

        classification: "two_real_roots",

        variable,

        equation,

        discriminant,

        answer:
            `${variable}₁ = ${formatNumber(root1)}, ${variable}₂ = ${formatNumber(root2)}`,

        solutions: [root1, root2],

        explanation: [

            ...explanation,

            `Nghiệm thứ nhất: ${variable}₁ = ${formatNumber(root1)}.`,

            `Nghiệm thứ hai: ${variable}₂ = ${formatNumber(root2)}.`

        ],

        verification: {

            verified:
                verification1.verified &&
                verification2.verified,

            roots: [

                verification1,

                verification2

            ]

        }

    };

}


/* =====================================================
   12. LINEAR SYSTEM
===================================================== */

function parseLinearSystem(equations) {

    if (
        !Array.isArray(equations) ||
        equations.length !== 2
    ) {

        throw new Error(
            "Bộ giải hệ hiện hỗ trợ đúng hai phương trình."
        );

    }

    const parsed = equations.map(parseEquation);

    const variables = new Set();

    for (const poly of parsed) {

        for (const variable of polynomialVariables(poly)) {

            variables.add(variable);

        }

    }

    const names = [...variables];

    if (names.length > 2) {

        throw new Error(
            "Hệ có quá hai biến."
        );

    }

    if (!names.length) {

        return {

            variables: ["x", "y"],

            equations: parsed

        };

    }

    if (names.length === 1) {

        names.push(
            names[0] === "x" ? "y" : "x"
        );

    }

    return {

        variables: names,

        equations: parsed

    };

}


function getLinearCoefficients(poly, variables) {

    const [v1, v2] = variables;

    const a = v1 === "x"
        ? getCoefficient(poly, 1, 0)
        : getCoefficient(poly, 0, 1);

    const b = v2 === "x"
        ? getCoefficient(poly, 1, 0)
        : getCoefficient(poly, 0, 1);

    const constant = getCoefficient(
        poly,
        0,
        0
    );

    if (polynomialDegree(poly) > 1) {

        throw new Error(
            "Hệ chỉ hỗ trợ phương trình bậc nhất."
        );

    }

    return {

        a,

        b,

        c: -constant

    };

}


function solveLinearSystem(equations) {

    const parsed = parseLinearSystem(
        equations
    );

    const variables = parsed.variables;

    const first = getLinearCoefficients(
        parsed.equations[0],
        variables
    );

    const second = getLinearCoefficients(
        parsed.equations[1],
        variables
    );

    const D =
        first.a * second.b -
        second.a * first.b;

    const Dx =
        first.c * second.b -
        second.c * first.b;

    const Dy =
        first.a * second.c -
        second.a * first.c;

    if (isZero(D)) {

        const consistentX =
            isZero(Dx);

        const consistentY =
            isZero(Dy);

        if (
            consistentX &&
            consistentY
        ) {

            return {

                success: true,

                type: "linear_system",

                classification: "infinite_solutions",

                answer:
                    "Hệ có vô số nghiệm hoặc hai phương trình phụ thuộc tuyến tính.",

                solutions: null,

                verification: {

                    verified: true,

                    message:
                        "Các phương trình phụ thuộc tuyến tính."

                }

            };

        }

        return {

            success: true,

            type: "linear_system",

            classification: "no_solution",

            answer: "Hệ phương trình vô nghiệm.",

            solutions: [],

            verification: {

                verified: true,

                message:
                    "Định thức chính bằng 0 nhưng hệ không tương thích."

            }

        };

    }

    const x = cleanNumber(Dx / D);

    const y = cleanNumber(Dy / D);

    const verification = verifySystem(
        equations,
        x,
        y,
        variables
    );

    return {

        success: verification.verified,

        type: "linear_system",

        classification: "unique_solution",

        variables,

        equations,

        determinants: {

            D,

            Dx,

            Dy

        },

        answer:
            `${variables[0]} = ${formatNumber(x)}, ${variables[1]} = ${formatNumber(y)}`,

        solutions: {

            [variables[0]]: x,

            [variables[1]]: y

        },

        explanation: [

            `Tính định thức D = ${formatNumber(D)}.`,

            `Tính D1 = ${formatNumber(Dx)}.`,

            `Tính D2 = ${formatNumber(Dy)}.`,

            `Áp dụng quy tắc Cramer.`

        ],

        verification

    };

}


/* =====================================================
   13. VERIFY SYSTEM
===================================================== */

function verifySystem(
    equations,
    x,
    y,
    variables = ["x", "y"]
) {

    try {

        const results = equations.map(equation => {

            const poly = parseEquation(equation);

            let residual = 0;

            for (const [key, coefficient] of poly.entries()) {

                const [px, py] = key
                    .split(",")
                    .map(Number);

                const value1 =
                    variables[0] === "x" ? x : y;

                const value2 =
                    variables[1] === "x" ? x : y;

                residual += coefficient *

                    Math.pow(value1, px) *

                    Math.pow(value2, py);

            }

            return {

                residual,

                verified:
                    Math.abs(residual) < 1e-7

            };

        });

        return {

            verified: results.every(
                item => item.verified
            ),

            equations: results

        };

    } catch (error) {

        return {

            verified: false,

            error: error.message

        };

    }

}


/* =====================================================
   14. EXPRESSION SOLVER
===================================================== */

function solveExpression(expression) {

    const polynomial = parseMathExpression(
        expression
    );

    const answer = formatPolynomial(
        polynomial
    );

    return {

        success: true,

        type: "expression",

        answer,

        polynomial: Object.fromEntries(
            polynomial
        ),

        explanation: [

            "Phân tích biểu thức thành các hạng tử.",

            "Thực hiện phép toán theo thứ tự ưu tiên.",

            `Biểu thức thu gọn: ${answer}.`

        ],

        verification: {

            verified: true,

            message:
                "Biểu thức đã được chuẩn hóa theo cấu trúc đa thức."

        }

    };

}


/* =====================================================
   15. MAIN SOLVER
===================================================== */

function solveMathQuestion(
    question,
    options = {}
) {

    try {

        const text = cleanText(question);

        if (!text) {

            return createError(
                "Đề toán không được để trống."
            );

        }

        const equations = text

            .split(";")

            .map(item => item.trim())

            .filter(Boolean);

        const equationCount = equations.filter(
            item => item.includes("=")
        ).length;

        let result;

        if (
            equations.length === 2 &&
            equationCount === 2
        ) {

            result = solveLinearSystem(
                equations
            );

        } else if (
            equations.length === 1 &&
            equationCount === 1
        ) {

            const poly = parseEquation(
                equations[0]
            );

            const degree = polynomialDegree(
                poly
            );

            if (degree <= 1) {

                result = solveLinearEquation(
                    equations[0]
                );

            } else if (degree === 2) {

                result = solveQuadraticEquation(
                    equations[0]
                );

            } else {

                throw new Error(
                    "Chưa hỗ trợ phương trình có bậc lớn hơn 2."
                );

            }

        } else if (
            equations.length === 1
        ) {

            result = solveExpression(
                equations[0]
            );

        } else {

            throw new Error(
                "Định dạng yêu cầu không được hỗ trợ."
            );

        }

        return {

            ...result,

            version: VERSION,

            solver: "AI UNIVERSE MATH SOLVER",

            category:
                options.category || "general",

            processedAt:
                new Date().toISOString()

        };

    } catch (error) {

        return createError(
            error.message
        );

    }

}


/* =====================================================
   16. REGISTER WITH MATH CORE
===================================================== */

function registerWithMathCore(mathCore) {

    if (
        !mathCore ||
        typeof mathCore.registerSolver !== "function"
    ) {

        throw new Error(
            "Math Core không hợp lệ."
        );

    }

    return mathCore.registerSolver(

        "math_solver_2",

        async function(payload = {}) {

            const question =
                typeof payload === "string"

                    ? payload

                    : payload.question;

            const options =
                typeof payload === "object" &&
                payload !== null

                    ? payload.options || {}

                    : {};

            return solveMathQuestion(
                question,
                options
            );

        },

        {

            categories: [

                "general",

                "algebra"

            ],

            description:
                "Offline polynomial parser, linear and quadratic equations, and 2-variable linear systems."

        }

    );

}


/* =====================================================
   17. STATUS
===================================================== */

function getSolverStatus() {

    return {

        name: "AI UNIVERSE MATH SOLVER",

        version: VERSION,

        status: "online",

        capabilities: [

            "polynomial_parsing",

            "implicit_multiplication",

            "addition",

            "subtraction",

            "multiplication",

            "constant_division",

            "integer_power",

            "constant_square_root",

            "linear_equation",

            "quadratic_equation",

            "two_variable_linear_system",

            "expression_simplification",

            "solution_verification"

        ],

        limitations: [

            "Chỉ hỗ trợ đa thức hai biến x và y đến bậc tổng 2.",

            "Chưa giải phương trình bậc ba trở lên.",

            "Chưa giải bất phương trình.",

            "Chưa hỗ trợ phương trình lượng giác.",

            "Chưa có đạo hàm và tích phân ký hiệu.",

            "Chưa hỗ trợ hệ phương trình phi tuyến.",

            "Chưa có hệ thống đại số máy tính CAS đầy đủ."

        ]

    };

}


/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {

    VERSION,

    CONFIG,

    solveMathQuestion,

    parseMathExpression,

    parseEquation,

    solveLinearEquation,

    solveQuadraticEquation,

    solveLinearSystem,

    verifySingleVariable,

    verifySystem,

    formatPolynomial,

    registerWithMathCore,

    getSolverStatus

};