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
let allStaff = [], visibleStaff = [], todayAtt = [], todayDuties = [], adminRole = null, currentStaff = null, lastReportRows = [], lastReviewRows = [], lastAuditRows = [], detectedAudioText = "";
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
function detectAudioDuration(input) {
const file = input.files && input.files, lbl = document.getElementById('ik-audio-detected');
if (!file) { detectedAudioText = ''; if (lbl) lbl.textContent = ''; updateDutyCounter(); return; }
const url = URL.createObjectURL(file), audioEl = new Audio(url);
audioEl.addEventListener('loadedmetadata', () => {
const secs = Math.round(audioEl.duration || 0);
const hrs = Math.floor(secs / 3600), mins = Math.floor((secs % 3600) / 60), remSecs = secs % 60;
detectedAudioText = hrs + 'h ' + mins + 'm ' + remSecs + 's';
if (lbl) lbl.textContent = 'Detected Full Duration: ' + detectedAudioText;
URL.revokeObjectURL(url);
updateDutyCounter();
});
}
async function uploadInterpreterFile(fileInputId, prefix) {
const inp = document.getElementById(fileInputId), file = inp && inp.files && inp.files;
if (!file) return '';
const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '');
const path = todayStr() + '/' + currentStaff.staff_id + '' + prefix + '' + Date.now() + '_' + cleanName;
const { error } = await db.storage.from('interpreter-files').upload(path, file, { upsert: true });
if (error) { alert('File upload warning: ' + error.message); return ''; }
const { data } = db.storage.from('interpreter-files').getPublicUrl(path);
return data?.publicUrl || '';
}
function fmtDutyItem(item) {
if (typeof item === 'string') return item + ' Completed';
const timeRange = (item.start || item.end) ? ' [' + (item.start || '--') + ' - ' + (item.end || '--') + ']' : '';
const cls = item.status === 'Completed' ? 'b-ontime' : 'b-leave';
const linkHtml = item.fileUrl ? ' [' + (item.fileLabel || 'Attachment') + ']' : '';
return item.task + '' + timeRange + ' ' + item.status + '' + linkHtml;
}
function countCompleted(arr) { return (arr || []).filter(x => typeof x === 'string' || x.status === 'Completed').length; }
function showMainTab(t) { document.getElementById('tab-kiosk').classList.toggle('hidden', t !== 'kiosk'); document.getElementById('tab-admin').classList.toggle('hidden', t !== 'admin'); document.getElementById('btn-kiosk').classList.toggle('active', t === 'kiosk'); document.getElementById('btn-admin').classList.toggle('active', t === 'admin'); }
function showSubTab(s) { ['daily','reports','review','directory','audit'].forEach(x => { document.getElementById('view-' + x).classList.toggle('hidden', x !== s); document.getElementById('sub-' + x).classList.toggle('active', x === s); }); if (s === 'reports') runPeriodReport(); if (s === 'review') runThreeMonthReview(); if (s === 'directory') renderDirectory(); if (s === 'audit') loadAuditLogs(); }
function toggleStaffPanel(p) { document.getElementById('panel-dut').classList.toggle('hidden'); }
async function signInStaff() {
const rawName = document.getElementById('staff-select').value.trim().toLowerCase(), pin = document.getElementById('staff-pin-input').value.trim(), lMsg = document.getElementById('login-msg');