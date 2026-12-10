"use strict";

/* =====================================================
   AI UNIVERSE
   STORAGE MANAGER
   Version: 1.0.0

   Quản lý lưu trữ dữ liệu lâu dài bằng JSON.
===================================================== */

const fs = require("fs");
const path = require("path");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    DATA_DIRECTORY: path.join(__dirname, "data"),
    BACKUP_DIRECTORY: path.join(__dirname, "data", "backups"),

    MAX_FILE_SIZE: 20 * 1024 * 1024,
    MAX_COLLECTIONS: 200,
    MAX_BACKUPS: 50,

    FILE_EXTENSION: ".json"
};

/* =====================================================
   2. TRẠNG THÁI
===================================================== */

const storageStats = {
    reads: 0,
    writes: 0,
    deletes: 0,
    backups: 0,
    restores: 0,
    errors: 0
};

const storageLogs = [];

/* =====================================================
   3. TIỆN ÍCH
===================================================== */

function createId(prefix = "storage") {
    return `${prefix}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function clone(data) {
    return JSON.parse(JSON.stringify(data));
}

function addLog(action, details = {}) {
    storageLogs.unshift({
        id: createId("log"),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    });

    if (storageLogs.length > 2000) {
        storageLogs.pop();
    }
}

function validateCollection(name) {
    if (typeof name !== "string" || !name.trim()) {
        throw new Error("Tên collection không hợp lệ.");
    }

    name = name.trim();

    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        throw new Error("Tên collection chứa ký tự không được phép.");
    }

    if (name.length > 100) {
        throw new Error("Tên collection quá dài.");
    }

    return name;
}

function ensureDirectories() {
    fs.mkdirSync(CONFIG.DATA_DIRECTORY, {
        recursive: true
    });

    fs.mkdirSync(CONFIG.BACKUP_DIRECTORY, {
        recursive: true
    });
}

function getCollectionPath(name) {
    name = validateCollection(name);

    return path.join(
        CONFIG.DATA_DIRECTORY,
        `${name}${CONFIG.FILE_EXTENSION}`
    );
}

function getBackupPath(name) {
    name = validateCollection(name);

    return path.join(
        CONFIG.BACKUP_DIRECTORY,
        `${name}${CONFIG.FILE_EXTENSION}`
    );
}

function serialize(data) {
    let output;

    try {
        output = JSON.stringify(data, null, 2);
    } catch {
        throw new Error("Dữ liệu không thể chuyển thành JSON.");
    }

    if (output === undefined) {
        throw new Error("Dữ liệu không hợp lệ.");
    }

    const size = Buffer.byteLength(output, "utf8");

    if (size > CONFIG.MAX_FILE_SIZE) {
        throw new Error("Dữ liệu vượt quá giới hạn lưu trữ.");
    }

    return output;
}

/* =====================================================
   4. GHI FILE AN TOÀN
===================================================== */

async function writeFileAtomic(filePath, content) {
    const temporaryPath = `${filePath}.${createId("tmp")}`;

    try {
        await fs.promises.writeFile(
            temporaryPath,
            content,
            {
                encoding: "utf8",
                flag: "wx"
            }
        );

        await fs.promises.rename(
            temporaryPath,
            filePath
        );
    } catch (error) {
        try {
            await fs.promises.unlink(temporaryPath);
        } catch {
            // Không có tệp tạm để xóa.
        }

        throw error;
    }
}

/* =====================================================
   5. KIỂM TRA FILE
===================================================== */

async function fileExists(filePath) {
    try {
        await fs.promises.access(filePath);
        return true;
    } catch {
        return false;
    }
}

/* =====================================================
   6. KHỞI TẠO STORAGE
===================================================== */

async function initializeStorage() {
    try {
        ensureDirectories();

        const collections = await listCollections();

        addLog("INITIALIZE", {
            collections: collections.length
        });

        return {
            success: true,
            directory: CONFIG.DATA_DIRECTORY,
            collections
        };
    } catch (error) {
        storageStats.errors++;

        addLog("INITIALIZE_ERROR", {
            message: error.message
        });

        throw error;
    }
}

/* =====================================================
   7. TẠO COLLECTION
===================================================== */

async function createCollection(name, initialData = []) {
    name = validateCollection(name);

    ensureDirectories();

    const filePath = getCollectionPath(name);

    if (await fileExists(filePath)) {
        throw new Error("Collection đã tồn tại.");
    }

    const collections = await listCollections();

    if (collections.length >= CONFIG.MAX_COLLECTIONS) {
        throw new Error("Đã đạt giới hạn collection.");
    }

    const content = serialize({
        name,
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        data: initialData
    });

    await writeFileAtomic(filePath, content);

    storageStats.writes++;

    addLog("CREATE_COLLECTION", { name });

    return {
        success: true,
        name
    };
}

/* =====================================================
   8. ĐỌC COLLECTION
===================================================== */

async function readCollection(name) {
    name = validateCollection(name);

    ensureDirectories();

    const filePath = getCollectionPath(name);

    try {
        const content = await fs.promises.readFile(
            filePath,
            "utf8"
        );

        if (
            Buffer.byteLength(content, "utf8") >
            CONFIG.MAX_FILE_SIZE
        ) {
            throw new Error("File vượt quá giới hạn.");
        }

        const parsed = JSON.parse(content);

        storageStats.reads++;

        return clone(parsed);
    } catch (error) {
        storageStats.errors++;

        addLog("READ_ERROR", {
            name,
            message: error.message
        });

        throw error;
    }
}

/* =====================================================
   9. GHI COLLECTION
===================================================== */

async function writeCollection(name, data) {
    name = validateCollection(name);

    ensureDirectories();

    const filePath = getCollectionPath(name);

    const exists = await fileExists(filePath);

    const previous = exists
        ? await readCollection(name)
        : null;

    const record = {
        name,
        version: previous
            ? previous.version + 1
            : 1,

        createdAt: previous
            ? previous.createdAt
            : new Date().toISOString(),

        updatedAt: new Date().toISOString(),

        data
    };

    const content = serialize(record);

    await writeFileAtomic(filePath, content);

    storageStats.writes++;

    addLog("WRITE_COLLECTION", {
        name,
        version: record.version
    });

    return {
        success: true,
        name,
        version: record.version,
        updatedAt: record.updatedAt
    };
}

/* =====================================================
   10. CẬP NHẬT COLLECTION
===================================================== */

async function updateCollection(name, updater) {
    if (typeof updater !== "function") {
        throw new Error("Updater phải là một function.");
    }

    const current = await readCollection(name);

    const updatedData = await updater(
        clone(current.data)
    );

    return writeCollection(name, updatedData);
}

/* =====================================================
   11. XÓA COLLECTION
===================================================== */

async function deleteCollection(name) {
    name = validateCollection(name);

    const filePath = getCollectionPath(name);

    if (!(await fileExists(filePath))) {
        return false;
    }

    await fs.promises.unlink(filePath);

    storageStats.deletes++;

    addLog("DELETE_COLLECTION", { name });

    return true;
}

/* =====================================================
   12. DANH SÁCH COLLECTION
===================================================== */

async function listCollections() {
    ensureDirectories();

    const files = await fs.promises.readdir(
        CONFIG.DATA_DIRECTORY,
        { withFileTypes: true }
    );

    return files
        .filter(file =>
            file.isFile() &&
            file.name.endsWith(CONFIG.FILE_EXTENSION)
        )
        .map(file =>
            file.name.slice(0, -CONFIG.FILE_EXTENSION.length)
        );
}

/* =====================================================
   13. SAO LƯU DỮ LIỆU
===================================================== */

async function backupCollection(name) {
    name = validateCollection(name);

    const data = await readCollection(name);

    const backupName = `${name}_${Date.now()}`;

    const backupPath = getBackupPath(backupName);

    const content = serialize({
        backupId: createId("backup"),
        originalCollection: name,
        createdAt: new Date().toISOString(),
        data
    });

    await writeFileAtomic(backupPath, content);

    storageStats.backups++;

    addLog("BACKUP_COLLECTION", {
        name,
        backupName
    });

    await cleanupOldBackups();

    return {
        success: true,
        name,
        backupName
    };
}

/* =====================================================
   14. DANH SÁCH BẢN SAO LƯU
===================================================== */

async function listBackups() {
    ensureDirectories();

    const files = await fs.promises.readdir(
        CONFIG.BACKUP_DIRECTORY,
        { withFileTypes: true }
    );

    return files
        .filter(file =>
            file.isFile() &&
            file.name.endsWith(CONFIG.FILE_EXTENSION)
        )
        .map(file =>
            file.name.slice(0, -CONFIG.FILE_EXTENSION.length)
        );
}

/* =====================================================
   15. KHÔI PHỤC BẢN SAO LƯU
===================================================== */

async function restoreBackup(backupName, targetName = null) {
    backupName = validateCollection(backupName);

    const backupPath = getBackupPath(backupName);

    if (!(await fileExists(backupPath))) {
        throw new Error("Không tìm thấy bản sao lưu.");
    }

    const content = await fs.promises.readFile(
        backupPath,
        "utf8"
    );

    const backup = JSON.parse(content);

    const destination = targetName
        ? validateCollection(targetName)
        : backup.originalCollection;

    await writeCollection(destination, backup.data.data);

    storageStats.restores++;

    addLog("RESTORE_BACKUP", {
        backupName,
        destination
    });

    return {
        success: true,
        backupName,
        restoredCollection: destination
    };
}

/* =====================================================
   16. DỌN BẢN SAO LƯU CŨ
===================================================== */

async function cleanupOldBackups() {
    ensureDirectories();

    const files = await fs.promises.readdir(
        CONFIG.BACKUP_DIRECTORY,
        { withFileTypes: true }
    );

    const backups = [];

    for (const file of files) {
        if (
            !file.isFile() ||
            !file.name.endsWith(CONFIG.FILE_EXTENSION)
        ) {
            continue;
        }

        const filePath = path.join(
            CONFIG.BACKUP_DIRECTORY,
            file.name
        );

        const stat = await fs.promises.stat(filePath);

        backups.push({
            name: file.name,
            path: filePath,
            modifiedAt: stat.mtimeMs
        });
    }

    backups.sort(
        (a, b) => b.modifiedAt - a.modifiedAt
    );

    const oldBackups = backups.slice(CONFIG.MAX_BACKUPS);

    for (const backup of oldBackups) {
        await fs.promises.unlink(backup.path);
    }

    return oldBackups.length;
}

/* =====================================================
   17. THỐNG KÊ DUNG LƯỢNG
===================================================== */

async function getStorageStats() {
    ensureDirectories();

    const collections = await listCollections();

    let totalSize = 0;

    for (const name of collections) {
        const filePath = getCollectionPath(name);

        const stat = await fs.promises.stat(filePath);

        totalSize += stat.size;
    }

    const backups = await listBackups();

    let backupSize = 0;

    for (const name of backups) {
        const filePath = getBackupPath(name);

        const stat = await fs.promises.stat(filePath);

        backupSize += stat.size;
    }

    return {
        ...storageStats,

        collections: collections.length,
        backups: backups.length,

        totalSize,
        totalSizeMB: Number(
            (totalSize / 1024 / 1024).toFixed(3)
        ),

        backupSize,
        backupSizeMB: Number(
            (backupSize / 1024 / 1024).toFixed(3)
        )
    };
}

/* =====================================================
   18. NHẬT KÝ
===================================================== */

function getLogs(limit = 100) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 100, 2000)
    );

    return storageLogs.slice(0, limit).map(clone);
}

function clearLogs() {
    storageLogs.length = 0;

    addLog("CLEAR_LOGS");

    return true;
}

/* =====================================================
   19. TRẠNG THÁI MODULE
===================================================== */

async function getStatus() {
    return {
        name: "Storage Manager",
        version: "1.0.0",
        status: "active",
        storageType: "JSON files",
        persistent: true,
        directory: CONFIG.DATA_DIRECTORY,
        stats: await getStorageStats()
    };
}

/* =====================================================
   20. EXPORT
===================================================== */

module.exports = {
    initializeStorage,

    createCollection,
    readCollection,
    writeCollection,
    updateCollection,
    deleteCollection,
    listCollections,

    backupCollection,
    listBackups,
    restoreBackup,
    cleanupOldBackups,

    getStorageStats,
    getLogs,
    clearLogs,
    getStatus
};