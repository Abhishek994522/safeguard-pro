// ============================================
// SafeGuard Pro — AI Assistant Chatbot
// ============================================

class SafeGuardAI {
    constructor() {
        this.isOpen = false;
        this.messages = [];
        this.init();
    }

    init() {
        this.createWidget();
        this.bindEvents();
        this.loadHistory();
    }

    createWidget() {
        const widget = document.createElement('div');
        widget.id = 'ai-widget';
        widget.innerHTML = `
      <button id="ai-toggle" aria-label="AI Assistant">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="m2 14 6-6 6 6 6-6"/></svg>
        <span class="ai-badge" id="aiBadge">1</span>
      </button>
      <div id="ai-panel" class="ai-panel">
        <div class="ai-header">
          <div class="ai-header-left">
            <div class="ai-avatar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg></div>
            <div>
              <div class="ai-title">SafeGuard AI</div>
              <div class="ai-subtitle">Online — Ready to assist</div>
            </div>
          </div>
          <button id="ai-close" class="ai-close-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
        </div>
        <div class="ai-messages" id="aiMessages"></div>
        <div class="ai-suggestions" id="aiSuggestions">
          <button class="ai-chip" data-q="Show me the dashboard">Show dashboard</button>
          <button class="ai-chip" data-q="How do I request equipment?">Request equipment</button>
          <button class="ai-chip" data-q="What is the compliance score?">Compliance score</button>
          <button class="ai-chip" data-q="Navigate to approvals">Go to approvals</button>
        </div>
        <div class="ai-input-wrap">
          <input type="text" id="aiInput" placeholder="Ask me anything..." autocomplete="off">
          <button id="aiSend"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg></button>
        </div>
      </div>`;
        document.body.appendChild(widget);
    }

    bindEvents() {
        document.getElementById('ai-toggle').addEventListener('click', () => this.toggle());
        document.getElementById('ai-close').addEventListener('click', () => this.close());
        document.getElementById('aiSend').addEventListener('click', () => this.send());
        document.getElementById('aiInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.send();
        });
        document.querySelectorAll('.ai-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.getElementById('aiInput').value = chip.dataset.q;
                this.send();
            });
        });
    }

    toggle() {
        this.isOpen = !this.isOpen;
        document.getElementById('ai-panel').classList.toggle('open', this.isOpen);
        document.getElementById('ai-toggle').classList.toggle('active', this.isOpen);
        if (this.isOpen) {
            document.getElementById('aiBadge').style.display = 'none';
            document.getElementById('aiInput').focus();
            if (this.messages.length === 0) {
                this.addBotMessage("Hello! I'm your SafeGuard AI assistant. I can help you navigate the app, check safety data, manage requests, and answer questions. What would you like to do?");
            }
        }
    }

    close() {
        this.isOpen = false;
        document.getElementById('ai-panel').classList.remove('open');
        document.getElementById('ai-toggle').classList.remove('active');
    }

    async send() {
        const input = document.getElementById('aiInput');
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        this.addUserMessage(text);
        this.showTyping();

        // Simulate thinking time
        await new Promise(r => setTimeout(r, 600 + Math.random() * 800));
        this.hideTyping();

        const response = await this.processQuery(text);
        this.addBotMessage(response);
    }

    async processQuery(query) {
        const q = query.toLowerCase();

        // Navigation commands
        if (q.includes('dashboard') && (q.includes('go') || q.includes('show') || q.includes('navigate') || q.includes('open'))) {
            setTimeout(() => goToPage('dashboard'), 300);
            return "Navigating to the **Dashboard** now. You'll see real-time stats on active workers, compliance, and alerts.";
        }
        if (q.includes('overview') && (q.includes('go') || q.includes('show') || q.includes('navigate'))) {
            setTimeout(() => goToPage('overview'), 300);
            return "Taking you to the **Overview** page.";
        }
        if ((q.includes('equipment') || q.includes('request')) && (q.includes('go') || q.includes('show') || q.includes('navigate') || q.includes('open'))) {
            setTimeout(() => goToPage('equipment'), 300);
            return "Opening the **Equipment Request** page. You can submit a 4-step validated PPE request from there.";
        }
        if ((q.includes('approval') || q.includes('approve')) && (q.includes('go') || q.includes('show') || q.includes('navigate') || q.includes('open'))) {
            setTimeout(() => goToPage('approval'), 300);
            return "Navigating to **Manager Approval**. You can review and approve or reject pending requests.";
        }
        if (q.includes('compliance') && (q.includes('go') || q.includes('show') || q.includes('navigate') || q.includes('open'))) {
            setTimeout(() => goToPage('compliance'), 300);
            return "Opening **Compliance Tracking**. You'll see the overall compliance score and certifications.";
        }
        if (q.includes('login') || q.includes('role')) {
            setTimeout(() => goToPage('login'), 300);
            return "Navigating to **Login & Roles**. There are 4 roles: Worker, MEP Engineer, Site Engineer, and Manager.";
        }
        if (q.includes('cycle') || q.includes('stage') || q.includes('5-stage')) {
            setTimeout(() => goToPage('cycle'), 300);
            return "Showing the **5-Stage Safety Cycle** page.";
        }

        // Data queries
        if (q.includes('compliance') && (q.includes('score') || q.includes('what') || q.includes('how'))) {
            try {
                const stats = await db.getStats();
                return `The current compliance score is **${stats.complianceScore}%**. You have ${stats.activeCerts} active out of ${stats.totalCerts} total certifications, and ${stats.inspections} inspections on record.`;
            } catch { return "The compliance score is approximately **80%**. Navigate to Compliance Tracking for detailed information."; }
        }
        if (q.includes('how many') && q.includes('worker')) {
            try {
                const stats = await db.getStats();
                return `There are currently **${stats.activeWorkers} active workers** on site.`;
            } catch { return "Check the Dashboard for the current active worker count."; }
        }
        if (q.includes('pending') && (q.includes('request') || q.includes('approval'))) {
            try {
                const stats = await db.getStats();
                return `There are **${stats.pendingRequests} pending equipment requests** awaiting manager approval. Navigate to Manager Approval to review them.`;
            } catch { return "Check the Manager Approval page for pending requests."; }
        }
        if (q.includes('alert') || q.includes('hazard')) {
            try {
                const stats = await db.getStats();
                return `There are **${stats.openAlerts} high-urgency alerts** currently open. These are flagged as high-priority in the approval queue.`;
            } catch { return "Check the Dashboard for current open alerts."; }
        }

        // How-to guides
        if (q.includes('how') && (q.includes('request') || q.includes('equipment'))) {
            return "To request equipment:\n1. Go to **Equipment Request** page\n2. **Step 1:** Select PPE items from the catalogue\n3. **Step 2:** Enter work details (zone, floor, hazard level)\n4. **Step 3:** Provide justification and photos\n5. **Step 4:** Review and submit\n\nYour request will be routed to a manager for approval.";
        }
        if (q.includes('how') && q.includes('approv')) {
            return "To approve/reject a request:\n1. Go to **Manager Approval** page\n2. Review the pending requests in the table\n3. Click **Approve** or **Reject** on each request\n\nOnly users with the Manager role can approve requests.";
        }

        // General queries
        if (q.includes('help') || q.includes('what can you')) {
            return "I can help you with:\n• **Navigate** — \"Go to dashboard\", \"Show compliance\"\n• **Data queries** — \"How many workers?\", \"Compliance score?\"\n• **How-to guides** — \"How to request equipment?\"\n• **Status checks** — \"Pending approvals?\", \"Open alerts?\"\n\nJust ask me anything!";
        }
        if (q.includes('hello') || q.includes('hi ') || q === 'hi' || q.includes('hey')) {
            return "Hello! How can I assist you today? I can help you navigate the app, check data, or answer questions about safety procedures.";
        }
        if (q.includes('thank')) {
            return "You're welcome! Let me know if there's anything else I can help with.";
        }

        // Fallback
        return "I understand you're asking about: *\"" + query + "\"*. I can help you with navigation, data queries, and safety procedures. Try asking:\n• \"Go to dashboard\"\n• \"How to request equipment?\"\n• \"What's the compliance score?\"\n• \"Show pending approvals\"";
    }

    addUserMessage(text) {
        this.messages.push({ role: 'user', text, time: new Date() });
        this.renderMessage('user', text);
        this.saveHistory({ role: 'user', text, timestamp: new Date().toISOString() });
    }

    addBotMessage(text) {
        this.messages.push({ role: 'bot', text, time: new Date() });
        this.renderMessage('bot', text);
        this.saveHistory({ role: 'bot', text, timestamp: new Date().toISOString() });
    }

    renderMessage(role, text) {
        const container = document.getElementById('aiMessages');
        const div = document.createElement('div');
        div.className = `ai-msg ai-msg-${role}`;
        // Simple markdown: **bold** and \n
        let html = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
        div.innerHTML = `<div class="ai-msg-content">${html}</div><div class="ai-msg-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>`;
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
    }

    showTyping() {
        const container = document.getElementById('aiMessages');
        const div = document.createElement('div');
        div.className = 'ai-msg ai-msg-bot ai-typing';
        div.id = 'aiTyping';
        div.innerHTML = '<div class="ai-msg-content"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>';
        container.appendChild(div);
        container.scrollTop = container.scrollHeight;
    }

    hideTyping() {
        const el = document.getElementById('aiTyping');
        if (el) el.remove();
    }

    async saveHistory(msg) {
        try { await db.add('chat_history', msg); } catch { }
    }

    async loadHistory() {
        try {
            const history = await db.getAll('chat_history');
            // Only load last 20 messages
            const recent = history.slice(-20);
            for (const msg of recent) {
                this.messages.push({ role: msg.role, text: msg.text, time: new Date(msg.timestamp) });
                this.renderMessage(msg.role, msg.text);
            }
        } catch { }
    }
}
