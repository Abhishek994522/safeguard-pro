// ============================================
// SafeGuard Pro — IndexedDB Database Layer
// ============================================

const DB_NAME = 'SafeGuardPro';
const DB_VERSION = 2;

class SafeGuardDB {
    constructor() {
        this.db = null;
        this.ready = this.init();
    }

    init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (e) => {
                const db = e.target.result;

                // Users store (NEW in v2)
                if (!db.objectStoreNames.contains('users')) {
                    const us = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
                    us.createIndex('email', 'email', { unique: true });
                    us.createIndex('role', 'role', { unique: false });
                }

                // Workers store
                if (!db.objectStoreNames.contains('workers')) {
                    const ws = db.createObjectStore('workers', { keyPath: 'id', autoIncrement: true });
                    ws.createIndex('name', 'name', { unique: false });
                    ws.createIndex('role', 'role', { unique: false });
                }

                // Equipment Requests store
                if (!db.objectStoreNames.contains('equipment_requests')) {
                    const er = db.createObjectStore('equipment_requests', { keyPath: 'id', autoIncrement: true });
                    er.createIndex('status', 'status', { unique: false });
                    er.createIndex('worker', 'worker', { unique: false });
                    er.createIndex('date', 'date', { unique: false });
                }

                // Compliance store
                if (!db.objectStoreNames.contains('compliance')) {
                    const cs = db.createObjectStore('compliance', { keyPath: 'id', autoIncrement: true });
                    cs.createIndex('type', 'type', { unique: false });
                    cs.createIndex('status', 'status', { unique: false });
                }

                // Chat History store
                if (!db.objectStoreNames.contains('chat_history')) {
                    const ch = db.createObjectStore('chat_history', { keyPath: 'id', autoIncrement: true });
                    ch.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Activity Log store
                if (!db.objectStoreNames.contains('activity_log')) {
                    const al = db.createObjectStore('activity_log', { keyPath: 'id', autoIncrement: true });
                    al.createIndex('timestamp', 'timestamp', { unique: false });
                    al.createIndex('type', 'type', { unique: false });
                }
            };

            request.onsuccess = (e) => {
                this.db = e.target.result;
                resolve();
            };

            request.onerror = (e) => reject(e.target.error);
        });
    }

    // Generic CRUD
    async add(storeName, data) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.add({ ...data, createdAt: new Date().toISOString() });
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAll(storeName) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async get(storeName, id) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async update(storeName, data) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.put(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async delete(storeName, id) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async count(storeName) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.count();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getByIndex(storeName, indexName, value) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(value);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // ── AUTH HELPERS ──
    hashPassword(pw) {
        // Simple hash for demo (not cryptographically secure — for production use bcrypt/scrypt)
        let hash = 0;
        for (let i = 0; i < pw.length; i++) {
            const chr = pw.charCodeAt(i);
            hash = ((hash << 5) - hash) + chr;
            hash |= 0;
        }
        return 'h_' + Math.abs(hash).toString(36);
    }

    async signup(name, email, password, role) {
        await this.ready;
        // Check if email already exists
        const existing = await this.getByIndex('users', 'email', email);
        if (existing.length > 0) {
            throw new Error('An account with this email already exists.');
        }
        const hashed = this.hashPassword(password);
        const userId = await this.add('users', { name, email, password: hashed, role, status: 'active' });
        return { id: userId, name, email, role };
    }

    async login(email, password) {
        await this.ready;
        const users = await this.getByIndex('users', 'email', email);
        if (users.length === 0) throw new Error('No account found with that email.');
        const user = users[0];
        const hashed = this.hashPassword(password);
        if (user.password !== hashed) throw new Error('Incorrect password.');
        return { id: user.id, name: user.name, email: user.email, role: user.role };
    }

    // Seed demo data
    async seed() {
        await this.ready;

        // Seed default admin user if no users exist
        const userCount = await this.count('users');
        if (userCount === 0) {
            await this.signup('Ahmed Khan', 'admin@safeguard.com', 'admin123', 'Owner');
            await this.signup('Sara Malik', 'sara@safeguard.com', 'sara123', 'Manager');
            await this.signup('John Davis', 'john@safeguard.com', 'john123', 'Worker');
        }

        const workerCount = await this.count('workers');
        if (workerCount > 0) return; // Already seeded

        // Seed workers
        const workers = [
            { name: 'Ahmed Khan', role: 'Manager', empId: 'EMP-001', status: 'active', zone: 'Zone A' },
            { name: 'Sara Malik', role: 'Worker', empId: 'EMP-002', status: 'active', zone: 'Zone B' },
            { name: 'John Davis', role: 'MEP Engineer', empId: 'EMP-003', status: 'active', zone: 'Zone C' },
            { name: 'Fatima Raza', role: 'Site Engineer', empId: 'EMP-004', status: 'active', zone: 'Zone A' },
            { name: 'Ali Raza', role: 'Worker', empId: 'EMP-005', status: 'active', zone: 'Zone D' },
            { name: 'Maria Santos', role: 'Worker', empId: 'EMP-006', status: 'active', zone: 'Zone B' },
            { name: 'Omar Farouk', role: 'MEP Engineer', empId: 'EMP-007', status: 'active', zone: 'Zone A' },
            { name: 'Priya Sharma', role: 'Site Engineer', empId: 'EMP-008', status: 'active', zone: 'Zone C' },
        ];
        for (const w of workers) await this.add('workers', w);

        // Seed equipment requests
        const requests = [
            { reqId: 'REQ-1042', worker: 'Ahmed Khan', items: 'Hard Hat, Harness', zone: 'Zone A — Floor 3', urgency: 'high', status: 'pending', date: '2026-03-03' },
            { reqId: 'REQ-1041', worker: 'Sara Malik', items: 'Safety Vest, Gloves', zone: 'Zone B — Floor 1', urgency: 'medium', status: 'pending', date: '2026-03-02' },
            { reqId: 'REQ-1040', worker: 'John Davis', items: 'Respirator', zone: 'Zone C — Basement', urgency: 'high', status: 'approved', date: '2026-03-01' },
            { reqId: 'REQ-1039', worker: 'Fatima Raza', items: 'Eye Protection', zone: 'Zone A — Floor 5', urgency: 'low', status: 'rejected', date: '2026-02-28' },
            { reqId: 'REQ-1038', worker: 'Ali Raza', items: 'Safety Boots, Ear Protection', zone: 'Zone D — Floor 2', urgency: 'medium', status: 'approved', date: '2026-02-27' },
        ];
        for (const r of requests) await this.add('equipment_requests', r);

        // Seed compliance
        const compliance = [
            { name: 'Fire Safety Training', type: 'certification', status: 'active', date: '2026-03-01', expiry: '2027-03-01' },
            { name: 'Heights & Scaffold', type: 'certification', status: 'active', date: '2026-02-20', expiry: '2027-02-20' },
            { name: 'HV Electrical Cert', type: 'certification', status: 'pending', date: '2026-03-15', expiry: null },
            { name: 'PPE Inspection Module', type: 'certification', status: 'active', date: '2026-02-10', expiry: '2027-02-10' },
            { name: 'Crane Operation License', type: 'certification', status: 'expired', date: '2025-01-30', expiry: '2026-01-30' },
            { name: 'Zone A — Floor 3 Inspection', type: 'inspection', status: 'completed', date: '2026-03-02', expiry: null },
            { name: 'Zone B — Structural Check', type: 'inspection', status: 'completed', date: '2026-03-01', expiry: null },
            { name: 'Zone C — Electrical Audit', type: 'inspection', status: 'pending', date: '2026-03-05', expiry: null },
        ];
        for (const c of compliance) await this.add('compliance', c);

        await this.add('activity_log', { type: 'system', message: 'Database initialized with demo data', timestamp: new Date().toISOString() });
    }

    // Convenience: get stats
    async getStats() {
        const workers = await this.getAll('workers');
        const requests = await this.getAll('equipment_requests');
        const compliance = await this.getAll('compliance');

        const activeWorkers = workers.filter(w => w.status === 'active').length;
        const pendingRequests = requests.filter(r => r.status === 'pending').length;
        const approvedRequests = requests.filter(r => r.status === 'approved').length;
        const certs = compliance.filter(c => c.type === 'certification');
        const activeCerts = certs.filter(c => c.status === 'active').length;
        const totalCerts = certs.length;
        const complianceScore = totalCerts > 0 ? Math.round((activeCerts / totalCerts) * 100) : 0;
        const inspections = compliance.filter(c => c.type === 'inspection');
        const openAlerts = requests.filter(r => r.status === 'pending' && r.urgency === 'high').length;

        return {
            activeWorkers,
            pendingRequests,
            approvedRequests,
            complianceScore,
            activeCerts,
            totalCerts,
            inspections: inspections.length,
            openAlerts,
            totalRequests: requests.length
        };
    }
}

// Global instance
const db = new SafeGuardDB();
