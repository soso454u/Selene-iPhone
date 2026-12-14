'use strict';

const { mkdir, readFile, rename, writeFile, unlink } = require('node:fs/promises');
const { dirname, join } = require('node:path');
const { randomUUID } = require('node:crypto');

// Serialized atomic writes keep the latest authoritative snapshot recoverable.
// Seat credentials are already hashes; the file still contains hidden chambers.
class JsonRoomStore {
    constructor(path) {
        this.path = path;
        this.timer = null;
        this.sizeBytes = 0;
        this.writeFailed = false;
        this.pending = null;
        this.writing = null;
    }

    async load() {
        let text;
        try { text = await readFile(this.path, 'utf8'); }
        catch (error) { if (error.code === 'ENOENT') return []; throw error; }
        this.sizeBytes = Buffer.byteLength(text);
        const data = JSON.parse(text);
        if (!Array.isArray(data.rooms)) throw new Error('房间存档缺少 rooms 数组。');
        return data.rooms;
    }

    // Keep one lazy export, not a queue of full room lists. The first change
    // starts the window; sustained traffic cannot postpone it indefinitely.
    schedule(exportRooms) {
        this.pending = exportRooms;
        if (this.timer || this.writing) return;
        this.timer = setTimeout(() => {
            this.timer = null;
            this.drain().catch(() => console.error('[Selene 恶魔轮盘] 房档写入失败，将重试。'));
        }, this.writeFailed ? 5000 : 100);
        if (this.writeFailed) this.timer.unref();
    }

    save(rooms) {
        this.pending = () => rooms;
        return this.flush();
    }

    async drain() {
        const snapshot = this.pending;
        this.pending = null;
        try {
            this.writing = this.write({ schema: 1, savedAt: new Date().toISOString(), rooms: snapshot() });
            await this.writing;
            this.writeFailed = false;
        } catch (error) {
            this.pending ||= snapshot;
            this.writeFailed = true;
            throw error;
        } finally {
            this.writing = null;
            if (this.pending) this.schedule(this.pending);
        }
    }

    async flush() {
        while (this.writing || this.pending) {
            clearTimeout(this.timer);
            this.timer = null;
            if (this.writing) await this.writing;
            else await this.drain();
        }
    }

    async write(snapshot) {
        const contents = JSON.stringify(snapshot);
        await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
        const temporary = join(dirname(this.path), `.${randomUUID()}.tmp`);
        try {
            await writeFile(temporary, contents, { mode: 0o600, flag: 'wx' });
            await rename(temporary, this.path);
            this.sizeBytes = Buffer.byteLength(contents);
        } catch (error) {
            if (error.code !== 'EEXIST') await unlink(temporary).catch(() => {});
            throw error;
        }
    }
}

module.exports = { JsonRoomStore };
