'use strict';

const { mkdir, readFile, rename, writeFile, chmod, unlink } = require('node:fs/promises');
const { dirname, join } = require('node:path');
const { randomUUID } = require('node:crypto');

// Serialized atomic writes keep the latest authoritative snapshot recoverable.
// Seat credentials are already hashes; the file still contains hidden chambers.
class JsonRoomStore {
    constructor(path) {
        this.path = path;
        this.queue = Promise.resolve();
        this.pending = null;
        this.writing = false;
    }

    async load() {
        let text;
        try { text = await readFile(this.path, 'utf8'); }
        catch (error) { if (error.code === 'ENOENT') return []; throw error; }
        const data = JSON.parse(text);
        if (!Array.isArray(data.rooms)) throw new Error('房间存档缺少 rooms 数组。');
        return data.rooms;
    }

    save(rooms) {
        this.pending = { schema: 1, savedAt: new Date().toISOString(), rooms };
        if (this.writing) return this.queue;
        this.writing = true;
        this.queue = (async () => {
            try {
                while (this.pending) {
                    const snapshot = this.pending;
                    this.pending = null;
                    await this.write(snapshot);
                }
            } finally { this.writing = false; }
        })();
        return this.queue;
    }

    async write(snapshot) {
        const contents = JSON.stringify(snapshot);
        await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
        const temporary = join(dirname(this.path), `.${randomUUID()}.tmp`);
        try {
            await writeFile(temporary, contents, { mode: 0o600 });
            await rename(temporary, this.path);
            await chmod(this.path, 0o600);
        } finally {
            try { await unlink(temporary); } catch {}
        }
    }

    async flush() { await this.queue; }
}

module.exports = { JsonRoomStore };
