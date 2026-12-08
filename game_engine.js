class F5Game {
  constructor() {
    this.state = this.loadState();
    this.mode = 'phone';
    this.terminalOpen = false;
    this.phoneOpen = false;
    this.commands = new Map();
    this.registerCommands();
    this.init();
  }

  loadState() {
    try {
      const saved = localStorage.getItem('f5_reload');
      if (saved) return JSON.parse(saved);
    } catch(e) {}
    return {
      level: 1, xp: 0, xp_to_next: 50,
      skills: {
        destruction: { level: 1, xp: 0 },
        restoration: { level: 1, xp: 0 },
        automation: { level: 0, xp: 0 },
        networking: { level: 1, xp: 0 },
        economics: { level: 0, xp: 0 }
      },
      resources: { funds: 12400, reputation: 5, clients: 0, uptime: 100 },
      commands_unlocked: ['help','status','destroy','restore','f5','phone','connect','deploy','scan'],
      stats: { total_breaks: 0, total_fixes: 0, total_commands: 0 }
    };
  }

  init() {
    localStorage.setItem('f5_reload_started', 'true');
    this.setupTerminal();
    this.setupSwipes();
    this.setupTapToBreak();
    this.logTerminal('Welcome to NexusShield', 'success');
    this.logTerminal('Type "help" for commands or swipe up for controls', 'info');
    this.updateHUD();
  }

  setupTerminal() {
    const input = document.getElementById('terminalInput');
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const cmd = input.value.trim();
        if (cmd) { this.executeCommand(cmd); input.value = ''; }
        input.focus();
      }
    });
  }

  setupSwipes() {
    let startY = 0;
    document.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; });
    document.addEventListener('touchend', (e) => {
      const endY = e.changedTouches[0].clientY;
      const diff = startY - endY;
      if (Math.abs(diff) > 50) {
        if (diff > 0 && !this.phoneOpen && !this.terminalOpen) { this.openPhone(); }
        else if (diff > 0 && this.phoneOpen) { this.closePhone(); this.openTerminal(); }
        else if (diff < 0 && (this.phoneOpen || this.terminalOpen)) { this.closePhone(); this.closeTerminal(); }
      }
    });
  }

  openPhone() {
    this.phoneOpen = true; this.terminalOpen = false;
    document.getElementById('phoneOverlay').classList.add('active');
    document.getElementById('terminalOverlay').classList.remove('active');
    this.setMode('phone');
  }

  closePhone() {
    this.phoneOpen = false;
    document.getElementById('phoneOverlay').classList.remove('active');
    if (!this.terminalOpen) this.setMode('phone');
  }

  openTerminal() {
    this.terminalOpen = true; this.phoneOpen = false;
    document.getElementById('terminalOverlay').classList.add('active');
    document.getElementById('phoneOverlay').classList.remove('active');
    this.setMode('terminal');
    setTimeout(() => document.getElementById('terminalInput').focus(), 100);
  }

  closeTerminal() {
    this.terminalOpen = false;
    document.getElementById('terminalOverlay').classList.remove('active');
  }

  setMode(mode) {
    this.mode = mode;
    const el = document.getElementById('modeIndicator');
    el.className = 'mode-indicator ' + mode + '-mode';
    const labels = { phone: '📱 PHONE', terminal: '💻 TERMINAL', connected: '🔗 CONNECTED' };
    el.textContent = labels[mode];
  }

  phoneAction(type) {
    const effects = {
      font: () => {
        const sizes = [12, 16, 20, 24, 32];
        const current = parseInt(getComputedStyle(document.documentElement).fontSize) || 16;
        const idx = sizes.indexOf(current);
        const next = sizes[idx >= 0 ? Math.min(idx + 1, sizes.length - 1) : 1];
        document.documentElement.style.fontSize = next + 'px';
        return `Font → ${next}px`;
      },
      color: () => {
        const themes = [
          ['#00d4ff', '#7c3aed'], ['#ff006e', '#ffbe0b'],
          ['#8338ec', '#3a86ff'], ['#06d6a0', '#118ab2'], ['#ef476f', '#ffd166']
        ];
        const t = themes[Math.floor(Math.random() * themes.length)];
        document.documentElement.style.setProperty('--accent', t[0]);
        document.documentElement.style.setProperty('--accent2', t[1]);
        return `Theme → ${t[0]}+${t[1]}`;
      },
      layout: () => {
        const els = document.querySelectorAll('section, .card, .hero');
        if (els.length) {
          const e = els[Math.floor(Math.random() * els.length)];
          e.style.margin = e.style.margin ? '' : '3rem';
          return `Layout → ${e.tagName}`;
        }
        return 'No elements';
      },
      break: () => {
        const els = document.querySelectorAll('button, a, .card, section');
        if (els.length) {
          const t = els[Math.floor(Math.random() * els.length)];
          t.classList.add('element-destroyed');
          setTimeout(() => t.classList.remove('element-destroyed'), 1500);
          return `Broken → ${t.tagName || 'el'}`;
        }
        return 'None found';
      }
    };
    const r = effects[type] ? effects[type]() : 'Unknown';
    this.logPhone(r);
    this.addXP(2, 'destruction');
  }

  logPhone(msg) {
    const el = document.getElementById('phoneLogEntries');
    const entry = document.createElement('div');
    entry.className = 'phone-log-entry';
    entry.innerHTML = `<span class="log-action">[PHONE]</span> ${msg}`;
    el.prepend(entry);
    while (el.children.length > 15) el.removeChild(el.lastChild);
  }

  registerCommands() {
    this.commands.set('help', {
      action: () => `Commands:
  destroy <el>  - break element
  restore <page>- fix damage
  deploy [prod] - deploy product
  scan          - find vulns
  status        - company status
  phone/terminal - open panel
  connect       - link phone+terminal
  f5            - full reload`
    });

    this.commands.set('destroy', {
      args: ['element'],
      action: (a) => {
        const tag = a[0] || 'random';
        const els = tag === 'random'
          ? document.querySelectorAll('button,a,.card,section,h1,p')
          : document.querySelectorAll(tag);
        if (!els.length) return 'No elements found';
        const t = els[Math.floor(Math.random() * els.length)];
        t.style.opacity = '0.2';
        t.style.transform = `rotate(${Math.random() * 20 - 10}deg)`;
        t.classList.add('element-destroyed');
        this.state.stats.total_breaks++;
        this.addXP(5, 'destruction');
        this.state.resources.uptime = Math.max(0, this.state.resources.uptime - 2);
        this.updateHUD();
        return `💥 Destroyed ${t.tagName} — Uptime: ${this.state.resources.uptime}%`;
      }
    });

    this.commands.set('restore', {
      args: ['page'],
      action: (a) => {
        const d = document.querySelectorAll('[style*="opacity: 0.2"]');
        if (!d.length) return 'No damage found';
        d.forEach(e => { e.style.opacity = ''; e.style.transform = ''; e.classList.remove('element-destroyed'); });
        this.state.stats.total_fixes++;
        this.addXP(10, 'restoration');
        this.state.resources.uptime = Math.min(100, this.state.resources.uptime + 5);
        this.updateHUD();
        return `🔧 Restored ${d.length} — Uptime: ${this.state.resources.uptime}%`;
      }
    });

    this.commands.set('scan', {
      action: () => {
        const v = ['XSS in contact form', 'CSRF missing on deploy', 'SQLi in search', 'Weak SSL on 443', 'Old jquery@2.1.4'];
        const c = Math.floor(Math.random() * 3) + 1;
        return `🔍 ${c} vulns found\n${v.slice(0, c).map(x => '  ⚠ ' + x).join('\n')}`;
      }
    });

    this.commands.set('deploy', {
      args: ['product'],
      action: (a) => {
        const p = {
          goscan: { c: 2000, e: 'security', n: 'Scanner' },
          website: { c: 5000, e: 'reputation', n: 'Dashboard' },
          gmail: { c: 1000, e: 'comm', n: 'Email' }
        }[a[0] || ''];
        if (!p) return `Unknown. Options: goscan, website, gmail`;
        if (this.state.resources.funds < p.c) return `❌ Need $${p.c.toLocaleString()}, have $${this.state.resources.funds.toLocaleString()}`;
        this.state.resources.funds -= p.c;
        this.state.resources.reputation += 2;
        this.addXP(15, 'automation');
        this.updateHUD();
        return `✅ Deployed ${a[0] || 'goscan'} — Funds: $${this.state.resources.funds.toLocaleString()}`;
      }
    });

    this.commands.set('status', {
      action: () => {
        const s = this.state;
        return `=== NexusShield ===
LVL ${s.level} (XP ${s.xp}/${s.xp_to_next})
Funds: $${s.resources.funds.toLocaleString()}
Reputation: ${s.resources.reputation}
Uptime: ${s.resources.uptime}%
Clients: ${s.resources.clients}
Breaks: ${s.stats.total_breaks} | Fixes: ${s.stats.total_fixes}
Skills: D:${s.skills.destruction.level} R:${s.skills.restoration.level} N:${s.skills.networking.level} A:${s.skills.automation.level}`;
      }
    });

    this.commands.set('connect', {
      action: () => {
        this.setMode('connected');
        const bar = document.getElementById('connectionBar');
        bar.classList.add('active');
        setTimeout(() => { this.setMode('terminal'); bar.classList.remove('active'); }, 2000);
        return '🔗 Phone↔Terminal connected!';
      }
    });

    this.commands.set('f5', {
      action: () => {
        this.state.stats.total_fixes++;
        this.addXP(15, 'restoration');
        this.state.resources.uptime = 100;
        this.updateHUD();
        return '🔄 Full reload — Uptime 100%';
      }
    });

    this.commands.set('phone', {
      action: () => { this.openPhone(); return '📱 Phone opened'; }
    });

    this.commands.set('clear', {
      action: () => {
        document.getElementById('terminalBody').innerHTML = '';
        return '';
      }
    });
  }

  executeCommand(cmdStr) {
    if (cmdStr.toLowerCase() === 'clear') {
      document.getElementById('terminalBody').innerHTML = '';
      return;
    }
    if (cmdStr.toLowerCase() === 'phone') {
      this.openPhone();
      this.logTerminal('📱 Phone opened', 'info');
      return;
    }
    const parts = cmdStr.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    this.state.stats.total_commands++;
    if (!this.state.commands_unlocked.includes(cmd)) {
      this.logTerminal(`"${cmd}" not unlocked. Level up to access.`, 'warning');
      return;
    }
    const command = this.commands.get(cmd);
    if (!command) {
      this.logTerminal(`Unknown: ${cmd}`, 'error');
      this.logTerminal('Type "help" for commands', '');
      return;
    }
    const result = command.action(args);
    this.logTerminal('$ ' + cmdStr, 'info');
    const cls = result.includes('❌') ? 'error' : result.includes('💥') ? 'warning' : result.includes('✅') ? 'success' : '';
    if (result) this.logTerminal(result, cls);
    if (this.mode === 'connected' && result) {
      this.logPhone(cmdStr + ' → ' + result.substring(0, 40));
    }
  }

  logTerminal(text, cls) {
    if (!text) return;
    const body = document.getElementById('terminalBody');
    const line = document.createElement('div');
    line.className = 'terminal-line ' + cls;
    line.textContent = text;
    body.appendChild(line);
    body.scrollTop = body.scrollHeight;
  }

  setupTapToBreak() {
    document.addEventListener('click', (e) => {
      if (this.terminalOpen || this.phoneOpen) return;
      const target = e.target;
      if ((target.tagName === 'BUTTON' || target.tagName === 'A' || target.closest('.card, section, hero')) && !target.closest('#game-ui')) {
        if (Math.random() < 0.1) {
          target.classList.add('element-destroyed');
          setTimeout(() => target.classList.remove('element-destroyed'), 1500);
          this.addXP(1, 'destruction');
        }
      }
    });
  }

  addXP(amount, skillType) {
    this.state.xp += amount;
    if (this.state.skills[skillType]) {
      this.state.skills[skillType].xp += amount;
      if (this.state.skills[skillType].xp >= 50) {
        this.state.skills[skillType].xp = 0;
        this.state.skills[skillType].level++;
        this.logTerminal(`${skillType.charAt(0).toUpperCase() + skillType.slice(1)} → ${this.state.skills[skillType].level}!`, 'success');
      }
    }
    if (this.state.xp >= this.state.xp_to_next) {
      this.state.xp = 0;
      this.state.level++;
      this.state.xp_to_next = Math.floor(this.state.xp_to_next * 1.5);
      const unlocks = {
        2: ['hire', 'buy'],
        3: ['sell', 'hack'],
        4: ['automate'],
        5: ['deploy_all']
      };
      if (unlocks[this.state.level]) {
        unlocks[this.state.level].forEach(c => {
          if (!this.state.commands_unlocked.includes(c)) {
            this.state.commands_unlocked.push(c);
          }
        });
        this.logTerminal(`LEVEL UP! ${this.state.level} — New commands!`, 'success');
      }
    }
    this.updateHUD();
    this.saveState();
  }

  updateHUD() {
    const s = this.state;
    document.getElementById('hudLevel').textContent = s.level;
    document.getElementById('hudXPBar').style.width = `${(s.xp / s.xp_to_next) * 100}%`;
    const u = document.getElementById('hudUptime');
    u.textContent = `${s.resources.uptime}% UP`;
    u.className = s.resources.uptime < 30 ? 'hud-uptime danger' : 'hud-uptime';
  }

  saveState() {
    try { localStorage.setItem('f5_reload', JSON.stringify(this.state)); } catch (e) {}
  }
}

window.F5Game = F5Game;

