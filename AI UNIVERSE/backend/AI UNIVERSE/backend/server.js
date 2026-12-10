"use strict";

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

const superCore = require("./superCore");
const memory = require("./memory");

const app = express();

const PORT = process.env.PORT || 3000;

/* =====================================================
   1. MIDDLEWARE
===================================================== */

app.use(helmet({
    contentSecurityPolicy: false
}));

app.use(cors());

app.use(express.json({
    limit: "10mb"
}));

app.use(express.static(
    path.join(__dirname, "../public")
));

/* =====================================================
   2. SYSTEM STATUS
===================================================== */

app.get("/api/status", (req, res) => {
    try {
        res.json({
            success: true,
            core: superCore.getCoreStatus(),
            statistics: superCore.getStatistics(),
            health: superCore.getSystemHealth()
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/* =====================================================
   3. MODULE STATUS
===================================================== */

app.get("/api/modules", (req, res) => {
    res.json({
        success: true,
        modules: superCore.listModules(),
        advanced: superCore.getAdvancedModules()
    });
});

/* =====================================================
   4. CREATE CONVERSATION
===================================================== */

app.post("/api/conversations", (req, res) => {
    try {
        const conversationId = memory.createConversation();

        res.json({
            success: true,
            conversationId
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/* =====================================================
   5. GET CONVERSATION HISTORY
===================================================== */

app.get("/api/conversations/:id", (req, res) => {
    const conversation = memory.getConversation(
        req.params.id
    );

    if (!conversation) {
        return res.status(404).json({
            success: false,
            error: "Không tìm thấy cuộc trò chuyện."
        });
    }

    res.json({
        success: true,
        conversation
    });
});

/* =====================================================
   6. DELETE CONVERSATION
===================================================== */

app.delete("/api/conversations/:id", (req, res) => {
    const deleted = memory.deleteConversation(
        req.params.id
    );

    if (!deleted) {
        return res.status(404).json({
            success: false,
            error: "Không tìm thấy cuộc trò chuyện."
        });
    }

    res.json({
        success: true,
        message: "Đã xóa cuộc trò chuyện."
    });
});

/* =====================================================
   7. CHAT API
===================================================== */

app.post("/api/chat", async (req, res) => {
    try {
        const {
            message,
            mode,
            conversationId
        } = req.body || {};

        if (
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                success: false,
                error: "Tin nhắn không được để trống."
            });
        }

        if (message.length > 12000) {
            return res.status(400).json({
                success: false,
                error: "Tin nhắn vượt quá giới hạn."
            });
        }

        const result = await superCore.processRequest({
            message: message.trim(),
            mode: mode || "auto",
            conversationId: conversationId || null
        });

        res.json({
            success: true,

            // Giữ dữ liệu phản hồi chính để hạn chế
            // làm thay đổi cấu trúc frontend cũ.
            data: result.result,

            // Thông tin điều phối bổ sung.
            meta: {
                requestId: result.requestId,
                conversationId: result.conversationId,
                mode: result.mode,
                analysis: result.analysis,
                reasoningPlan: result.reasoningPlan,
                knowledgeResults: result.knowledgeResults,
                processingTime: result.processingTime,
                timestamp: result.timestamp
            }
        });

    } catch (error) {
        console.error("SUPER CORE ERROR:", error);

        res.status(500).json({
            success: false,
            error: "Đã xảy ra lỗi khi xử lý yêu cầu."
        });
    }
});

/* =====================================================
   8. CORE LOGS
===================================================== */

app.get("/api/core/logs", (req, res) => {
    res.json({
        success: true,
        logs: superCore.getLogs(
            Number(req.query.limit) || 100
        )
    });
});

/* =====================================================
   9. CORE ERRORS
===================================================== */

app.get("/api/core/errors", (req, res) => {
    res.json({
        success: true,
        errors: superCore.getErrors(
            Number(req.query.limit) || 100
        )
    });
});

/* =====================================================
   10. START SERVER
===================================================== */

async function startServer() {
    try {
        console.log("--------------------------------");
        console.log("       AI UNIVERSE SERVER");
        console.log("--------------------------------");

        console.log("Initializing SUPER AI CORE...");

        const initialization = await superCore.initialize();

        console.log("--------------------------------");
        console.log("SUPER AI CORE:", initialization.status);
        console.log(
            "Modules loaded:",
            initialization.loading.successful
        );
        console.log(
            "Modules failed:",
            initialization.loading.failed
        );
        console.log(
            "Storage:",
            initialization.storageInitialized
                ? "ONLINE"
                : "NOT INITIALIZED"
        );

        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log(
                `Server: http://localhost:${PORT}`
            );
            console.log("SUPER AI CORE: ONLINE");
            console.log("Memory System: LOADED");
            console.log("Advanced Modules: LOADED");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error(
            "SERVER INITIALIZATION ERROR:",
            error
        );

        process.exitCode = 1;
    }
}

startServer();