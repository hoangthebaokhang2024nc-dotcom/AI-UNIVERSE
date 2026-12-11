"use strict";

/* =====================================================
   AI UNIVERSE
   UNIFIED ANSWER ENGINE
   Version 1.0.0

   Bộ xử lý câu trả lời ngoại tuyến.
   Không sử dụng eval().
===================================================== */


/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    NAME: "UNIFIED ANSWER ENGINE",
    VERSION: "1.0.0",
    MAX_INPUT_LENGTH: 500,
    MAX_TOKENS: 200,
    MAX_DECIMALS: 12
};


/* =====================================================
   2. CHUẨN HÓA BIỂU THỨC
===================================================== */

function normalizeExpression(input) {

    return String(input)

        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/[−–]/g, "-")
        .replace(/,/g, ".")

        .replace(/sqrt/gi, "√")

        .trim();
}


/* =====================================================
   3. TÁCH BIỂU THỨC TOÁN HỌC
===================================================== */

function extractExpression(message) {

    let input = normalizeExpression(message);

    const start = input.search(/[0-9√.]/);

    if (start === -1) {
        return null;
    }

    input = input.slice(start);

    let result = "";

    for (const char of input) {

        if (/[0-9.+\-*/^()√\s]/.test(char)) {

            result += char;

        } else {

            break;

        }

    }

    result = result.trim();

    while (/[+\-*/^.]$/.test(result)) {

        result = result.slice(0, -1).trim();

    }

    if (!result) {
        return null;
    }

    return result;
}


/* =====================================================
   4. TOKENIZER
===================================================== */

function tokenize(expression) {

    const tokens = [];

    let index = 0;

    while (index < expression.length) {

        const char = expression[index];

        if (/\s/.test(char)) {

            index++;

            continue;

        }

        if (/[0-9.]/.test(char)) {

            let number = "";

            let dots = 0;

            while (
                index < expression.length &&
                /[0-9.]/.test(expression[index])
            ) {

                if (expression[index] === ".") {
                    dots++;
                }

                number += expression[index];

                index++;

            }

            if (dots > 1 || number === ".") {

                throw new Error("Số không hợp lệ.");

            }

            const value = Number(number);

            if (!Number.isFinite(value)) {

                throw new Error("Giá trị số không hợp lệ.");

            }

            tokens.push({
                type: "number",
                value
            });

            continue;

        }

        if ("+-*/^()√".includes(char)) {

            tokens.push({
                type: "operator",
                value: char
            });

            index++;

            continue;

        }

        throw new Error("Biểu thức chứa ký tự không hợp lệ.");

    }

    if (tokens.length > CONFIG.MAX_TOKENS) {

        throw new Error("Biểu thức quá dài.");

    }

    return tokens;
}


/* =====================================================
   5. PARSER
===================================================== */

function createParser(tokens) {

    let position = 0;

    function current() {
        return tokens[position];
    }

    function consume() {

        const token = current();

        position++;

        return token;

    }


    /* -------------------------------------------------
       PRIMARY
    ------------------------------------------------- */

    function parsePrimary() {

        const token = current();

        if (!token) {

            throw new Error("Thiếu dữ liệu.");

        }

        if (
            token.type === "number"
        ) {

            consume();

            return token.value;

        }

        if (token.value === "(") {

            consume();

            const value = parseAddition();

            if (
                !current() ||
                current().value !== ")"
            ) {

                throw new Error("Thiếu dấu đóng ngoặc.");

            }

            consume();

            return value;

        }

        if (token.value === "√") {

            consume();

            let value;

            if (
                current() &&
                current().value === "("
            ) {

                consume();

                value = parseAddition();

                if (
                    !current() ||
                    current().value !== ")"
                ) {

                    throw new Error("Căn thức thiếu dấu ngoặc.");

                }

                consume();

            } else {

                value = parsePrimary();

            }

            if (value < 0) {

                throw new Error(
                    "Không thể tính căn bậc hai số âm trong phạm vi số thực."
                );

            }

            return Math.sqrt(value);

        }

        throw new Error("Không thể phân tích biểu thức.");
    }


    /* -------------------------------------------------
       LŨY THỪA
    ------------------------------------------------- */

    function parsePower() {

        let left = parsePrimary();

        if (
            current() &&
            current().value === "^"
        ) {

            consume();

            const right = parseUnary();

            left = Math.pow(left, right);

        }

        return left;
    }


    /* -------------------------------------------------
       DẤU ÂM / DƯƠNG
    ------------------------------------------------- */

    function parseUnary() {

        if (
            current() &&
            current().value === "+"
        ) {

            consume();

            return parseUnary();

        }

        if (
            current() &&
            current().value === "-"
        ) {

            consume();

            return -parseUnary();

        }

        return parsePower();
    }


    /* -------------------------------------------------
       NHÂN / CHIA
    ------------------------------------------------- */

    function parseMultiplication() {

        let value = parseUnary();

        while (
            current() &&
            ["*", "/"].includes(current().value)
        ) {

            const operator = consume().value;

            const right = parseUnary();

            if (
                operator === "/" &&
                right === 0
            ) {

                throw new Error("Không thể chia cho 0.");

            }

            if (operator === "*") {

                value *= right;

            } else {

                value /= right;

            }

        }

        return value;
    }


    /* -------------------------------------------------
       CỘNG / TRỪ
    ------------------------------------------------- */

    function parseAddition() {

        let value = parseMultiplication();

        while (
            current() &&
            ["+", "-"].includes(current().value)
        ) {

            const operator = consume().value;

            const right = parseMultiplication();

            if (operator === "+") {

                value += right;

            } else {

                value -= right;

            }

        }

        return value;
    }


    return {

        parse() {

            const result = parseAddition();

            if (position !== tokens.length) {

                throw new Error(
                    "Biểu thức còn dữ liệu chưa được xử lý."
                );

            }

            if (!Number.isFinite(result)) {

                throw new Error(
                    "Kết quả vượt quá phạm vi tính toán."
                );

            }

            return result;

        }

    };

}


/* =====================================================
   6. ĐỊNH DẠNG KẾT QUẢ
===================================================== */

function formatNumber(value) {

    if (
        Math.abs(value - Math.round(value)) < 1e-10
    ) {

        return String(Math.round(value));

    }

    return Number(
        value.toFixed(CONFIG.MAX_DECIMALS)
    ).toString();

}


/* =====================================================
   7. GIẢI PHÉP TÍNH
===================================================== */

function solveArithmetic(message) {

    if (typeof message !== "string") {

        return {
            success: false,
            error: "Dữ liệu không hợp lệ."
        };

    }

    if (
        message.length > CONFIG.MAX_INPUT_LENGTH
    ) {

        return {
            success: false,
            error: "Câu hỏi quá dài."
        };

    }

    const expression = extractExpression(message);

    if (!expression) {

        return {
            success: false,
            error: "Không tìm thấy biểu thức toán học."
        };

    }

    try {

        const tokens = tokenize(expression);

        const parser = createParser(tokens);

        const value = parser.parse();

        return {

            success: true,

            expression,

            value,

            formattedValue: formatNumber(value),

            explanation:
                `${expression} = ${formatNumber(value)}`

        };

    } catch (error) {

        return {

            success: false,

            error: error.message

        };

    }

}


/* =====================================================
   8. TẠO CÂU TRẢ LỜI
===================================================== */

function generateAnswer(message) {

    const result = solveArithmetic(message);

    if (!result.success) {

        return {

            success: false,

            type: "unsupported",

            answer: null,

            error: result.error

        };

    }

    return {

        success: true,

        type: "arithmetic",

        answer:
            `Đáp án: ${result.formattedValue}`,

        details:
            `Cách tính: ${result.explanation}`,

        result

    };

}


/* =====================================================
   9. TRẠNG THÁI
===================================================== */

function getAnswerEngineStatus() {

    return {

        name: CONFIG.NAME,

        version: CONFIG.VERSION,

        status: "online",

        capabilities: [

            "Addition",

            "Subtraction",

            "Multiplication",

            "Division",

            "Power",

            "Parentheses",

            "Square root",

            "Decimal calculation"

        ],

        externalModelConnected: false

    };

}


/* =====================================================
   10. EXPORT
===================================================== */

module.exports = {

    CONFIG,

    normalizeExpression,

    extractExpression,

    tokenize,

    solveArithmetic,

    generateAnswer,

    getAnswerEngineStatus

};