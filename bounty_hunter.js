// F5 to Reload — Bounty Hunter Mode
// Adds bounty hunting game mechanics to the existing game

(function() {
  'use strict';

  /* ===== BOUNTY HUNTER DATA ===== */
  var bounties = [
    { id: 'CVE-2024-001', name: 'Cross-Site Scripting', bounty: 5000, severity: 'HIGH', desc: 'XSS in search form allows cookie theft', solved: false },
    { id: 'CVE-2024-002', name: 'SQL Injection', bounty: 8000, severity: 'CRITICAL', desc: 'SQLi in user search API endpoint', solved: false },
    { id: 'CVE-2024-003', name: 'Path Traversal', bounty: 3000, severity: 'MEDIUM', desc: 'Path traversal in file upload feature', solved: false },
    { id: 'CVE-2024-004', name: 'Broken Auth', bounty: 6000, severity: 'HIGH', desc: 'JWT token validation bypass', solved: false },
    { id: 'CVE-2024-005', name: 'API Key Leak', bounty: 4000, severity: 'HIGH', desc: 'API keys exposed in client-side code', solved: false },
    { id: 'CVE-2024-006', name: 'CORS Misconfig', bounty: 2000, severity: 'MEDIUM', desc: 'Overly permissive CORS policy', solved: false },
    { id: 'CVE-2024-007', name: 'Server-Side Request Forgery', bounty: 7000, severity: 'HIGH', desc: 'SSRF via web proxy feature', solved: false },
    { id: 'CVE-2024-008', name: 'Deserialization Vulnerability', bounty: 9000, severity: 'CRITICAL', desc: 'Unsafe Java deserialization in API', solved: false }
  ];

  var tools = [
    { id: 'scan', name: 'Automated Scanner', desc: 'Run automated vulnerability scans', cost: 500, cooldown: 0, uses: 0, maxUses: 3 },
    { id: 'honeypot', name: 'Honeypot Deploy', desc: 'Deploy honeypot to detect attackers', cost: 2000, cooldown: 0, uses: 0, maxUses: 1 },
    { id: 'headers', name: 'Security Headers', desc: 'Deploy security headers config', cost: 1000, cooldown: 0, uses: 0, maxUses: 2 },
    { id: 'probes', name: 'Probe Detector', desc: 'Monitor for reconnaissance attempts', cost: 1500, cooldown: 0, uses: 0, maxUses: 2 }
  ];

  var bountyLog = [];

  /* ===== BOUNTY HUNTER STATE ===== */
  if (!S.bounty) {
    S.bounty = {
      active: false,
      bountyHunters: [],
      totalBounties: 0,
      earned: 0,
      reputation: 0,
      logs: []
    };
  }

  /* ===== ADD BOUNTY HUNTER ===== */
  function addBountyHunter(name, skill) {
    S.bounty.bountyHunters.push({
      name: name,
      skill: skill || 1,
      active: true,
      currentTask: null,
      progress: 0
    });
    S.bounty.reputation += 5;
    S.bounty.logs.push('New bounty hunter hired: ' + name);
    tlog('🕵️ Hired ' + name + ' (Skill: ' + skill + ')', 'to');
    updateHUD();
  }

  /* ===== ASSIGN BOUNTY HUNTER ===== */
  function assignHunter(hunterIndex, bountyIndex) {
    if (!S.bounty.bountyHunters[hunterIndex]) return 'Hunter not found.';
    if (!bounties[bountyIndex]) return 'Bounty not found.';
    if (bounties[bountyIndex].solved) return 'Already solved.';

    var hunter = S.bounty.bountyHunters[hunterIndex];
    var bounty = bounties[bountyIndex];

    if (hunter.currentTask) return hunter.name + ' is already on a task.';

    hunter.currentTask = { bounty: bountyIndex, progress: 0 };
    S.bounty.logs.push('Assigned ' + hunter.name + ' to ' + bounty.name);
    tlog('📋 ' + hunter.name + ' assigned to ' + bounty.name + ' ($' + bounty.bounty.toLocaleString() + ')', 'ti');
    return 'Assigned ' + hunter.name + ' to investigate ' + bounty.name;
  }

  /* ===== PROCESS BOUNTIES ===== */
  function processBounties() {
    for (var h = 0; h < S.bounty.bountyHunters.length; h++) {
      var hunter = S.bounty.bountyHunters[h];
      if (hunter.currentTask && !bounties[hunter.currentTask.bounty].solved) {
        var progress = Math.floor(Math.random() * 30 * hunter.skill) + 10;
        hunter.currentTask.progress += progress;

        if (hunter.currentTask.progress >= 100) {
          var bounty = bounties[hunter.currentTask.bounty];
          bounty.solved = true;
          S.bounty.earned += bounty.bounty;
          S.bounty.totalBounties++;
          S.bounty.reputation += 10;
          S.bounty.logs.push('Solved ' + bounty.name + ' — earned $' + bounty.bounty.toLocaleString());
          tlog('✅ ' + hunter.name + ' solved ' + bounty.name + '! Earned $' + bounty.bounty.toLocaleString(), 'to');

          if (bounty.severity === 'CRITICAL') {
            addXP(50, 'automation');
          } else if (bounty.severity === 'HIGH') {
            addXP(25, 'automation');
          }

          hunter.currentTask = null;
        }
      }
    }
  }

  /* ===== USE TOOL ===== */
  function useTool(toolId) {
    var tool = null;
    for (var i = 0; i < tools.length; i++) {
      if (tools[i].id === toolId) tool = tools[i];
    }
    if (!tool) return 'Tool not found.';
    if (tool.uses >= tool.maxUses) return tool.name + ' needs cooldown. Wait for next scan.';
    if (S.funds < tool.cost) return '❌ Need $' + tool.cost.toLocaleString() + ', have $' + S.funds.toLocaleString();

    S.funds -= tool.cost;
    tool.uses++;
    S.bounty.logs.push('Used ' + tool.name);

    if (tool.id === 'scan') {
      var unsolved = bounties.filter(function(b) { return !b.solved; });
      if (unsolved.length > 0) {
        var bounty = unsolved[Math.floor(Math.random() * unsolved.length)];
        tlog('🔍 Scanner found lead on: ' + bounty.name + ' ($' + bounty.bounty.toLocaleString() + ')', 'ti');
      }
      // Reset uses after 30 seconds (simulated cooldown)
      setTimeout(function() {
        tool.uses = 0;
      }, 30000);
    } else if (tool.id === 'honeypot') {
      var caught = Math.floor(Math.random() * 3);
      S.bounty.logs.push('Honeypot caught ' + caught + ' attackers');
      tlog('🍯 Honeypot deployed! Caught ' + caught + ' attackers. Reputation +5', 'to');
      S.bounty.reputation += 5;
      addXP(10, 'automation');
    } else if (tool.id === 'headers') {
      S.bounty.reputation += 3;
      tlog('🛡️ Security headers deployed. Reputation +3', 'to');
    } else if (tool.id === 'probes') {
      var probes = Math.floor(Math.random() * 5) + 2;
      S.bounty.logs.push('Detected ' + probes + ' probe attempts');
      tlog('📡 Detected ' + probes + ' probe attempts. Reputation +5', 'to');
      S.bounty.reputation += 5;
      addXP(10, 'automation');
    }

    updateHUD();
    return 'Used ' + tool.name + ' — ' + (tool.uses + '/' + tool.maxUses) + ' uses';
  }

  /* ===== UPDATE UI ===== */
  function updateBountyUI() {
    var container = document.getElementById('bountyContainer');
    if (!container) return;

    var html = '';

    // Bounty list
    html += '<h3 style="color:#00d4ff;font-size:14px;margin-bottom:8px">Active Bounties</h3>';
    html += '<div style="max-height:200px;overflow-y:auto">';
    for (var i = 0; i < bounties.length; i++) {
      var b = bounties[i];
      var statusColor = b.solved ? '#10b981' : '#f59e0b';
      var statusText = b.solved ? '✅ Solved' : '🔍 Open';
      var sevColor = b.severity === 'CRITICAL' ? '#ef4444' : b.severity === 'HIGH' ? '#f59e0b' : '#00d4ff';
      html += '<div style="background:#111827;border:1px solid #1e3a5f;border-radius:6px;padding:8px;margin-bottom:6px;cursor:pointer" onclick="assignBounty(' + i + ')">';
      html += '<div style="display:flex;justify-content:space-between;margin-bottom:4px">';
      html += '<span style="font-weight:700;color:' + statusColor + '">' + statusText + '</span>';
      html += '<span style="color:' + sevColor + ';font-size:11px">' + b.severity + '</span>';
      html += '</div>';
      html += '<div style="color:#e2e8f0;font-size:12px;margin-bottom:2px">' + b.name + '</div>';
      html += '<div style="color:#94a3b8;font-size:11px">' + b.desc + '</div>';
      html += '<div style="color:#00d4ff;font-size:11px;margin-top:4px">Bounty: $' + b.bounty.toLocaleString() + '</div>';
      html += '</div>';
    }
    html += '</div>';

    // Bounty hunters
    html += '<h3 style="color:#00d4ff;font-size:14px;margin:12px 0 8px">Bounty Hunters</h3>';
    html += '<div style="max-height:150px;overflow-y:auto">';
    for (var h = 0; h < S.bounty.bountyHunters.length; h++) {
      var hunter = S.bounty.bountyHunters[h];
      var statusText = hunter.currentTask ? 'On task' : 'Available';
      var statusColor = hunter.currentTask ? '#f59e0b' : '#10b981';
      html += '<div style="background:#111827;border:1px solid #1e3a5f;border-radius:6px;padding:8px;margin-bottom:6px">';
      html += '<div style="display:flex;justify-content:space-between;margin-bottom:4px">';
      html += '<span style="font-weight:700;color:#00d4ff">' + hunter.name + '</span>';
      html += '<span style="color:' + statusColor + ';font-size:11px">' + statusText + '</span>';
      html += '</div>';
      html += '<div style="color:#94a3b8;font-size:11px">Skill: ' + hunter.skill + '</div>';
      if (hunter.currentTask && !bounties[hunter.currentTask.bounty].solved) {
        var bounty = bounties[hunter.currentTask.bounty];
        html += '<div style="color:#00d4ff;font-size:11px;margin-top:2px">→ Investigating ' + bounty.name + '</div>';
        html += '<div style="color:#94a3b8;font-size:10px;margin-top:2px">Progress: ' + hunter.currentTask.progress + '%</div>';
      }
      html += '</div>';
    }
    html += '</div>';

    // Tools
    html += '<h3 style="color:#00d4ff;font-size:14px;margin:12px 0 8px">Tools</h3>';
    html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">';
    for (var t = 0; t < tools.length; t++) {
      var tool = tools[t];
      var usesLeft = tool.maxUses - tool.uses;
      var canUse = S.funds >= tool.cost && usesLeft > 0;
      html += '<button class="pb" style="background:' + (canUse ? '#1e293b' : '#0a0e17') + ';border:1px solid ' + (canUse ? '#1e3a5f' : '#1e293b') + ';opacity:' + (canUse ? '1' : '0.5') + ';font-size:10px;padding:6px' + '" onclick="useTool(\'' + tool.id + '\')" ' + (!canUse ? 'disabled' : '') + '>' + tool.name + '<br>' + tool.cost + '</button>';
    }
    html += '</div>';

    // Logs
    html += '<h3 style="color:#00d4ff;font-size:14px;margin:12px 0 8px">Activity Log</h3>';
    html += '<div id="bountyLog" style="max-height:100px;overflow-y:auto;background:#0a0e17;border:1px solid #1e3a5f;border-radius:6px;padding:8px">';
    for (var l = Math.max(0, S.bounty.logs.length - 20); l < S.bounty.logs.length; l++) {
      html += '<div style="color:#94a3b8;font-size:10px;margin-bottom:4px">' + S.bounty.logs[l] + '</div>';
    }
    html += '</div>';

    container.innerHTML = html;
  }

  /* ===== BOUNTY HUNTER COMMANDS ===== */
  var bountyCmds = {
    hunter:{a:function(a){
      var name=a[0]||'Bounty Hunter '+Math.floor(Math.random()*1000);
      var cost=3000;
      if(S.funds<cost)return'❌ Need $'+cost.toLocaleString()+' to hire, have $'+S.funds.toLocaleString();
      S.funds-=cost;S.bounty.bountyHunters.push({name:name,skill:1,active:true,currentTask:null,progress:0});
      tlog('🕵️ Hired '+name+' ($'+cost.toLocaleString()+')','to');updateHUD();return'Hired '+name;
    }},
    assign:{a:function(a){
      if(!a[0]||!a[1])return'Usage: assign <hunter_index> <bounty_index>\nExample: assign 0 0';
      return assignHunter(parseInt(a[0]),parseInt(a[1]));
    }},
    bounty:{a:function(){
      var html='=== Bounty Hunter Mode ===\n';
      html+='Total bounties: '+S.bounty.totalBounties+'\n';
      html+='Total earned: $'+S.bounty.earned.toLocaleString()+'\n';
      html+='Reputation: '+S.bounty.reputation+'\n\n';
      html+='Active bounties:\n';
      for(var i=0;i<bounties.length;i++){
        var b=bounties[i];
        var status=b.solved?'✅ Solved':'🔍 Open';
        html+='  ['+i+'] '+b.name+' — $'+b.bounty.toLocaleString()+' ('+b.severity+') — '+status+'\n';
      }
      html+='\nBounty hunters:\n';
      for(var h=0;h<S.bounty.bountyHunters.length;h++){
        var hunter=S.bounty.bountyHunters[h];
        var status=hunter.currentTask?'On task':'Available';
        html+='  ['+h+'] '+hunter.name+' (skill:'+hunter.skill+') — '+status+'\n';
      }
      return html;
    }},
    showcase:{a:function(){
      var container=document.getElementById('bountyShowcase');
      if(container){container.style.display='block';updateBountyUI();return'🎯 Bounty showcase opened! Tap bounties to assign hunters.';}
      return'Open bounty showcase from the game area.';
    }},
    process:{a:function(){processBounties();updateHUD();return'Processed bounties.';}}
  };

  // Add bounty commands to main cmds object
  for (var cmd in bountyCmds) {
    cmds[cmd] = bountyCmds[cmd];
  }

  /* ===== GLOBAL FUNCTIONS ===== */
  window.phAct = phAct;
  window.closeT = closeT;
  window.assignBounty = function(index) {
    var hunterIndex = S.bounty.bountyHunters.length > 0 ? 0 : -1;
    if (hunterIndex === -1) {
      tlog('No bounty hunters. Hire one with "hunter [name]"','tw');
      return;
    }
    if (bounties[index].solved) {
      tlog('Bounty already solved.','tw');
      return;
    }
    var result = assignHunter(hunterIndex, index);
    tlog(result, result.indexOf('❌') >= 0 ? 'te' : 'ti');
    updateBountyUI();
  };

  window.useTool = useTool;
  window.updateBountyUI = updateBountyUI;

  /* ===== ADD BOUNTY MODE TO GAME AREA ===== */
  function addBountyModeToGameArea() {
    var ga = document.getElementById('gameArea');
    if (!ga) return;

    var bountySection = document.createElement('div');
    bountySection.className = 'gc';
    bountySection.id = 'bountyShowcase';
    bountySection.style.display = 'none';
    bountySection.innerHTML = '<h1 style="font-size:22px;font-weight:800;color:#00d4ff;margin-bottom:8px;letter-spacing:1px">BUNTY HUNTER</h1>';

    var container = document.createElement('div');
    container.id = 'bountyContainer';
    bountySection.appendChild(container);

    // Back button
    var backBtn = document.createElement('button');
    backBtn.textContent = '← Back';
    backBtn.style.cssText = 'background:#1e293b;border:1px solid #1e3a5f;color:#e2e8f0;padding:8px 14px;border-radius:6px;font-size:12px;cursor:pointer;margin:8px 0 0';
    backBtn.onclick = function() {
      bountySection.style.display = 'none';
    };
    bountySection.appendChild(backBtn);

    ga.appendChild(bountySection);
  }

  // Add bounty tab to nav
  function addBountyNavTab() {
    var nav = document.querySelector('.gc nav') || document.querySelector('nav');
    if (nav) {
      var bountyBtn = document.createElement('button');
      bountyBtn.textContent = 'Bounty Hunter';
      bountyBtn.style.cssText = 'background:#1e293b;border:1px solid #1e3a5f;color:#e2e8f0;padding:8px 14px;border-radius:6px;font-size:12px;cursor:pointer;margin:2px';
      bountyBtn.onclick = function() {
        var bc = document.getElementById('bountyShowcase');
        if (bc) {
          bc.style.display = 'block';
          updateBountyUI();
        }
      };
      nav.appendChild(bountyBtn);
    }
  }

  // Run on game start
  var origStart = document.getElementById('startBtn').addEventListener('click', function handler() {
    document.removeEventListener('click', handler);
    setTimeout(function() {
      addBountyModeToGameArea();
      addBountyNavTab();
    }, 100);
  });

  // If game already started (auto-start), add bounty mode immediately
  if (localStorage.getItem('f5r_st')) {
    setTimeout(function() {
      addBountyModeToGameArea();
      addBountyNavTab();
    }, 100);
  }

})();
