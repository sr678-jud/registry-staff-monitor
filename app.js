const JD_TASKS = {
  senior_registrar: [
    "Provide clear structure and operational plans for the Judicial Operations Support Unit",
    "Supervise daily attendance of High Court Division staff",
    "Draft or update relevant Unit policies and propose recommendations to HOD",
    "Report Unit status, developments, and activities to HOD",
    "Participate in Senior Superior Meetings within the Judiciary",
    "Coordinate High Court Division projects and prepare project documents",
    "Conduct staff counselling, research trainings, or deliver in-house training",
    "Ensure all Outer Island circuit dates and case lists are shared timely to counsels and public",
    "Safekeeping of all Outer Island Case Files and attend partner/stakeholder meetings"
  ],
  registrar: [
    "Supervise Case Management Unit (including Court of Appeal) case flow processes",
    "Register and generate case numbers in/from CTS within a day",
    "Scan Land, Criminal, and Divorce case documents into CTS within a day",
    "Ensure timely endorsement of divorce cases by ACJ",
    "Act on notes/directions from CJ, Judge, CR, and DCR within a day",
    "Bring up new cases to DCR for perusal within a day of Registry receipt",
    "Provide customers/lawyers with case progression updates within a day by email",
    "Circulate case lists to lawyers at least 3 days before hearing date",
    "Conduct monthly case auditing of Land/Criminal cases & compile Judge monthly stats",
    "Communicate, respond, and follow up on official emails within a day"
  ],
  case_manager: [
    "Supervise Case Management Unit staff and assist with Unit development",
    "Act on notes/directions from CJ, Judge, CR, and DCR within a day",
    "Scan Civil Cases documents and upload to CTS within 3 days",
    "Register and generate Civil/Miscellaneous case numbers in CTS within a day",
    "Bring up new Civil Cases to DCR for perusal within a day of receipt",
    "Provide customers/lawyers with progression on civil cases within a day by email",
    "Perform monthly Civil cases & Miscellaneous Applications auditing",
    "Serve endorsed Writs to Counsels' pigeon holes within a day",
    "Communicate, respond, and follow up on official emails/advice within a day"
  ],
  registry_officer: [
    "Receive and file correspondence letters and forward to Chief Registrar same day",
    "Receive, examine, and file court documents and forward to Registrar, HCCM & Clerks within a day",
    "Create physical case files within a day upon receipt of case number & forward for endorsement",
    "Forward adoption letters to DCR within a day for approval",
    "Collect files from out-trays (Wednesdays & Fridays)",
    "Provide frontline customer service & respond/follow up on official emails within a day"
  ],
  clerk: [
    "Prepare all Judge's case files (daily - one day before hearing date)",
    "Act on notes or directions given by Judges or Commissioner on the same day",
    "Issue Notices of hearing (Mon-Wed) for Miscellaneous applications to Counsels & Parties",
    "Circulate weekly lists of hearing to Registrar every Friday via email (cc Interpreters)",
    "Prepare and send Notices to Outer Island Court Clerk/Presiding Mag 1 week before circuit",
    "Prepare LAMs copies (3 days prior), arrange Judgment signing, refreshments & imprest",
    "Update ongoing cases in CTS daily and enter disposed cases (CTS & manual) within 3 days",
    "Provide & serve Judgments to lawyers within 3 days and forward applications for endorsement",
    "Draft Court Orders / High Court Circuit report (within 3 days) & reply to official emails"
  ],
  interpreter: [
    "Transcribe High Court / Court of Appeal audio recordings",
    "Translate High Court / Court of Appeal documents",
    "Translate adoption, divorce, TOJ, and other documents approved by DCR",
    "Interpret during High Court sessions",
    "Interpret during Magistrates' Court sessions upon DCR/Registrar approval",
    "Attend High Court Circuit to Outer Islands as scheduled",
    "Submit High Court Circuit report within 3 days after trip",
    "Communicate, respond, and follow up on official emails/needs within a day"
  ]
};

let allStaff = [], visibleStaff = [], todayAtt = [], todayDuties = [], adminRole = null, currentStaff = null, lastReportRows = [], lastReviewRows = [], lastAuditRows = [], detectedAudioMins = 0;
const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(new Date());
const daysAgoStr = n => { const d = new Date(); d.setDate(d.getDate() - n); return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(d); };
const fmtTime = iso => iso ? new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(iso)).toUpperCase() : '--:--';
const DEVICE_ID = (() => { let id = localStorage.getItem('hc_device_id'); if (!id) { id = 'DEV-' + Math.random().toString(36).substring(2, 6).toUpperCase(); localStorage.setItem('hc_device_id', id); } return id; })();

setInterval(() => { const el = document.getElementById('clock'); if (el) el.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(new Date()).toUpperCase(); }, 1000);
if (document.getElementById('date-pick')) document.getElementById('date-pick').value = todayStr();
if (document.getElementById('audit-date-pick')) document.getElementById('audit-date-pick').value = todayStr();
['today-lbl','today-lbl-1','today-lbl-2'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = todayStr(); });

async function recordAudit(staffObj, actionType, details, forceFlag = false) {
  let flagged = forceFlag, finalDetails = details;
  if (actionType === 'CLOCK_IN' || actionType === 'SIGN_IN') {
    const { data: sameDev } = await db.from('audit_logs').select('staff_name').eq('log_date', todayStr()).eq('device_id', DEVICE_ID).neq('staff_name', staffObj.full_name).in('action_type', ['CLOCK_IN', 'SIGN_IN']);
    if (sameDev && sameDev.length > 0) { flagged = true; finalDetails += ' [SHARED DEVICE ALERT: Device ' + DEVICE_ID + ' also used today by ' + [...new Set(sameDev.map(x => x.staff_name))].join(', ') + ']'; }
  }
  await db.from('audit_logs').insert([{ log_date: todayStr(), staff_id: staffObj.id || null, staff_name: staffObj.full_name || 'Unknown', action_type: actionType, details: finalDetails, device_id: DEVICE_ID, is_flagged: flagged }]);
}
function detectRowAudio(input) {
  const row = input.closest('.ik-row'), lbl = row.querySelector('.ik-audio-dur');
  const file = input.files && input.files[0];
  if (!file) { row.dataset.dur = ''; if (lbl) lbl.textContent = ''; updateDutyCounter(); return; }
  const mb = file.size / (1024 * 1024);
  if (mb > 45) alert('Warning: This audio file is ' + mb.toFixed(1) + ' MB, which may exceed the 50 MB upload limit. Please compress or convert large .wav files to .mp3 / .m4a before uploading.');
  if (false) { if (lbl) lbl.textContent = ''; updateDutyCounter(); return; }
  const url = URL.createObjectURL(file), audioEl = new Audio(url);
  audioEl.addEventListener('loadedmetadata', () => {
    const secs = Math.round(audioEl.duration || 0);
    const hrs = Math.floor(secs / 3600), mins = Math.floor((secs % 3600) / 60), remSecs = secs % 60;
    row.dataset.dur = hrs + 'h ' + mins + 'm ' + remSecs + 's';
    if (lbl) lbl.textContent = 'Detected Full Duration: ' + row.dataset.dur;
    URL.revokeObjectURL(url);
    updateDutyCounter();
  });
}

async function uploadFileObj(file, prefix) {
  if (!file) return '';
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = todayStr() + '/' + currentStaff.staff_id + '_' + prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2,6) + '_' + cleanName;
  const { error } = await db.storage.from('interpreter-files').upload(path, file, { upsert: true });
  if (error) { alert('File upload warning: ' + error.message); return ''; }
  const { data } = db.storage.from('interpreter-files').getPublicUrl(path);
  return data?.publicUrl || '';
}

function addInterpRow(type) {
  const list = document.getElementById('ik-' + type + '-list');
  if (!list) return;
  const div = document.createElement('div');
  div.className = 'ik-row';
  div.style.cssText = 'border-top:1px dashed #cbd5e1;padding-top:8px;margin-top:8px;position:relative;';
  const timeHtml = '<div style="display:flex;gap:8px;margin-bottom:6px;"><div style="flex:1;"><label style="font-size:0.74rem;color:var(--muted);display:block;">Start Time:</label><input type="time" class="ik-start" onchange="updateDutyCounter()" style="width:100%;padding:5px;font-size:0.8rem;" /></div><div style="flex:1;"><label style="font-size:0.74rem;color:var(--muted);display:block;">End Time:</label><input type="time" class="ik-end" onchange="updateDutyCounter()" style="width:100%;padding:5px;font-size:0.8rem;" /></div></div>';
  const rmBtn = list.children.length > 0 ? '<div style="text-align:right;margin-bottom:4px;"><button type="button" class="mini-btn b-late" onclick="this.closest(\'.ik-row\').remove();updateDutyCounter()">Remove</button></div>' : '';
  if (type === 'court') div.innerHTML = rmBtn + timeHtml;
  else if (type === 'transc') div.innerHTML = rmBtn + '<input type="text" class="ik-case" placeholder="Case Number (e.g. HC Crim 15/26)" oninput="updateDutyCounter()" style="width:100%;margin-bottom:6px;padding:6px;font-size:0.8rem;" />' + timeHtml + '<label style="font-size:0.74rem;color:var(--muted);display:block;">Completed Transcript (.pdf/.doc/.docx):</label><input type="file" class="ik-file" accept=".pdf,.doc,.docx,.txt" onchange="updateDutyCounter()" style="width:100%;padding:3px;font-size:0.76rem;margin-bottom:6px;" /><label style="font-size:0.74rem;color:var(--muted);display:block;">Court Audio (.mp3/.wav/.m4a):</label><input type="file" class="ik-audio" accept="audio/*" onchange="detectRowAudio(this)" style="width:100%;padding:3px;font-size:0.76rem;" /><div class="ik-audio-dur" style="font-size:0.75rem;font-weight:700;color:#0077c8;margin-top:3px;"></div>';
  else if (type === 'toj') div.innerHTML = rmBtn + '<input type="text" class="ik-case" placeholder="Case Number (e.g. HC Civ 08/26)" oninput="updateDutyCounter()" style="width:100%;margin-bottom:6px;padding:6px;font-size:0.8rem;" />' + timeHtml + '<label style="font-size:0.74rem;color:var(--muted);display:block;">Completed Order (.pdf/.doc/.docx):</label><input type="file" class="ik-file" accept=".pdf,.doc,.docx,.txt" onchange="updateDutyCounter()" style="width:100%;padding:3px;font-size:0.76rem;" />';
  else if (type === 'trans') div.innerHTML = rmBtn + '<input type="text" class="ik-case" placeholder="Case Number (e.g. HC Crim 12/26)" oninput="updateDutyCounter()" style="width:100%;margin-bottom:6px;padding:6px;font-size:0.8rem;" />' + timeHtml + '<label style="font-size:0.74rem;color:var(--muted);display:block;">Completed Translation (.pdf/.doc/.docx):</label><input type="file" class="ik-file" accept=".pdf,.doc,.docx,.txt" onchange="updateDutyCounter()" style="width:100%;padding:3px;font-size:0.76rem;" />';
  list.appendChild(div);
  updateDutyCounter();
}

function initInterpreterRows() {
  ['court','transc','toj','trans'].forEach(t => {
    const list = document.getElementById('ik-' + t + '-list');
    if (list && list.children.length === 0) addInterpRow(t);
  });
}
async function uploadInterpreterFile(fileInputId, prefix) {
  const inp = document.getElementById(fileInputId), file = inp && inp.files && inp.files[0];
  if (!file) return '';
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = todayStr() + '/' + currentStaff.staff_id + '_' + prefix + '_' + Date.now() + '_' + cleanName;
  const { error } = await db.storage.from('interpreter-files').upload(path, file, { upsert: true });
  if (error) { alert('File upload warning: ' + error.message); return ''; }
  const { data } = db.storage.from('interpreter-files').getPublicUrl(path);
  return data?.publicUrl || '';
}
function fmtDutyItem(item) {
  if (typeof item === 'string') return item + ' <span class="badge b-ontime" style="font-size:0.68rem;">Completed</span>';
  const timeRange = (item.start || item.end) ? ' [' + (item.start || '--') + ' - ' + (item.end || '--') + ']' : '';
  const cls = item.status === 'Completed' ? 'b-ontime' : 'b-leave';
  const linkHtml = item.fileUrl ? ' <a href="' + item.fileUrl + '" target="_blank" style="color:var(--royal);font-weight:700;text-decoration:underline;font-size:0.75rem;margin-left:4px;">[' + (item.fileLabel || 'Attachment') + ']</a>' : '';
  return item.task + '<span style="color:var(--muted);font-family:monospace;font-size:0.74rem;">' + timeRange + '</span> <span class="badge ' + cls + '" style="font-size:0.68rem;">' + item.status + '</span>' + linkHtml;
}
function countCompleted(arr) { return (arr || []).filter(x => typeof x === 'string' || x.status === 'Completed').length; }
function showMainTab(t) { document.getElementById('tab-kiosk').classList.toggle('hidden', t !== 'kiosk'); document.getElementById('tab-admin').classList.toggle('hidden', t !== 'admin'); document.getElementById('btn-kiosk').classList.toggle('active', t === 'kiosk'); document.getElementById('btn-admin').classList.toggle('active', t === 'admin'); }
function showSubTab(s) { ['daily','reports','review','directory','audit'].forEach(x => { document.getElementById('view-' + x).classList.toggle('hidden', x !== s); document.getElementById('sub-' + x).classList.toggle('active', x === s); }); if (s === 'reports') runPeriodReport(); if (s === 'review') runThreeMonthReview(); if (s === 'directory') renderDirectory(); if (s === 'audit') loadAuditLogs(); }
function toggleStaffPanel(p) { document.getElementById('panel-dut').classList.toggle('hidden'); }
async function signInStaff() {
  const rawName = document.getElementById('staff-select').value.trim().toLowerCase(), pin = document.getElementById('staff-pin-input').value.trim(), lMsg = document.getElementById('login-msg');
  const stf = allStaff.find(s => (s.staff_id + ' - ' + s.full_name + ' (' + s.role + ')').toLowerCase() === rawName || s.full_name.toLowerCase() === rawName || s.staff_id.toLowerCase() === rawName);
  if (!stf) { lMsg.textContent = 'Please select or type your valid name.'; lMsg.className = 'msg msg-err'; return; }
  if (pin !== stf.pin) { await recordAudit(stf, 'FAILED_PIN', 'Entered wrong 4-digit PIN', true); lMsg.textContent = 'Incorrect 4-digit code. Please try again.'; lMsg.className = 'msg msg-err'; return; }
  lMsg.classList.add('hidden'); currentStaff = stf; await recordAudit(stf, 'SIGN_IN', 'Signed into Staff Portal');
  document.getElementById('welcome-staff-title').textContent = 'Welcome, ' + stf.full_name;
  document.getElementById('welcome-staff-sub').textContent = stf.role + ' - ' + stf.unit + ' (' + stf.staff_id + ')';
  document.getElementById('staff-login-gate').classList.add('hidden'); document.getElementById('staff-workspace').classList.remove('hidden');
  renderCurrentStaffChecklist();
}
function signOutStaff() { currentStaff = null; document.getElementById('staff-pin-input').value = ''; document.getElementById('msg').classList.add('hidden'); document.getElementById('duty-msg').classList.add('hidden'); document.getElementById('panel-dut').classList.add('hidden'); document.getElementById('staff-workspace').classList.add('hidden'); document.getElementById('staff-login-gate').classList.remove('hidden'); }
function unlock() {
  const pin = document.getElementById('pin-in').value.trim();
  if (pin === HOD_PIN) { adminRole = 'DCR'; document.getElementById('role-banner').textContent = 'Access: Deputy Chief Registrar - Full Division Oversight (Read-Only)'; }
  else if (pin === SENIOR_REGISTRAR_PIN) { adminRole = 'SENIOR'; document.getElementById('role-banner').textContent = 'Access: Senior Registrar (Mikaere Neneia) - Full Division Oversight'; }
  else if (pin === REGISTRAR_PIN) { adminRole = 'REGISTRAR'; document.getElementById('role-banner').textContent = 'Access: Registrar (Mark Andrew) - Case Management Unit Supervision'; }
  else return alert('Incorrect PIN for Deputy Chief Registrar, Senior Registrar, or Registrar');
  document.getElementById('pin-box').classList.add('hidden'); document.getElementById('admin-box').classList.remove('hidden');
  document.getElementById('sub-directory').classList.toggle('hidden', adminRole === 'DCR');
  applyScopeAndRender();
}
function lockAdmin() { adminRole = null; document.getElementById('pin-in').value = ''; document.getElementById('pin-box').classList.remove('hidden'); document.getElementById('admin-box').classList.add('hidden'); }
function getStatus(d) { const p = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d); const h = +p.find(x => x.type === 'hour').value, m = +p.find(x => x.type === 'minute').value; return (h < 9 || (h === 9 && m <= 5)) ? 'On Time' : 'Late'; }
function badgeHtml(st) { if (!st) return '<span class="badge b-pending">Pending</span>'; if (st === 'On Time') return '<span class="badge b-ontime">On Time</span>'; if (st === 'Late') return '<span class="badge b-late">Late</span>'; return '<span class="badge b-leave">' + st + '</span>'; }
function isEarlyOut(d) { const p = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d); const h = +p.find(x => x.type === 'hour').value, m = +p.find(x => x.type === 'minute').value; return (h < 17 || (h === 17 && m < 15)); }
function outNoteHtml(log, dateStr) {
  if (!log || !log.time_in) return '';
  if (!log.time_out) {
    const nowP = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const nh = +nowP.find(x => x.type === 'hour').value, nm = +nowP.find(x => x.type === 'minute').value;
    if (dateStr < todayStr() || (dateStr === todayStr() && (nh > 17 || (nh === 17 && nm >= 15)))) {
      return ' <span class="badge b-leave" style="font-size:0.68rem;">No Clock-Out</span>';
    }
    return '';
  }
  if (isEarlyOut(new Date(log.time_out))) {
    return ' <span class="badge b-late" style="font-size:0.68rem;">Early Out</span>';
  }
  return '';
}
async function collectInterpreterEntries(uploadFiles = false) {
  const box = document.getElementById('interp-kpi-box');
  if (!box || box.classList.contains('hidden')) return [];
  const items = [];
  for (const row of document.querySelectorAll('#ik-court-list .ik-row')) {
    const s = row.querySelector('.ik-start')?.value || '', e = row.querySelector('.ik-end')?.value || '', st = row.querySelector('.ik-status')?.value || 'Completed';
    if (s || e) items.push({ task: '1. Appearance in Court', start: s, end: e, status: st });
  }
  for (const row of document.querySelectorAll('#ik-transc-list .ik-row')) {
    const c = (row.querySelector('.ik-case')?.value || '').trim(), s = row.querySelector('.ik-start')?.value || '', e = row.querySelector('.ik-end')?.value || '', st = row.querySelector('.ik-status')?.value || 'Completed';
    const fObj = row.querySelector('.ik-file')?.files?.[0], aObj = row.querySelector('.ik-audio')?.files?.[0];
    const prevF = row.dataset.savedFileUrl || '', prevA = row.dataset.savedAudioUrl || '';
    if (c || s || e || fObj || aObj || prevF || prevA) {
      const cTag = c ? ' [Case: ' + c + ']' : '', dTag = row.dataset.dur ? ' (Audio Duration: ' + row.dataset.dur + ')' : '';
      const fUrl = uploadFiles && fObj ? await uploadFileObj(fObj, 'transcript') : prevF;
      const aUrl = uploadFiles && aObj ? await uploadFileObj(aObj, 'audio') : prevA;
      items.push({ task: '2. Transcription' + cTag + dTag, start: s, end: e, status: st, fileUrl: fUrl || aUrl, fileLabel: fUrl ? 'View Transcript' : (aUrl ? 'Listen Audio' : '') });
      if (fUrl && aUrl) items.push({ task: '2b. Court Audio Recording' + cTag + dTag, start: s, end: e, status: st, fileUrl: aUrl, fileLabel: 'Listen Audio' });
    }
  }
  for (const row of document.querySelectorAll('#ik-toj-list .ik-row')) {
    const c = (row.querySelector('.ik-case')?.value || '').trim(), s = row.querySelector('.ik-start')?.value || '', e = row.querySelector('.ik-end')?.value || '', st = row.querySelector('.ik-status')?.value || 'Completed';
    const fObj = row.querySelector('.ik-file')?.files?.[0], prevF = row.dataset.savedFileUrl || '';
    if (c || s || e || fObj || prevF) {
      const cTag = c ? ' [Case: ' + c + ']' : '', fUrl = uploadFiles && fObj ? await uploadFileObj(fObj, 'toj-order') : prevF;
      items.push({ task: '3. Drafting of Transfer of Jurisdiction Orders' + cTag, start: s, end: e, status: st, fileUrl: fUrl, fileLabel: fUrl ? 'View TOJ Order' : '' });
    }
  }
  for (const row of document.querySelectorAll('#ik-trans-list .ik-row')) {
    const c = (row.querySelector('.ik-case')?.value || '').trim(), s = row.querySelector('.ik-start')?.value || '', e = row.querySelector('.ik-end')?.value || '', st = row.querySelector('.ik-status')?.value || 'Completed';
    const fObj = row.querySelector('.ik-file')?.files?.[0], prevF = row.dataset.savedFileUrl || '';
    if (c || s || e || fObj || prevF) {
      const cTag = c ? ' [Case: ' + c + ']' : '', fUrl = uploadFiles && fObj ? await uploadFileObj(fObj, 'translation') : prevF;
      items.push({ task: '4. Translation' + cTag, start: s, end: e, status: st, fileUrl: fUrl, fileLabel: fUrl ? 'View Translation' : '' });
    }
  }
  return items;
}
function renderCurrentStaffChecklist() {
  if (!currentStaff) return;
  const isInterp = currentStaff.role_key === 'interpreter';
  const ikBox = document.getElementById('interp-kpi-box'), jdList = document.getElementById('jd-checklist'), customRow = document.getElementById('custom-task-row');
  if (ikBox) ikBox.classList.toggle('hidden', !isInterp);
  if (jdList) jdList.classList.toggle('hidden', isInterp);
  if (customRow) customRow.classList.toggle('hidden', isInterp);
  const existingDuty = todayDuties.find(d => d.staff_id === currentStaff.id);
  document.getElementById('case-notes').value = existingDuty?.case_notes || '';
  if (isInterp) { if (jdList) jdList.innerHTML = ''; initInterpreterRows(existingDuty?.completed_tasks || []); updateDutyCounter(); return; }
  const baseTasks = JD_TASKS[currentStaff.role_key] || JD_TASKS.clerk, savedCustom = Array.isArray(currentStaff.custom_tasks) ? currentStaff.custom_tasks : [];
  const allTasks = [...baseTasks.map(t => ({ text: t, custom: false })), ...savedCustom.map(t => ({ text: t, custom: true }))];
  const savedList = existingDuty ? existingDuty.completed_tasks : [], metaMap = {};
  savedList.forEach(item => { if (typeof item === 'string') metaMap[item] = { start: '', end: '', status: 'Completed' }; else if (item && item.task) metaMap[item.task] = { start: item.start || '', end: item.end || '', status: item.status || 'Completed' }; });
  jdList.innerHTML = allTasks.map((obj, idx) => {
    const m = metaMap[obj.text], isChecked = !!m, stVal = m ? m.start : '', enVal = m ? m.end : '', statusVal = m ? m.status : 'Completed';
    const badge = obj.custom ? ' <span class="badge b-leave" style="margin-left:4px;font-size:0.68rem;">Custom</span>' : '';
    return '<div class="task-item" style="flex-direction:column;gap:8px;' + (obj.custom ? 'border-left:3px solid var(--gold);' : '') + '"><label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;width:100%;"><input type="checkbox" class="jd-chk" data-idx="' + idx + '" value="' + obj.text.replace(/"/g,'&quot;') + '" ' + (isChecked ? 'checked' : '') + ' onchange="updateDutyCounter()" /><span style="flex:1;">' + obj.text + badge + '</span></label><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding-left:27px;font-size:0.8rem;"><label style="color:var(--muted);">Start Time: <input type="time" id="st-time-' + idx + '" value="' + stVal + '" style="width:auto;padding:4px 7px;font-size:0.8rem;" /></label><label style="color:var(--muted);">End Time: <input type="time" id="en-time-' + idx + '" value="' + enVal + '" style="width:auto;padding:4px 7px;font-size:0.8rem;" /></label><label style="color:var(--muted);">Status: <select id="st-stat-' + idx + '" onchange="updateDutyCounter()" style="width:auto;padding:4px 7px;font-size:0.8rem;font-weight:600;"><option value="Completed" ' + (statusVal === 'Completed' ? 'selected' : '') + '>Completed</option><option value="To Be Continued" ' + (statusVal === 'To Be Continued' ? 'selected' : '') + '>To Be Continued</option></select></label></div></div>';
  }).join('');
  updateDutyCounter();
}

async function addCustomTask() {
  if (!currentStaff || currentStaff.role_key === 'interpreter') return;
  const inp = document.getElementById('new-custom-task'), val = inp.value.trim(); if (!val) return;
  const existing = Array.isArray(currentStaff.custom_tasks) ? currentStaff.custom_tasks : [];
  if (existing.includes(val)) { inp.value = ''; return alert('Already on your list.'); }
  const updated = [...existing, val];
  const { error } = await db.from('staff').update({ custom_tasks: updated }).eq('id', currentStaff.id);
  if (error) return alert(error.message);
  currentStaff.custom_tasks = updated; inp.value = ''; await recordAudit(currentStaff, 'CUSTOM_TASK', 'Added recurring task: ' + val);
  renderCurrentStaffChecklist(); const added = [...document.querySelectorAll('.jd-chk')].find(b => b.value === val); if (added) { added.checked = true; updateDutyCounter(); }
}

function updateDutyCounter() {
  if (currentStaff && currentStaff.role_key === 'interpreter') {
    collectInterpreterEntries(false).then(items => {
      const done = items.filter(x => x.status === 'Completed').length;
      document.getElementById('duty-counter').textContent = items.length ? done + ' / ' + items.length + ' Active Completed' : '0 Selected';
    });
    return;
  }
  const chks = [...document.querySelectorAll('.jd-chk')], checkedChks = chks.filter(c => c.checked);
  const doneCount = checkedChks.filter(c => document.getElementById('st-stat-' + c.dataset.idx)?.value === 'Completed').length;
  const totAct = checkedChks.length;
  document.getElementById('duty-counter').textContent = totAct ? doneCount + ' / ' + totAct + ' Active Completed' : '0 Selected';
}

async function saveDailyDuties() {
  if (!currentStaff) return;
  const dMsg = document.getElementById('duty-msg'), saveBtn = document.getElementById('save-duties-btn'), isInterp = currentStaff.role_key === 'interpreter';
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Uploading & Saving... Please wait'; }
  try {
    let entries = [];
    if (isInterp) {
      dMsg.textContent = 'Uploading attachments & saving Interpreter duties...'; dMsg.className = 'msg msg-ok';
      entries = await collectInterpreterEntries(true);
    } else {
      const chks = [...document.querySelectorAll('.jd-chk')];
      entries = chks.filter(c => c.checked).map(c => { const i = c.dataset.idx; return { task: c.value, start: document.getElementById('st-time-' + i).value || '', end: document.getElementById('en-time-' + i).value || '', status: document.getElementById('st-stat-' + i).value || 'Completed' }; });
    }
    const completedOnly = entries.filter(x => x.status === 'Completed').length, notes = document.getElementById('case-notes').value.trim(), totalAvail = Math.max(entries.length, 1);
    const { error } = await db.from('daily_duties').upsert({ staff_id: currentStaff.id, log_date: todayStr(), completed_tasks: entries, total_tasks_available: totalAvail, case_notes: notes, updated_at: new Date().toISOString() }, { onConflict: 'staff_id,log_date' });
    if (error) { dMsg.textContent = error.message; dMsg.className = 'msg msg-err'; }
    else { await recordAudit(currentStaff, 'DUTIES_SAVED', 'Logged ' + entries.length + ' duties (' + completedOnly + ' Completed)' + (notes ? ' | Notes: ' + notes : '')); dMsg.textContent = 'Saved ' + entries.length + ' duties (' + completedOnly + ' Completed, ' + (entries.length - completedOnly) + ' To Be Continued)!'; dMsg.className = 'msg msg-ok'; loadAll(); }
  } finally {
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "Save Today's Completed Duties"; }
  }
}
async function loadAll() {
  const { data: sData, error } = await db.from('staff').select('*').eq('is_active', true).order('staff_id');
  if (error) return alert('Supabase error: ' + error.message);
  allStaff = sData || [];
  const dl = document.getElementById('staff-datalist');
  if (dl) dl.innerHTML = allStaff.map(s => '<option value="' + s.staff_id + ' - ' + s.full_name + ' (' + s.role + ')"></option>').join('');
  const { data: tAtt } = await db.from('attendance_logs').select('*').eq('log_date', todayStr());
  const { data: tDut } = await db.from('daily_duties').select('*').eq('log_date', todayStr());
  todayAtt = tAtt || []; todayDuties = tDut || [];
  document.getElementById('kiosk-rows').innerHTML = allStaff.map(s => {
    const l = todayAtt.find(x => x.staff_id === s.id), d = todayDuties.find(x => x.staff_id === s.id);
    const dTxt = d ? countCompleted(d.completed_tasks) + '/' + (d.completed_tasks || []).length : '0';
    return '<tr><td style="font-family:monospace;">' + s.staff_id + '</td><td><strong>' + s.full_name + '</strong></td><td>' + s.role + '<br><span style="font-size:0.76rem;color:var(--muted);">' + s.unit + '</span></td><td style="font-family:monospace;">' + fmtTime(l?.time_in) + '</td><td style="font-family:monospace;">' + fmtTime(l?.time_out) + '</td><td>' + badgeHtml(l?.status) + '</td><td><strong>' + dTxt + '</strong></td></tr>';
  }).join('');
  if (currentStaff) renderCurrentStaffChecklist();
  if (adminRole) applyScopeAndRender();
}
async function applyScopeAndRender() {
  visibleStaff = (adminRole === 'SENIOR' || adminRole === 'DCR') ? allStaff : allStaff.filter(s => s.unit === 'Case Management Unit');
  const repSel = document.getElementById('rep-staff'), curRep = repSel.value;
  repSel.innerHTML = '<option value="ALL">All Permitted Staff</option>' + visibleStaff.map(s => '<option value="' + s.id + '">' + s.full_name + ' (' + s.role + ')</option>').join('');
  if (curRep) repSel.value = curRep;
  const dPick = document.getElementById('date-pick').value;
  const { data: aAtt } = await db.from('attendance_logs').select('*').eq('log_date', dPick);
  const { data: aDut } = await db.from('daily_duties').select('*').eq('log_date', dPick);
  document.getElementById('admin-rows').innerHTML = visibleStaff.map(s => {
    const l = (aAtt || []).find(x => x.staff_id === s.id), d = (aDut || []).find(x => x.staff_id === s.id);
    const taskItemsHtml = (d && d.completed_tasks && d.completed_tasks.length) ? '<ul style="margin:4px 0 0 16px;padding:0;font-size:0.78rem;color:#334155;">' + d.completed_tasks.map(t => '<li style="margin-bottom:2px;">' + fmtDutyItem(t) + '</li>').join('') + '</ul>' : '';
    const dutSummary = d ? '<strong>' + countCompleted(d.completed_tasks) + '/' + (d.completed_tasks || []).length + ' tasks</strong>' + taskItemsHtml + (d.case_notes ? '<div style="font-size:0.75rem;color:var(--royal);margin-top:4px;font-weight:600;">Note: ' + d.case_notes + '</div>' : '') : '<span style="color:var(--muted);">None logged</span>';
    const actBtns = adminRole === 'DCR' ? '<span style="color:var(--muted);font-size:0.78rem;">View Only</span>' : '<button onclick="setSt(\'' + s.id + '\',\'On Time\')" class="mini-btn b-ontime">On Time</button><button onclick="setSt(\'' + s.id + '\',\'Late\')" class="mini-btn b-late">Late</button><button onclick="setSt(\'' + s.id + '\',\'On Leave\')" class="mini-btn b-leave">Leave</button><button onclick="setSt(\'' + s.id + '\',\'Absent\')" class="mini-btn b-pending">Absent</button>';
    return '<tr><td style="font-family:monospace;">' + s.staff_id + '</td><td><strong>' + s.full_name + '</strong><br><span style="font-size:0.76rem;color:var(--muted);">' + s.role + ' - ' + s.unit + '</span></td><td style="font-size:0.8rem;font-family:monospace;">In: ' + fmtTime(l?.time_in) + '<br>Out: ' + fmtTime(l?.time_out) + '</td><td>' + badgeHtml(l?.status) + '</td><td>' + dutSummary + '</td><td>' + actBtns + '</td></tr>';
  }).join('');
  renderDirectory();
}
function renderDirectory() { document.getElementById('dir-rows').innerHTML = visibleStaff.map(s => '<tr><td style="font-family:monospace;">' + s.staff_id + '</td><td><strong>' + s.full_name + '</strong><br><span style="font-size:0.76rem;color:var(--muted);">' + s.role + ' - ' + s.unit + '</span></td><td><input id="pin-edit-' + s.id + '" value="' + (s.pin || '') + '" maxlength="6" style="width:90px;font-family:monospace;font-weight:700;" /></td><td><input id="email-edit-' + s.id + '" value="' + (s.email || '') + '" placeholder="name@judiciary.gov.ki" style="width:220px;" /></td><td><button onclick="saveStaffAccess(\'' + s.id + '\')" class="btn btn-primary" style="padding:6px 12px;font-size:0.78rem;">Save</button></td></tr>').join(''); }
async function saveStaffAccess(id) { const newPin = document.getElementById('pin-edit-' + id).value.trim(), newEmail = document.getElementById('email-edit-' + id).value.trim(); if (!newPin) return alert('PIN cannot be empty.'); const { error } = await db.from('staff').update({ pin: newPin, email: newEmail }).eq('id', id); if (error) alert(error.message); else { alert('Updated!'); loadAll(); } }
async function clockAction(type) {
  if (!currentStaff) return;
  const m = document.getElementById('msg'), now = new Date();
  const { data: ex } = await db.from('attendance_logs').select('*').eq('staff_id', currentStaff.id).eq('log_date', todayStr()).maybeSingle();
  if (type === 'in') {
    if (ex?.time_in) { m.textContent = currentStaff.full_name + ' already clocked in at ' + fmtTime(ex.time_in) + '.'; m.className = 'msg msg-err'; return; }
    const st = getStatus(now); await db.from('attendance_logs').upsert({ staff_id: currentStaff.id, log_date: todayStr(), time_in: now.toISOString(), status: st }, { onConflict: 'staff_id,log_date' });
    await recordAudit(currentStaff, 'CLOCK_IN', 'Clocked In (' + st + ')', st === 'Late'); m.textContent = 'Checked in: ' + currentStaff.full_name + ' at ' + fmtTime(now.toISOString()) + ' (' + st + ').'; m.className = 'msg msg-ok';
  } else {
    if (!ex?.time_in) { m.textContent = currentStaff.full_name + ' has not clocked in yet.'; m.className = 'msg msg-err'; return; }
    await db.from('attendance_logs').update({ time_out: now.toISOString() }).eq('id', ex.id);
    const early = isEarlyOut(now); await recordAudit(currentStaff, 'CLOCK_OUT', early ? 'Clocked Out Early (before 5:15 PM)' : 'Clocked Out', early); m.textContent = 'Checked out: ' + currentStaff.full_name + ' at ' + fmtTime(now.toISOString()) + (early ? ' (Early Out - before 5:15 PM).' : '.'); m.className = early ? 'msg msg-err' : 'msg msg-ok';
  }
  loadAll();
}
async function setSt(id, status) {
  const d = document.getElementById('date-pick').value, targetStf = allStaff.find(x => x.id === id) || { id, full_name: 'Staff' };
  await db.from('attendance_logs').upsert({ staff_id: id, log_date: d, time_in: (status === 'On Time' || status === 'Late') ? new Date().toISOString() : null, status }, { onConflict: 'staff_id,log_date' });
  await recordAudit(targetStf, 'ADMIN_OVERRIDE', adminRole + ' manually set status to ' + status + ' for ' + d); applyScopeAndRender();
}
async function runPeriodReport() {
  const period = document.getElementById('rep-period').value, targetId = document.getElementById('rep-staff').value, endDate = document.getElementById('date-pick').value || todayStr(), startDate = period === 'daily' ? endDate : period === 'weekly' ? daysAgoStr(6) : daysAgoStr(29);
  const { data: att } = await db.from('attendance_logs').select('*').gte('log_date', startDate).lte('log_date', endDate);
  const { data: dut } = await db.from('daily_duties').select('*').gte('log_date', startDate).lte('log_date', endDate);
  const list = targetId === 'ALL' ? visibleStaff : visibleStaff.filter(s => s.id === targetId);
  lastReportRows = list.map(s => { const sAtt = (att || []).filter(a => a.staff_id === s.id), sDut = (dut || []).filter(d => d.staff_id === s.id), onT = sAtt.filter(a => a.status === 'On Time').length, lt = sAtt.filter(a => a.status === 'Late').length, lv = sAtt.filter(a => a.status === 'On Leave' || a.status === 'Absent').length, tasksDone = sDut.reduce((sum, x) => sum + countCompleted(x.completed_tasks), 0), tasksPoss = sDut.reduce((sum, x) => sum + x.total_tasks_available, 0), allTaskTitles = [...new Set(sDut.flatMap(x => (x.completed_tasks || []).map(fmtDutyItem)))]; return { id: s.id, name: s.full_name, unit: s.unit, role: s.role, present: onT + lt, onT, lt, lv, tasksDone, avgPct: tasksPoss > 0 ? Math.round((tasksDone / tasksPoss) * 100) : 0, taskList: allTaskTitles }; });
  const isSR = adminRole === 'SENIOR', thSel = document.getElementById('th-rep-sel');
  if (thSel) thSel.classList.toggle('hidden', !isSR);
  document.getElementById('report-rows').innerHTML = lastReportRows.map(r => {
    const ul = r.taskList.length ? '<ul style="margin:4px 0 0 15px;padding:0;font-size:0.75rem;color:#334155;font-weight:400;">' + r.taskList.map(t => '<li>' + t + '</li>').join('') + '</ul>' : '';
    const chkCell = isSR ? '<td class="no-print" style="width:36px;"><input type="checkbox" class="rep-row-chk" data-id="' + r.id + '" checked onchange="syncRepPrintRows()" style="width:16px;height:16px;accent-color:var(--royal);cursor:pointer;" /></td>' : '';
    return '<tr id="rep-tr-' + r.id + '">' + chkCell + '<td><strong>' + r.name + '</strong></td><td>' + r.role + '<br><span style="font-size:0.75rem;color:var(--muted);">' + r.unit + '</span></td><td>' + r.present + '</td><td style="color:var(--green);font-weight:700;">' + r.onT + '</td><td style="color:var(--red);font-weight:700;">' + r.lt + '</td><td>' + r.lv + '</td><td><strong>' + r.tasksDone + '</strong>' + ul + '</td><td><strong>' + r.avgPct + '%</strong></td></tr>';
  }).join('');
}
function toggleAllRepChks(master) { document.querySelectorAll('.rep-row-chk').forEach(c => { c.checked = master.checked; }); syncRepPrintRows(); }
function syncRepPrintRows() { document.querySelectorAll('.rep-row-chk').forEach(c => { const tr = document.getElementById('rep-tr-' + c.dataset.id); if (tr) tr.classList.toggle('print-skip', !c.checked); }); }
function getSelectedReportRows() { return lastReportRows.filter(r => { const c = document.querySelector('.rep-row-chk[data-id="' + r.id + '"]'); return !c || c.checked; }); }
function exportPeriodPDF() {
  const el = document.getElementById('view-reports'), hiddenEls = el.querySelectorAll('.no-print, .print-skip, .filter-bar');
  hiddenEls.forEach(x => x.style.display = 'none');
  const banner = document.createElement('div');
  banner.style.cssText = 'background:#0b1f3a;color:#fff;padding:14px 18px;border-bottom:4px solid #d4af37;border-radius:8px;margin-bottom:14px;';
  banner.innerHTML = '<div style="font-size:16px;font-weight:700;">Court of Appeal and High Court Monitoring System</div><div style="font-size:11px;color:#fde047;">Judiciary of the Republic of Kiribati &bull; Official Attendance &amp; Duty Report (' + todayStr() + ')</div>';
  el.prepend(banner);
  html2pdf().from(el).set({ margin: 0.35, filename: 'Court_Attendance_Report_' + todayStr() + '.pdf', html2canvas: { scale: 2, backgroundColor: '#ffffff' }, jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' } }).save().then(() => { banner.remove(); hiddenEls.forEach(x => x.style.display = ''); });
}
async function runThreeMonthReview() {
  const start90 = daysAgoStr(90), end90 = todayStr();
  const { data: att } = await db.from('attendance_logs').select('*').gte('log_date', start90).lte('log_date', end90);
  const { data: dut } = await db.from('daily_duties').select('*').gte('log_date', start90).lte('log_date', end90);
  lastReviewRows = visibleStaff.map(s => { const sAtt = (att || []).filter(a => a.staff_id === s.id), sDut = (dut || []).filter(d => d.staff_id === s.id), onT = sAtt.filter(a => a.status === 'On Time').length, lt = sAtt.filter(a => a.status === 'Late').length, abs = sAtt.filter(a => a.status === 'Absent').length, totalAttDays = onT + lt + abs, punctPct = totalAttDays > 0 ? Math.round((onT / totalAttDays) * 100) : 0, tDone = sDut.reduce((sum, x) => sum + countCompleted(x.completed_tasks), 0), tPoss = sDut.reduce((sum, x) => sum + x.total_tasks_available, 0), dutyPct = tPoss > 0 ? Math.round((tDone / tPoss) * 100) : 0, overall = Math.round((punctPct * 0.5) + (dutyPct * 0.5)); let rec = 'Retain - Strong Performer', cls = 'b-ontime'; if (totalAttDays === 0 && tPoss === 0) { rec = 'Insufficient 90d Data'; cls = 'b-pending'; } else if (overall < 50) { rec = 'Consider Termination / Formal Warning'; cls = 'b-late'; } else if (overall < 75) { rec = 'Probation Review / Counselling Needed'; cls = 'b-leave'; } return { name: s.full_name, unit: s.unit, role: s.role, punctPct, dutyPct, overall, rec, cls }; });
  document.getElementById('review-rows').innerHTML = lastReviewRows.map(r => '<tr><td><strong>' + r.name + '</strong></td><td>' + r.role + '<br><span style="font-size:0.75rem;color:var(--muted);">' + r.unit + '</span></td><td><strong>' + r.punctPct + '%</strong></td><td><strong>' + r.dutyPct + '%</strong></td><td style="font-size:1rem;font-weight:800;">' + r.overall + '%</td><td><span class="badge ' + r.cls + '">' + r.rec + '</span></td></tr>').join('');
}
async function loadAuditLogs() {
  const d = document.getElementById('audit-date-pick').value || todayStr();
  const { data } = await db.from('audit_logs').select('*').eq('log_date', d).order('created_at', { ascending: false });
  lastAuditRows = data || [];
  document.getElementById('audit-rows').innerHTML = lastAuditRows.map(r => '<tr style="' + (r.is_flagged ? 'background:#fef2f2;' : '') + '"><td style="font-family:monospace;">' + fmtTime(r.created_at) + '</td><td><strong>' + r.staff_name + '</strong></td><td><span class="badge ' + (r.is_flagged ? 'b-late' : r.action_type.includes('CLOCK') ? 'b-ontime' : 'b-pending') + '">' + r.action_type + '</span></td><td style="font-family:monospace;font-size:0.8rem;">' + r.device_id + '</td><td style="font-size:0.84rem;' + (r.is_flagged ? 'color:#991b1b;font-weight:700;' : '') + '">' + (r.details || '') + '</td></tr>').join('') || '<tr><td colspan="5" style="text-align:center;color:var(--muted);">No activity logs recorded for this date yet.</td></tr>';
}
function exportPeriodCSV() { const rows = [['Name','Unit','Role','Days Present','On Time','Late','Leave/Absent','Duties Done','Avg Duty %','Completed Tasks'], ...getSelectedReportRows().map(r => ['"' + r.name + '"', r.unit, '"' + r.role + '"', r.present, r.onT, r.lt, r.lv, r.tasksDone, r.avgPct + '%', '"' + (r.taskList || []).map(x => x.replace(/<[^>]+>/g, '')).join('; ').replace(/"/g,'""') + '"'])]; const a = document.createElement('a'); a.href = encodeURI('data:text/csv;charset=utf-8,' + rows.map(r => r.join(',')).join('\n')); a.download = 'Court_Period_Report_' + todayStr() + '.csv'; a.click(); }
function exportReviewCSV() { const rows = [['Name','Unit','Role','90d Punctuality','90d Duty Score','Overall Score','HR Recommendation'], ...lastReviewRows.map(r => ['"' + r.name + '"', r.unit, '"' + r.role + '"', r.punctPct + '%', r.dutyPct + '%', r.overall + '%', '"' + r.rec + '"'])]; const a = document.createElement('a'); a.href = encodeURI('data:text/csv;charset=utf-8,' + rows.map(r => r.join(',')).join('\n')); a.download = 'Court_3Month_Retention_Review_' + todayStr() + '.csv'; a.click(); }
function exportAuditCSV() { const d = document.getElementById('audit-date-pick').value || todayStr(), rows = [['Date','Time','Staff Name','Action','Device ID','Flagged','Details'], ...lastAuditRows.map(r => [r.log_date, fmtTime(r.created_at), '"' + r.staff_name + '"', r.action_type, r.device_id, r.is_flagged ? 'YES' : 'NO', '"' + (r.details || '').replace(/"/g,'""') + '"'])]; const a = document.createElement('a'); a.href = encodeURI('data:text/csv;charset=utf-8,' + rows.map(x => x.join(',')).join('\n')); a.download = 'Court_Audit_Logs_' + d + '.csv'; a.click(); }
document.getElementById('staff-pin-input').addEventListener('keydown', e => { if (e.key === 'Enter') signInStaff(); });
document.getElementById('pin-in').addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });
loadAll();







