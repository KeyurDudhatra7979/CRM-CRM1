/* ============================================================
   S.M. SECURITIES - Client Profile CRM  |  Application Logic
   Theme: Deep Navy #0B1D3A + Gold #D4A843 (relationship & revenue management)
   Pure HTML / CSS / JavaScript
   ============================================================ */

'use strict';

/* ---------------- Helpers ---------------- */
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function money(n) {
  n = Number(n) || 0;
  if (n >= 10000000) return '₹' + (n / 10000000).toFixed(2) + ' Cr';
  if (n >= 100000)   return '₹' + (n / 100000).toFixed(2) + ' L';
  if (n >= 1000)     return '₹' + (n / 1000).toFixed(1) + 'K';
  return '₹' + n.toFixed(0);
}
function pct(n) { return (Number(n) || 0).toFixed(1) + '%'; }
function dateStr(d) {
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt)) return String(d || '—');
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function shortDate(d) {
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt)) return String(d || '—');
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}
function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

/* ---------------- Authentication & role scope ---------------- */
const AUTH_USERS = [
  { username:'Admin',  password:'Admin123',  name:'Admin',  role:'admin',    displayRole:'Administrator',      branch:'Head Office', email:'admin@sminc.com',  title:'System Administrator' },
  { username:'Yagnik', password:'Yagnik123', name:'Yagnik', role:'employee', displayRole:'Relationship Manager', branch:'Mumbai',     email:'yagnik@sminc.com', title:'Relationship Manager' },
  { username:'Keyur',  password:'Keyur123',  name:'Keyur',  role:'employee', displayRole:'Relationship Manager', branch:'Delhi',      email:'keyur@sminc.com',  title:'Relationship Manager' },
  { username:'Harsh',  password:'Harsh123',  name:'Harsh',  role:'employee', displayRole:'Relationship Manager', branch:'Bangalore',  email:'harsh@sminc.com',  title:'Relationship Manager' }
];
const SESSION_KEY = 'smcrm_session';
let CURRENT_USER = null;

function isAdmin() { return !!CURRENT_USER && CURRENT_USER.role === 'admin'; }
function myName() { return CURRENT_USER ? CURRENT_USER.name : ''; }
function roleLabel() { return isAdmin() ? 'Admin' : 'Employee'; }

/* Every list renderer reads these helpers, so an employee only ever sees
   records assigned to them. Admin gets the complete dataset. */
function visibleLeads()        { return isAdmin() ? LEADS : LEADS.filter(l => l.rm === myName()); }
function visibleClients()      { return isAdmin() ? CLIENTS : CLIENTS.filter(c => c.rm === myName()); }
function visibleActivities()   { return isAdmin() ? ACTIVITIES : ACTIVITIES.filter(a => a.rm === myName()); }
function visibleMeetings()     { return isAdmin() ? MEETINGS : MEETINGS.filter(m => m.rm === myName()); }
function visibleCalls()        { return isAdmin() ? CALLS : CALLS.filter(c => c.rm === myName()); }
function visibleKYC()          { return isAdmin() ? KYC : KYC.filter(k => k.assigned === myName()); }
function visibleOpportunities(){ return isAdmin() ? OPPORTUNITIES : OPPORTUNITIES.filter(o => o.rm === myName()); }
function visibleTickets()      { return isAdmin() ? TICKETS : TICKETS.filter(t => t.assigned === myName()); }
function visibleTasks()        { return isAdmin() ? TASKS : TASKS.filter(t => t.assigned === myName()); }
function visiblePortfolio()    { return isAdmin() ? PORTFOLIO : PORTFOLIO.filter(p => p.rm === myName()); }
function visibleEscalations()  {
  if (isAdmin()) return ESCALATIONS;
  const mine = new Set(visibleClients().map(c => c.name));
  return ESCALATIONS.filter(e => e.raisedBy === myName() || mine.has(e.client));
}
function visiblePendingDocs() {
  if (isAdmin()) return PENDING_DOCS;
  const mine = new Set(visibleClients().map(c => c.name));
  return PENDING_DOCS.filter(p => mine.has(p.client));
}
function visibleIPO() {
  if (isAdmin()) return IPO_APPS;
  const mine = new Set(visibleClients().map(c => c.name));
  return IPO_APPS.filter(i => mine.has(i.client));
}
function canAccessClient(name) {
  return isAdmin() || visibleClients().some(c => c.name === name);
}

/* Badge helpers - map statuses to theme classes */
const STATUS_CLASS = {
  'New': 'badge-primary', 'Contacted': 'badge-info', 'Interested': 'badge-gold',
  'Qualified': 'badge-purple', 'Follow-up': 'badge-warning', 'KYC Started': 'badge-warning',
  'KYC Completed': 'badge-success', 'Account Opened': 'badge-success', 'Activated': 'badge-success',
  'Converted': 'badge-success', 'Lost': 'badge-danger', 'Active': 'badge-success',
  'Inactive': 'badge-danger', 'Pending': 'badge-warning', 'In Progress': 'badge-info',
  'Completed': 'badge-success', 'Overdue': 'badge-danger', 'Open': 'badge-warning',
  'Assigned': 'badge-info', 'Pending Client': 'badge-gold', 'Resolved': 'badge-success',
  'Closed': 'badge-danger', 'Applied': 'badge-info', 'Mandate Pending': 'badge-warning',
  'Allotted': 'badge-success', 'Rejected': 'badge-danger', 'Refunded': 'badge-gold',
  'Approved': 'badge-success', 'Not Started': 'badge-danger', 'Documents Pending': 'badge-warning',
  'KYC In Progress': 'badge-info', 'KYC Submitted': 'badge-purple', 'KYC Rejected': 'badge-danger',
  'Ready to Trade': 'badge-success', 'Fulfilment Ready': 'badge-gold', 'Application Started': 'badge-warning',
  'Application Submitted': 'badge-info', 'Lead': 'badge-primary', 'Won': 'badge-success',
  'Created': 'badge-primary', 'Discussion': 'badge-info', 'Proposal': 'badge-purple',
  'Documentation': 'badge-warning', 'Investment': 'badge-gold', 'Existing': 'badge-success',
  'Interested ': 'badge-info'
};
const PRIORITY_CLASS = {
  'Critical': 'badge-danger', 'High': 'badge-warning', 'Medium': 'badge-info', 'Low': 'badge-primary'
};

function statusBadge(s) {
  const cls = STATUS_CLASS[s] || 'badge-primary';
  return `<span class="badge ${cls}">${esc(s)}</span>`;
}
function priorityBadge(p) {
  const cls = PRIORITY_CLASS[p] || 'badge-primary';
  return `<span class="badge ${cls}">${esc(p)}</span>`;
}
function scoreBadge(score) {
  const cls = score >= 80 ? 'badge-success' : score >= 60 ? 'badge-gold' : score >= 40 ? 'badge-info' : 'badge-danger';
  return `<span class="badge ${cls}">${score}</span>`;
}
function recommendationBadge(value) {
  const worth = value === 'Worth Applying';
  return `<span class="badge ipo-recommendation ${worth ? 'badge-worth' : 'badge-not-worth'}" title="${esc(value || '')}">
    <i class="fas ${worth ? 'fa-circle-check' : 'fa-circle-xmark'}"></i> ${esc(value || 'Not set')}
  </span>`;
}

/* Action button groups */
function actionBtns(id, type) {
  const view = type === 'lead'
    ? `<button class="btn btn-sm btn-info" title="View" onclick="openLeadModal('${id}')"><i class="fas fa-eye"></i></button>`
    : `<button class="btn btn-sm btn-info" title="View" onclick="viewClient360('${id}')"><i class="fas fa-eye"></i></button>`;
  const edit = `<button class="btn btn-sm btn-secondary" title="Edit" onclick="editItem('${type}','${id}')"><i class="fas fa-edit"></i></button>`;
  const del  = `<button class="btn btn-sm btn-danger" title="Delete" onclick="deleteItem('${type}','${id}')"><i class="fas fa-trash"></i></button>`;
  return `<div style="display:flex;gap:4px">${view}${edit}${del}</div>`;
}

/* ---------------- Data ---------------- */
const RM_LIST = [
  { id: 'EMP001', name: 'Yagnik', branch: 'Mumbai',    email: 'yagnik@sminc.com', mobile: '+91 98200 11001', role: 'RM', joiningDate: '2019-04-12', status: 'Active' },
  { id: 'EMP002', name: 'Keyur',  branch: 'Delhi',     email: 'keyur@sminc.com',  mobile: '+91 98100 22002', role: 'RM', joiningDate: '2020-07-01', status: 'Active' },
  { id: 'EMP003', name: 'Harsh',  branch: 'Bangalore', email: 'harsh@sminc.com',  mobile: '+91 99000 33003', role: 'RM', joiningDate: '2018-01-20', status: 'Active' }
];
const OTHER_EMPLOYEES = [];

const LEADS = [
  { id:'LD1001', date:'2026-11-27', name:'Arjun Kapoor',   mobile:'+91 98765 10001', email:'arjun.kapoor@gmail.com',  city:'Mumbai',    source:'Referral',        type:'New',      products:['Equity','Mutual Funds'], rm:'Yagnik', priority:'High',   status:'Qualified',    expectedValue:1500000, nextFollowup:'2026-11-29', score:88 },
  { id:'LD1002', date:'2026-11-26', name:'Meera Joshi',    mobile:'+91 98765 10002', email:'meera.joshi@gmail.com',   city:'Delhi',     source:'Website',         type:'New',      products:['IPO','Demat'],           rm:'Keyur',  priority:'Medium', status:'Contacted',    expectedValue:500000,  nextFollowup:'2026-11-30', score:64 },
  { id:'LD1003', date:'2026-11-25', name:'Sanjay Reddy',   mobile:'+91 98765 10003', email:'sanjay.reddy@outlook.com',city:'Bangalore', source:'Social Media',    type:'New',      products:['F&O','Commodity'],       rm:'Harsh',   priority:'High',   status:'Interested',   expectedValue:2500000, nextFollowup:'2026-11-28', score:76 },
  { id:'LD1004', date:'2026-11-24', name:'Ritu Agarwal',   mobile:'+91 98765 10004', email:'ritu.agarwal@gmail.com',  city:'Chennai',   source:'Existing Client', type:'Existing', products:['PMS','Mutual Funds'],    rm:'Yagnik',   priority:'High',   status:'KYC Started',  expectedValue:5000000, nextFollowup:'2026-12-02', score:92 },
  { id:'LD1005', date:'2026-11-23', name:'Karan Malhotra', mobile:'+91 98765 10005', email:'karan.malhotra@gmail.com',city:'Mumbai',    source:'Walk-in',         type:'New',      products:['Life Insurance'],        rm:'Keyur', priority:'Low',    status:'New',          expectedValue:300000,  nextFollowup:'2026-12-01', score:38 },
  { id:'LD1006', date:'2026-11-22', name:'Ananya Pillai',  mobile:'+91 98765 10006', email:'ananya.pillai@gmail.com', city:'Bangalore', source:'Digital Campaign',type:'New',      products:['Mutual Funds','SIP'],    rm:'Harsh',   priority:'Medium', status:'Follow-up',    expectedValue:800000,  nextFollowup:'2026-11-28', score:57 },
  { id:'LD1007', date:'2026-11-21', name:'Rakesh Bhatia',  mobile:'+91 98765 10007', email:'rakesh.bhatia@gmail.com', city:'Delhi',     source:'Calling',         type:'New',      products:['Equity','Demat'],        rm:'Harsh',   priority:'Medium', status:'Qualified',    expectedValue:1200000, nextFollowup:'2026-12-03', score:71 },
  { id:'LD1008', date:'2026-11-20', name:'Divya Menon',    mobile:'+91 98765 10008', email:'divya.menon@gmail.com',   city:'Chennai',   source:'Seminar/Webinar', type:'New',      products:['IPO'],                   rm:'Yagnik',   priority:'Low',    status:'Lost',         expectedValue:200000,  nextFollowup:'',           score:22 },
  { id:'LD1009', date:'2026-11-19', name:'Nikhil Shah',    mobile:'+91 98765 10009', email:'nikhil.shah@gmail.com',   city:'Mumbai',    source:'Angel One Referral',type:'New',    products:['F&O','Currency'],        rm:'Yagnik', priority:'High',   status:'KYC Completed',expectedValue:3500000, nextFollowup:'2026-12-05', score:95 },
  { id:'LD1010', date:'2026-11-18', name:'Shreya Kulkarni',mobile:'+91 98765 10010', email:'shreya.k@gmail.com',      city:'Bangalore', source:'Employee Referral',type:'New',    products:['Mutual Funds'],          rm:'Harsh',   priority:'Medium', status:'Account Opened',expectedValue:650000, nextFollowup:'2026-12-10', score:84 },
  { id:'LD1011', date:'2026-11-17', name:'Manish Tiwari',  mobile:'+91 98765 10011', email:'manish.tiwari@gmail.com', city:'Delhi',     source:'Referral',        type:'New',      products:['Equity','IPO'],          rm:'Keyur',  priority:'High',   status:'Converted',    expectedValue:1800000, nextFollowup:'',           score:100 },
  { id:'LD1012', date:'2026-11-16', name:'Farhan Sheikh',  mobile:'+91 98765 10012', email:'farhan.sheikh@gmail.com', city:'Mumbai',    source:'Website',         type:'New',      products:['General Insurance'],    rm:'Keyur', priority:'Low',    status:'Contacted',    expectedValue:150000,  nextFollowup:'2026-11-29', score:41 }
];

const CLIENTS = [
  { id:'CL2001', name:'Arjun Kapoor',   mobile:'+91 98765 10001', email:'arjun.kapoor@gmail.com',   city:'Mumbai',    segment:'A', rm:'Yagnik', since:'2021-03-14', status:'Active',   products:['Equity','Mutual Funds','PMS'], revenue:185000, lastActivity:'2026-11-26' },
  { id:'CL2002', name:'Meera Joshi',    mobile:'+91 98765 10002', email:'meera.joshi@gmail.com',    city:'Delhi',     segment:'B', rm:'Keyur',  since:'2022-08-02', status:'Active',   products:['IPO','Demat','Mutual Funds'], revenue:92000,  lastActivity:'2026-11-27' },
  { id:'CL2003', name:'Sanjay Reddy',   mobile:'+91 98765 10003', email:'sanjay.reddy@outlook.com', city:'Bangalore', segment:'A', rm:'Harsh',   since:'2020-01-19', status:'Active',   products:['F&O','Commodity','Equity'], revenue:268000, lastActivity:'2026-11-25' },
  { id:'CL2004', name:'Ritu Agarwal',   mobile:'+91 98765 10004', email:'ritu.agarwal@gmail.com',   city:'Chennai',   segment:'A', rm:'Yagnik',   since:'2019-11-05', status:'Active',   products:['PMS','Mutual Funds','SIP'], revenue:340000, lastActivity:'2026-11-27' },
  { id:'CL2005', name:'Karan Malhotra', mobile:'+91 98765 10005', email:'karan.malhotra@gmail.com', city:'Mumbai',    segment:'C', rm:'Keyur', since:'2024-02-11', status:'Active',   products:['Life Insurance'], revenue:38000, lastActivity:'2026-11-20' },
  { id:'CL2006', name:'Ananya Pillai',  mobile:'+91 98765 10006', email:'ananya.pillai@gmail.com',  city:'Bangalore', segment:'B', rm:'Harsh',   since:'2023-06-23', status:'Active',   products:['Mutual Funds','SIP'], revenue:76000, lastActivity:'2026-11-24' },
  { id:'CL2007', name:'Rakesh Bhatia',  mobile:'+91 98765 10007', email:'rakesh.bhatia@gmail.com',  city:'Delhi',     segment:'B', rm:'Harsh',   since:'2022-12-01', status:'Active',   products:['Equity','Demat'], revenue:118000, lastActivity:'2026-11-23' },
  { id:'CL2008', name:'Nikhil Shah',    mobile:'+91 98765 10009', email:'nikhil.shah@gmail.com',    city:'Mumbai',    segment:'A', rm:'Yagnik', since:'2026-11-20', status:'Active',   products:['F&O','Currency','Equity'], revenue:210000, lastActivity:'2026-11-27' },
  { id:'CL2009', name:'Shreya Kulkarni',mobile:'+91 98765 10010', email:'shreya.k@gmail.com',       city:'Bangalore', segment:'B', rm:'Harsh',   since:'2026-11-19', status:'Active',   products:['Mutual Funds'], revenue:54000, lastActivity:'2026-11-26' },
  { id:'CL2010', name:'Manish Tiwari',  mobile:'+91 98765 10011', email:'manish.tiwari@gmail.com',  city:'Delhi',     segment:'A', rm:'Keyur',  since:'2026-11-18', status:'Active',   products:['Equity','IPO'], revenue:156000, lastActivity:'2026-11-22' },
  { id:'CL2011', name:'Deepak Chawla',  mobile:'+91 98765 20011', email:'deepak.chawla@gmail.com',  city:'Kolkata',   segment:'D', rm:'Keyur', since:'2018-05-30', status:'Inactive', products:['Equity'], revenue:12000, lastActivity:'2026-08-14' },
  { id:'CL2012', name:'Lakshmi Narayan',mobile:'+91 98765 20012', email:'lakshmi.n@gmail.com',      city:'Chennai',   segment:'C', rm:'Yagnik',   since:'2023-09-17', status:'Active',   products:['Mutual Funds','Life Insurance'], revenue:48000, lastActivity:'2026-11-21' }
];

/* Address, PAN and personal KYC details for each client */
const CLIENT_DETAILS = [
  { id:'CL2001', pan:'AKZPK4821M', aadhaar:'782145963201', address:'12, Marine Drive, Fort', state:'Maharashtra', pincode:'400001', dob:'1982-05-14', gender:'Male', occupation:'Businessman', employer:'Self-employed', annualIncome:2400000, riskProfile:'Moderate', investmentExperience:'Advanced', panStatus:'Verified' },
  { id:'CL2002', pan:'MZJPS7394K', aadhaar:'451278963014', address:'45, Connaught Place, Block B', state:'Delhi', pincode:'110001', dob:'1990-09-22', gender:'Female', occupation:'Professional', employer:'Infosys Ltd.', annualIncome:1450000, riskProfile:'Moderate', investmentExperience:'Intermediate', panStatus:'Verified' },
  { id:'CL2003', pan:'SRQPS1568D', aadhaar:'983652147809', address:'8, Indiranagar 12th Main', state:'Karnataka', pincode:'560038', dob:'1978-02-05', gender:'Male', occupation:'Software Engineer', employer:'Google India', annualIncome:3200000, riskProfile:'Aggressive', investmentExperience:'Advanced', panStatus:'Verified' },
  { id:'CL2004', pan:'RAPKS9047F', aadhaar:'629845130772', address:'21, Boat Club Road, RA Puram', state:'Tamil Nadu', pincode:'600028', dob:'1988-11-30', gender:'Female', occupation:'Doctor', employer:'Apollo Hospitals', annualIncome:2750000, riskProfile:'Moderate', investmentExperience:'Intermediate', panStatus:'Verified' },
  { id:'CL2005', pan:'KMMKP3372Q', aadhaar:'315874269001', address:'7, Bandra West, Linking Road', state:'Maharashtra', pincode:'400050', dob:'1995-07-18', gender:'Male', occupation:'Salaried', employer:'HDFC Bank', annualIncome:820000, riskProfile:'Conservative', investmentExperience:'Beginner', panStatus:'Pending' },
  { id:'CL2006', pan:'APPIL6619B', aadhaar:'874125630948', address:'33, Jayanagar 4th Block', state:'Karnataka', pincode:'560011', dob:'1992-03-12', gender:'Female', occupation:'Teacher', employer:'Christ University', annualIncome:960000, riskProfile:'Conservative', investmentExperience:'Intermediate', panStatus:'Verified' },
  { id:'CL2007', pan:'RBHKS2285N', aadhaar:'562301984715', address:'19, Greater Kailash Part 1', state:'Delhi', pincode:'110048', dob:'1985-12-08', gender:'Male', occupation:'Consultant', employer:'Self-employed', annualIncome:1850000, riskProfile:'Aggressive', investmentExperience:'Intermediate', panStatus:'Verified' },
  { id:'CL2008', pan:'NSHKH7741A', aadhaar:'901236785420', address:'4, Worli Sea Face, N A Sawant Marg', state:'Maharashtra', pincode:'400018', dob:'1989-06-25', gender:'Male', occupation:'Trader', employer:'Self-employed', annualIncome:4100000, riskProfile:'Aggressive', investmentExperience:'Advanced', panStatus:'Verified' },
  { id:'CL2009', pan:'SKKLP5193T', aadhaar:'738214569003', address:'15, Whitefield, Hope Farm Road', state:'Karnataka', pincode:'560066', dob:'1994-01-17', gender:'Female', occupation:'Analyst', employer:'Accenture', annualIncome:1100000, riskProfile:'Moderate', investmentExperience:'Beginner', panStatus:'Pending' },
  { id:'CL2010', pan:'MTIWP8846J', aadhaar:'412785963027', address:'28, Vasant Kunj, Sector C', state:'Delhi', pincode:'110070', dob:'1981-10-04', gender:'Male', occupation:'Businessman', employer:'Self-employed', annualIncome:3550000, riskProfile:'Moderate', investmentExperience:'Advanced', panStatus:'Verified' },
  { id:'CL2011', pan:'DCHKP6073C', aadhaar:'296314785061', address:'6, Park Street, Near Mullick Bazar', state:'West Bengal', pincode:'700016', dob:'1974-08-19', gender:'Male', occupation:'Retired', employer:'—', annualIncome:420000, riskProfile:'Conservative', investmentExperience:'Beginner', panStatus:'Verified' },
  { id:'CL2012', pan:'LNKPS4408H', aadhaar:'835947120668', address:'10, Adyar, Besant Nagar Road', state:'Tamil Nadu', pincode:'600090', dob:'1987-04-28', gender:'Female', occupation:'Entrepreneur', employer:'Self-employed', annualIncome:1620000, riskProfile:'Moderate', investmentExperience:'Intermediate', panStatus:'Verified' }
];
CLIENTS.forEach(c => Object.assign(c, CLIENT_DETAILS.find(d => d.id === c.id) || {}));

const ACTIVITIES = [
  { id:'AC3001', date:'2026-11-27', time:'09:30', type:'Call',              client:'Arjun Kapoor',    rm:'Yagnik', purpose:'Portfolio review',      outcome:'Discussed rebalancing',   nextAction:'Send proposal',        nextFollowup:'2026-11-29', priority:'High' },
  { id:'AC3002', date:'2026-11-27', time:'10:15', type:'Meeting',           client:'Ritu Agarwal',    rm:'Yagnik',   purpose:'PMS onboarding',        outcome:'Docs collected',          nextAction:'KYC verification',     nextFollowup:'2026-11-28', priority:'High' },
  { id:'AC3003', date:'2026-11-27', time:'11:00', type:'WhatsApp',          client:'Sanjay Reddy',    rm:'Harsh',   purpose:'F&O margin update',     outcome:'Client acknowledged',     nextAction:'Share margin report',  nextFollowup:'2026-11-30', priority:'Medium' },
  { id:'AC3004', date:'2026-11-27', time:'12:30', type:'Email',             client:'Meera Joshi',     rm:'Keyur',  purpose:'IPO allotment update',  outcome:'Awaiting response',       nextAction:'Follow up',            nextFollowup:'2026-11-29', priority:'Medium' },
  { id:'AC3005', date:'2026-11-26', time:'15:00', type:'Video Meeting',     client:'Nikhil Shah',     rm:'Yagnik', purpose:'New account welcome',   outcome:'Account activated',       nextAction:'Cross-sell MF',        nextFollowup:'2026-12-03', priority:'High' },
  { id:'AC3006', date:'2026-11-26', time:'16:30', type:'Follow-up',         client:'Karan Malhotra',  rm:'Keyur', purpose:'Insurance quote',       outcome:'Quote shared',            nextAction:'Confirm coverage',     nextFollowup:'2026-11-30', priority:'Low' },
  { id:'AC3007', date:'2026-11-25', time:'10:00', type:'Portfolio Review',  client:'Ritu Agarwal',    rm:'Yagnik',   purpose:'Quarterly review',      outcome:'Happy with returns',      nextAction:'Schedule next review', nextFollowup:'2026-12-20', priority:'Medium' },
  { id:'AC3008', date:'2026-11-25', time:'14:00', type:'Complaint',         client:'Deepak Chawla',   rm:'Keyur', purpose:'Login issue',           outcome:'Escalated to tech',       nextAction:'Tech callback',        nextFollowup:'2026-11-28', priority:'Critical' },
  { id:'AC3009', date:'2026-11-24', time:'11:45', type:'KYC Follow-up',     client:'Shreya Kulkarni', rm:'Harsh',   purpose:'Pending PAN document',  outcome:'Will share today',        nextAction:'Verify document',      nextFollowup:'2026-11-28', priority:'High' },
  { id:'AC3010', date:'2026-11-24', time:'16:00', type:'Product Discussion',client:'Rakesh Bhatia',   rm:'Harsh',   purpose:'SIP recommendation',    outcome:'Interested in SIP',       nextAction:'Send SIP form',        nextFollowup:'2026-12-01', priority:'Medium' },
  { id:'AC3011', date:'2026-11-23', time:'09:45', type:'Service Request',   client:'Lakshmi Narayan', rm:'Yagnik',   purpose:'Nominee update',        outcome:'Form submitted',          nextAction:'Track status',         nextFollowup:'2026-12-02', priority:'Low' },
  { id:'AC3012', date:'2026-11-22', time:'13:00', type:'Call',              client:'Manish Tiwari',   rm:'Keyur',  purpose:'IPO application help',  outcome:'Application completed',   nextAction:'Track allotment',      nextFollowup:'2026-11-29', priority:'Medium' }
];

const MEETINGS = [
  { id:'MT4001', date:'2026-11-28', time:'10:00', client:'Arjun Kapoor',  rm:'Yagnik', type:'In-person', agenda:'Annual portfolio review', status:'Scheduled' },
  { id:'MT4002', date:'2026-11-28', time:'14:30', client:'Ritu Agarwal',  rm:'Yagnik',   type:'Video',     agenda:'PMS onboarding',          status:'Confirmed' },
  { id:'MT4003', date:'2026-11-29', time:'11:00', client:'Nikhil Shah',   rm:'Yagnik', type:'In-person', agenda:'F&O strategy discussion', status:'Scheduled' },
  { id:'MT4004', date:'2026-11-30', time:'16:00', client:'Meera Joshi',   rm:'Keyur',  type:'Video',     agenda:'IPO portfolio planning',  status:'Scheduled' },
  { id:'MT4005', date:'2026-11-26', time:'15:00', client:'Sanjay Reddy',  rm:'Harsh',   type:'In-person', agenda:'Commodity hedging',       status:'Completed' }
];

const CALLS = [
  { id:'CL5001', date:'2026-11-27', time:'09:30', client:'Arjun Kapoor',   rm:'Yagnik', direction:'Outbound', duration:'12 min', purpose:'Portfolio review',   outcome:'Positive' },
  { id:'CL5002', date:'2026-11-27', time:'10:45', client:'Meera Joshi',    rm:'Keyur',  direction:'Inbound',  duration:'6 min',  purpose:'IPO query',          outcome:'Resolved' },
  { id:'CL5003', date:'2026-11-26', time:'16:30', client:'Karan Malhotra', rm:'Keyur', direction:'Outbound', duration:'9 min',  purpose:'Insurance quote',    outcome:'Follow-up' },
  { id:'CL5004', date:'2026-11-25', time:'14:00', client:'Deepak Chawla',  rm:'Keyur', direction:'Inbound',  duration:'15 min', purpose:'Login complaint',    outcome:'Escalated' },
  { id:'CL5005', date:'2026-11-24', time:'11:45', client:'Shreya Kulkarni',rm:'Harsh',   direction:'Outbound', duration:'5 min',  purpose:'KYC document chase', outcome:'Promised' }
];

const KYC = [
  { id:'KY6001', client:'Ritu Agarwal',    kycStatus:'Documents Pending', accountStatus:'Application Started',   pendingReason:'Address proof missing', documents:'4/6', submitted:'2026-11-24', assigned:'Yagnik' },
  { id:'KY6002', client:'Nikhil Shah',     kycStatus:'KYC Completed',     accountStatus:'Ready to Trade',        pendingReason:'—',                     documents:'6/6', submitted:'2026-11-20', assigned:'Yagnik' },
  { id:'KY6003', client:'Shreya Kulkarni', kycStatus:'KYC In Progress',   accountStatus:'Application Submitted', pendingReason:'PAN verification',      documents:'5/6', submitted:'2026-11-25', assigned:'Yagnik' },
  { id:'KY6004', client:'Karan Malhotra',  kycStatus:'Not Started',       accountStatus:'Lead',                  pendingReason:'KYC not initiated',     documents:'0/6', submitted:'—',          assigned:'Keyur' },
  { id:'KY6005', client:'Meera Joshi',     kycStatus:'KYC Completed',     accountStatus:'Active',                pendingReason:'—',                     documents:'6/6', submitted:'2022-07-28', assigned:'Yagnik' },
  { id:'KY6006', client:'Sanjay Reddy',    kycStatus:'KYC Rejected',      accountStatus:'Rejected',              pendingReason:'Signature mismatch',    documents:'6/6', submitted:'2026-11-18', assigned:'Yagnik' },
  { id:'KY6007', client:'Ananya Pillai',   kycStatus:'KYC Submitted',     accountStatus:'Fulfilment Ready',      pendingReason:'Awaiting approval',     documents:'6/6', submitted:'2026-11-26', assigned:'Yagnik' },
  { id:'KY6008', client:'Lakshmi Narayan', kycStatus:'Documents Pending', accountStatus:'In Progress',           pendingReason:'Bank proof pending',    documents:'5/6', submitted:'2026-11-22', assigned:'Keyur' },
  { id:'KY6009', client:'Rakesh Bhatia',   kycStatus:'KYC Completed',     accountStatus:'Active',                pendingReason:'—',                     documents:'6/6', submitted:'2022-11-15', assigned:'Yagnik' },
  { id:'KY6010', client:'Arjun Kapoor',    kycStatus:'KYC Completed',     accountStatus:'Active',                pendingReason:'—',                     documents:'6/6', submitted:'2021-03-10', assigned:'Yagnik' }
];

const PENDING_DOCS = [
  { id:'PD7001', client:'Ritu Agarwal',    doc:'Address Proof (Aadhaar)', status:'Pending',  requested:'2026-11-24', followups:3 },
  { id:'PD7002', client:'Shreya Kulkarni', doc:'PAN Card copy',           status:'Pending',  requested:'2026-11-25', followups:2 },
  { id:'PD7003', client:'Lakshmi Narayan', doc:'Bank Statement',          status:'Overdue',  requested:'2026-11-18', followups:4 },
  { id:'PD7004', client:'Karan Malhotra',  doc:'Photograph',              status:'Pending',  requested:'2026-11-26', followups:1 },
  { id:'PD7005', client:'Ananya Pillai',   doc:'Nominee Declaration',     status:'Received', requested:'2026-11-20', followups:0 }
];

const PRODUCTS = [
  { code:'EQ001', name:'Equity Trading',        category:'Trading',         subCategory:'Equity',        description:'Cash market equity broking',       pricing:'Percentage', status:'Active' },
  { code:'FD002', name:'Futures & Options',     category:'Trading',         subCategory:'F&O',           description:'Derivatives trading segment',      pricing:'Percentage', status:'Active' },
  { code:'CD003', name:'Commodity Trading',     category:'Trading',         subCategory:'Commodity',     description:'MCX commodity trading',            pricing:'Percentage', status:'Active' },
  { code:'CR004', name:'Currency Trading',      category:'Trading',         subCategory:'Currency',      description:'Currency futures and options',     pricing:'Percentage', status:'Active' },
  { code:'MF005', name:'Mutual Funds',          category:'Investment',      subCategory:'Mutual Funds',  description:'Advisory and distribution of MFs', pricing:'Flat',       status:'Active' },
  { code:'SP006', name:'SIP Plans',             category:'Investment',      subCategory:'SIP',           description:'Systematic investment plans',      pricing:'Flat',       status:'Active' },
  { code:'IP007', name:'IPO Investment',        category:'Investment',      subCategory:'IPO',           description:'Primary market IPO applications',  pricing:'Flat',       status:'Active' },
  { code:'PM008', name:'Portfolio Management',  category:'Investment',      subCategory:'PMS',           description:'Discretionary portfolio services', pricing:'Tiered',     status:'Active' },
  { code:'LI009', name:'Life Insurance',        category:'Insurance',       subCategory:'Life',          description:'Term and endowment plans',         pricing:'Percentage', status:'Active' },
  { code:'GI010', name:'General Insurance',     category:'Insurance',       subCategory:'General',       description:'Health, motor and travel cover',   pricing:'Percentage', status:'Active' },
  { code:'DM011', name:'Demat Account',         category:'Other Services',  subCategory:'Demat',         description:'Depository account services',      pricing:'Flat',       status:'Active' },
  { code:'PN012', name:'PAN Services',          category:'Other Services',  subCategory:'PAN',           description:'PAN application and correction',   pricing:'Flat',       status:'Inactive' },
  { code:'LS013', name:'Loan Against Securities',category:'Other Services', subCategory:'LAS',           description:'Loans against pledged securities', pricing:'Custom',     status:'Active' }
];

const OPPORTUNITIES = [
  { id:'OP8001', client:'Arjun Kapoor',    product:'Portfolio Management', stage:'Proposal',      value:2500000, probability:70, expectedClose:'2026-12-15', rm:'Yagnik', nextAction:'Present PMS deck' },
  { id:'OP8002', client:'Meera Joshi',     product:'IPO Investment',       stage:'Documentation', value:500000,  probability:85, expectedClose:'2026-12-05', rm:'Keyur',  nextAction:'Collect mandate' },
  { id:'OP8003', client:'Sanjay Reddy',    product:'Futures & Options',    stage:'Discussion',    value:1200000, probability:45, expectedClose:'2026-12-20', rm:'Harsh',   nextAction:'Risk profiling' },
  { id:'OP8004', client:'Ritu Agarwal',    product:'Mutual Funds',         stage:'Investment',    value:1800000, probability:90, expectedClose:'2026-12-01', rm:'Yagnik',   nextAction:'Allocate SIP' },
  { id:'OP8005', client:'Karan Malhotra',  product:'Life Insurance',       stage:'Interested',    value:300000,  probability:55, expectedClose:'2026-12-10', rm:'Keyur', nextAction:'Share quote' },
  { id:'OP8006', client:'Ananya Pillai',   product:'SIP Plans',            stage:'Won',           value:600000,  probability:100,expectedClose:'2026-11-24', rm:'Harsh',   nextAction:'Onboard SIP' },
  { id:'OP8007', client:'Rakesh Bhatia',   product:'SIP Plans',            stage:'Proposal',      value:450000,  probability:65, expectedClose:'2026-12-18', rm:'Harsh',   nextAction:'Send SIP form' },
  { id:'OP8008', client:'Nikhil Shah',     product:'Commodity Trading',    stage:'Created',       value:900000,  probability:30, expectedClose:'2027-01-05', rm:'Yagnik', nextAction:'Initial call' },
  { id:'OP8009', client:'Shreya Kulkarni', product:'Mutual Funds',         stage:'Documentation', value:350000,  probability:80, expectedClose:'2026-12-08', rm:'Harsh',   nextAction:'Verify docs' },
  { id:'OP8010', client:'Manish Tiwari',   product:'Loan Against Securities',stage:'Lost',        value:1000000, probability:0,  expectedClose:'2026-11-15', rm:'Keyur',  nextAction:'Closed - lost' }
];

const IPO_APPS = [
  { id:'IP9001', ipoName:'NexGen Tech IPO',   client:'Arjun Kapoor',    date:'2026-11-25', amount:150000, quantity:100, upi:'UPI - HDFC',  mandate:'Approved', status:'Allotted',       allotment:'50 shares', refund:'—' },
  { id:'IP9002', ipoName:'Green Energy Ltd',  client:'Meera Joshi',     date:'2026-11-24', amount:99000,  quantity:66,  upi:'UPI - ICICI', mandate:'Approved', status:'Applied',        allotment:'Pending',   refund:'—' },
  { id:'IP9003', ipoName:'Bharat Infra IPO',  client:'Sanjay Reddy',    date:'2026-11-23', amount:210000, quantity:140, upi:'UPI - SBI',   mandate:'Pending',  status:'Mandate Pending',allotment:'Pending',   refund:'—' },
  { id:'IP9004', ipoName:'FinServe Bank IPO', client:'Ritu Agarwal',    date:'2026-11-22', amount:300000, quantity:200, upi:'UPI - Axis',  mandate:'Approved', status:'Rejected',       allotment:'Not allotted', refund:'Processed' },
  { id:'IP9005', ipoName:'NexGen Tech IPO',   client:'Nikhil Shah',     date:'2026-11-25', amount:450000, quantity:300, upi:'UPI - HDFC',  mandate:'Approved', status:'Allotted',       allotment:'150 shares',refund:'—' },
  { id:'IP9006', ipoName:'MediCare Plus IPO', client:'Shreya Kulkarni', date:'2026-11-21', amount:120000, quantity:80,  upi:'UPI - Kotak', mandate:'Rejected', status:'Rejected',       allotment:'Not allotted', refund:'Pending' },
  { id:'IP9007', ipoName:'Green Energy Ltd',  client:'Manish Tiwari',   date:'2026-11-24', amount:180000, quantity:120, upi:'UPI - HDFC',  mandate:'Approved', status:'Applied',        allotment:'Pending',   refund:'—' },
  { id:'IP9008', ipoName:'Bharat Infra IPO',  client:'Rakesh Bhatia',   date:'2026-11-23', amount:75000,  quantity:50,  upi:'UPI - SBI',   mandate:'Approved', status:'Refunded',       allotment:'Not allotted', refund:'Processed' }
];
/* Recommendation is an IPO-level view, applied to every application for that issue. */
const IPO_RECOMMENDATIONS = {
  'NexGen Tech IPO':  'Worth Applying',
  'Green Energy Ltd': 'Worth Applying',
  'Bharat Infra IPO': 'Not Worth Applying',
  'FinServe Bank IPO':'Not Worth Applying',
  'MediCare Plus IPO':'Worth Applying'
};
IPO_APPS.forEach(i => { if (!i.recommendation) i.recommendation = IPO_RECOMMENDATIONS[i.ipoName] || 'Worth Applying'; });

const TICKETS = [
  { id:'TK1001', client:'Deepak Chawla',  type:'Complaint', category:'Technical', priority:'Critical', assigned:'Keyur',   raised:'2026-11-25', sla:24, status:'In Progress', resolution:'' },
  { id:'TK1002', client:'Ritu Agarwal',   type:'Request',   category:'KYC',       priority:'High',     assigned:'Yagnik',    raised:'2026-11-26', sla:48, status:'Assigned',    resolution:'' },
  { id:'TK1003', client:'Meera Joshi',    type:'Query',     category:'IPO',       priority:'Medium',   assigned:'Keyur',   raised:'2026-11-27', sla:24, status:'Open',        resolution:'' },
  { id:'TK1004', client:'Sanjay Reddy',   type:'Complaint', category:'Trading',   priority:'High',     assigned:'Keyur',   raised:'2026-11-24', sla:12, status:'Pending Client', resolution:'' },
  { id:'TK1005', client:'Lakshmi Narayan',type:'Request',   category:'Account',   priority:'Low',      assigned:'Harsh',    raised:'2026-11-22', sla:72, status:'Resolved',    resolution:'Nominee updated' },
  { id:'TK1006', client:'Karan Malhotra', type:'Query',     category:'Billing',   priority:'Medium',   assigned:'Harsh',    raised:'2026-11-26', sla:48, status:'In Progress', resolution:'' },
  { id:'TK1007', client:'Nikhil Shah',    type:'Request',   category:'Portfolio', priority:'High',     assigned:'Keyur',   raised:'2026-11-27', sla:24, status:'Open',        resolution:'' },
  { id:'TK1008', client:'Ananya Pillai',  type:'Complaint', category:'Technical', priority:'Critical', assigned:'Keyur',   raised:'2026-11-23', sla:8,  status:'Closed',      resolution:'App issue fixed' }
];

const TASKS = [
  { id:'TS2001', title:'Send PMS proposal to Arjun Kapoor', type:'Follow-up',      client:'Arjun Kapoor',   assigned:'Yagnik', priority:'High',     due:'2026-11-28', status:'Pending',     description:'Prepare and share PMS proposal deck.' },
  { id:'TS2002', title:'Collect address proof from Ritu Agarwal', type:'KYC',      client:'Ritu Agarwal',   assigned:'Yagnik',   priority:'Critical', due:'2026-11-27', status:'Overdue',     description:'Aadhaar address proof pending for KYC.' },
  { id:'TS2003', title:'Verify PAN for Shreya Kulkarni', type:'Documentation',    client:'Shreya Kulkarni',assigned:'Harsh',   priority:'High',     due:'2026-11-28', status:'In Progress', description:'PAN verification pending with NSDL.' },
  { id:'TS2004', title:'Share margin report with Sanjay Reddy', type:'Follow-up', client:'Sanjay Reddy',   assigned:'Harsh',   priority:'Medium',   due:'2026-11-30', status:'Pending',     description:'Monthly F&O margin utilisation report.' },
  { id:'TS2005', title:'IPO allotment update to Meera Joshi', type:'Call',         client:'Meera Joshi',    assigned:'Keyur',  priority:'Medium',   due:'2026-11-29', status:'Pending',     description:'Inform about Green Energy allotment status.' },
  { id:'TS2006', title:'Tech callback for Deepak Chawla', type:'Call',             client:'Deepak Chawla',  assigned:'Keyur',  priority:'Critical', due:'2026-11-27', status:'Overdue',     description:'Login issue escalation callback.' },
  { id:'TS2007', title:'Send SIP form to Rakesh Bhatia', type:'Follow-up',        client:'Rakesh Bhatia',  assigned:'Harsh',   priority:'Medium',   due:'2026-12-01', status:'Pending',     description:'SIP recommendation form.' },
  { id:'TS2008', title:'Annual review meeting with Arjun Kapoor', type:'Meeting',  client:'Arjun Kapoor',   assigned:'Yagnik', priority:'High',     due:'2026-11-28', status:'In Progress', description:'Quarterly portfolio review.' },
  { id:'TS2009', title:'Update nominee for Lakshmi Narayan', type:'Documentation',client:'Lakshmi Narayan',assigned:'Yagnik',   priority:'Low',      due:'2026-12-02', status:'Completed',   description:'Nominee update completed.' }
];

const ESCALATIONS = [
  { id:'ES3001', type:'Complaint', client:'Deepak Chawla',  issue:'Unable to login to trading app', level:'L2', raisedBy:'Keyur', raisedOn:'2026-11-26', status:'In Progress' },
  { id:'ES3002', type:'KYC',       client:'Sanjay Reddy',   issue:'KYC rejected - signature mismatch', level:'L1', raisedBy:'Yagnik', raisedOn:'2026-11-24', status:'Open' },
  { id:'ES3003', type:'Billing',   client:'Karan Malhotra', issue:'Incorrect brokerage charged',      level:'L2', raisedBy:'Harsh', raisedOn:'2026-11-23', status:'Resolved' },
  { id:'ES3004', type:'Trading',   client:'Sanjay Reddy',   issue:'Order execution delay',            level:'L3', raisedBy:'Harsh', raisedOn:'2026-11-22', status:'Escalated' }
];

const AUTOMATION = [
  { name:'Follow-up Reminder',  trigger:'24h before due',      condition:'Task pending',            action:'Send reminder',        recipients:'Assigned RM',        status:'Active',   lastRun:'2026-11-27 08:00' },
  { name:'KYC Doc Reminder',    trigger:'Every 48h',           condition:'Documents pending',       action:'WhatsApp reminder',    recipients:'Client + KYC Exec',  status:'Active',   lastRun:'2026-11-27 09:00' },
  { name:'Birthday Greeting',   trigger:'On birthday',         condition:'Active client',           action:'Send greeting',        recipients:'Client',             status:'Active',   lastRun:'2026-11-26 07:00' },
  { name:'SLA Breach Alert',    trigger:'SLA at 80%',          condition:'Ticket open',             action:'Escalate to manager',  recipients:'Support Manager',    status:'Active',   lastRun:'2026-11-27 10:30' },
  { name:'Inactive Client Win-back', trigger:'No activity 90d',condition:'Client inactive',         action:'Create task',          recipients:'Assigned RM',        status:'Inactive', lastRun:'2026-10-30 08:00' }
];

const ROLES = [
  { role:'Admin',             desc:'Full system access',                access:'Full',     modules:'All',                              status:'Active' },
  { role:'Management',        desc:'Dashboards and reports',            access:'Read/Write',modules:'Dashboard, Reports, Revenue',     status:'Active' },
  { role:'Branch Manager',    desc:'Branch level operations',           access:'Read/Write',modules:'Leads, Clients, Tasks, Reports',  status:'Active' },
  { role:'Relationship Manager', desc:'Client relationship handling',   access:'Read/Write',modules:'Leads, Clients, Activities, Tasks',status:'Active' },
  { role:'KYC Executive',     desc:'KYC and onboarding',                access:'Read/Write',modules:'KYC, Clients',                     status:'Active' },
  { role:'Support Executive', desc:'Service and support tickets',       access:'Read/Write',modules:'Service, Clients',                 status:'Active' }
];

const WORKFLOWS = [
  { name:'Lead to Client Conversion', trigger:'Lead status = Converted', steps:'5', status:'Active', lastRun:'2026-11-27 11:00' },
  { name:'KYC Approval Flow',         trigger:'KYC Submitted',          steps:'3', status:'Active', lastRun:'2026-11-26 15:30' },
  { name:'IPO Application Flow',      trigger:'New IPO application',    steps:'4', status:'Active', lastRun:'2026-11-25 10:15' },
  { name:'Ticket Escalation Flow',    trigger:'SLA breach',             steps:'2', status:'Active', lastRun:'2026-11-27 10:30' },
  { name:'Client Onboarding',         trigger:'Account opened',         steps:'6', status:'Active', lastRun:'2026-11-24 09:45' }
];

const NOTIFICATIONS = [
  { template:'Follow-up Reminder', channel:'WhatsApp', trigger:'Task due in 24h', recipients:'RM',      status:'Active' },
  { template:'KYC Doc Request',    channel:'Email',    trigger:'Docs pending',    recipients:'Client',  status:'Active' },
  { template:'SLA Breach Alert',   channel:'Email',    trigger:'SLA at 80%',      recipients:'Manager', status:'Active' },
  { template:'Birthday Greeting',  channel:'SMS',      trigger:'Client birthday', recipients:'Client',  status:'Active' },
  { template:'IPO Allotment',      channel:'WhatsApp', trigger:'Allotment done',  recipients:'Client',  status:'Inactive' }
];

/* Role-targeted bell notifications (separate from the template settings table). */
const BELL_NOTIFICATION_KEY = 'smcrm_notifications_v2';
const BELL_NOTIFICATION_SEED = [
  { id:'BN100', targetUser:'Admin',   title:'New lead captured',        description:'Yagnik added Arjun Kapoor — Qualified, ₹15.0L expected.', time:'2026-11-27T09:30:00', read:false, icon:'fas fa-user-plus', kind:'lead' },
  { id:'BN101', targetUser:'Admin',   title:'Follow-up scheduled',      description:'Keyur scheduled an IPO review follow-up for Meera Joshi.',   time:'2026-11-27T11:15:00', read:false, icon:'fas fa-calendar-check', kind:'follow-up' },
  { id:'BN102', targetUser:'Admin',   title:'Client profile updated',   description:'Harsh updated the KYC status for Shreya Kulkarni.',         time:'2026-11-27T14:40:00', read:false, icon:'fas fa-user-edit', kind:'client' },
  { id:'BN103', targetUser:'Yagnik',  title:'Task assigned to you',     description:'Admin assigned “Send PMS proposal to Arjun Kapoor”.',      time:'2026-11-27T10:00:00', read:false, icon:'fas fa-clipboard-check', kind:'task' },
  { id:'BN104', targetUser:'Yagnik',  title:'Follow-up assigned',       description:'Admin assigned a portfolio review follow-up for Ritu Agarwal.', time:'2026-11-27T12:20:00', read:false, icon:'fas fa-calendar-check', kind:'follow-up' },
  { id:'BN105', targetUser:'Keyur',   title:'Task assigned to you',     description:'Admin assigned “IPO allotment update to Meera Joshi”.',    time:'2026-11-27T13:05:00', read:false, icon:'fas fa-clipboard-check', kind:'task' },
  { id:'BN106', targetUser:'Keyur',   title:'Ticket escalated',         description:'Deepak Chawla’s login issue needs a callback today.',       time:'2026-11-27T15:30:00', read:false, icon:'fas fa-headset', kind:'ticket' },
  { id:'BN107', targetUser:'Harsh',   title:'Task assigned to you',     description:'Admin assigned “Verify PAN for Shreya Kulkarni”.',          time:'2026-11-27T16:10:00', read:false, icon:'fas fa-clipboard-check', kind:'task' }
];
function bellNotifications() {
  try {
    const raw = localStorage.getItem(BELL_NOTIFICATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  const seeded = JSON.parse(JSON.stringify(BELL_NOTIFICATION_SEED));
  try { localStorage.setItem(BELL_NOTIFICATION_KEY, JSON.stringify(seeded)); } catch (e) {}
  return seeded;
}
function saveBellNotifications(list) {
  try { localStorage.setItem(BELL_NOTIFICATION_KEY, JSON.stringify(list.slice(-100))); } catch (e) {}
}
function visibleBellNotifications() {
  const name = myName() || 'Admin';
  return bellNotifications().filter(n => n.targetUser === name).slice().reverse();
}
function pushNotification(targetUser, title, description, icon = 'fas fa-bell', kind = 'update') {
  if (!targetUser) return;
  const list = bellNotifications();
  list.push({
    id: 'BN' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    targetUser, title, description, icon, kind,
    time: new Date().toISOString(), read: false
  });
  saveBellNotifications(list);
  renderBellNotifications();
}
function notifyAdminChange(title, description, icon = 'fas fa-bolt') {
  pushNotification('Admin', title, description, icon);
}
function notifyAssignment(targetUser, title, description) {
  if (targetUser && ['Yagnik','Keyur','Harsh'].includes(targetUser)) {
    pushNotification(targetUser, title, description, 'fas fa-clipboard-check', 'assignment');
  }
}
function recordChange(options = {}) {
  saveDemoState();
  const { adminTitle, adminDetail, icon, assignee, employeeTitle, employeeDetail } = options;
  if (adminTitle) {
    const who = myName() || 'System';
    const prefix = isAdmin() ? 'You ' : who + ' ';
    notifyAdminChange(adminTitle, prefix + (adminDetail || ''), icon);
  }
  if (isAdmin() && assignee) notifyAssignment(assignee, employeeTitle || adminTitle || 'Task assigned', employeeDetail || adminDetail || '');
  renderBellNotifications();
}
function bellTime(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return String(iso || '—');
  const now = new Date();
  const same = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
  return same ? 'Today, ' + time : dateStr(iso) + ', ' + time;
}
function renderBellNotifications() {
  const list = visibleBellNotifications();
  const unread = list.filter(n => !n.read).length;
  const badge = document.getElementById('notificationCount');
  const sub = document.getElementById('notificationSubtitle');
  const markAll = document.getElementById('markAllNotificationsBtn');
  const container = document.getElementById('notificationList');
  if (badge) {
    badge.textContent = String(unread);
    badge.classList.toggle('is-hidden', unread === 0);
  }
  if (sub) sub.textContent = unread ? unread + ' unread' : 'All caught up';
  if (markAll) markAll.disabled = unread === 0;
  if (container) {
    container.innerHTML = list.map(n => `
      <button type="button" class="notification-item ${n.read ? 'read' : ''}" data-id="${n.id}" ${n.read ? 'aria-readonly="true"' : ''}>
        <span class="notification-dot" aria-hidden="true"></span>
        <span class="notification-item-icon"><i class="${n.icon}"></i></span>
        <span class="notification-item-body">
          <span class="notification-item-title">${esc(n.title)}</span>
          <span class="notification-item-desc">${esc(n.description)}</span>
          <span class="notification-item-time">${esc(bellTime(n.time))}</span>
        </span>
      </button>`).join('');
  }
}
function openNotificationDropdown() {
  const dd = document.getElementById('notificationDropdown');
  const btn = document.getElementById('notificationBtn');
  if (!dd) return;
  renderBellNotifications();
  dd.classList.add('show');
  btn?.setAttribute('aria-expanded', 'true');
}
function closeNotificationDropdown() {
  const dd = document.getElementById('notificationDropdown');
  const btn = document.getElementById('notificationBtn');
  if (!dd || !dd.classList.contains('show')) return;
  dd.classList.remove('show');
  btn?.setAttribute('aria-expanded', 'false');
}
function toggleNotificationDropdown(e) {
  e?.stopPropagation();
  const dd = document.getElementById('notificationDropdown');
  if (dd?.classList.contains('show')) closeNotificationDropdown();
  else openNotificationDropdown();
}
function markNotificationRead(id, el) {
  const list = bellNotifications();
  const item = list.find(n => n.id === id && n.targetUser === (myName() || 'Admin'));
  if (!item || item.read) return;
  item.read = true;
  saveBellNotifications(list);
  const badge = document.getElementById('notificationCount');
  const unread = list.filter(n => n.targetUser === (myName() || 'Admin') && !n.read).length;
  if (badge) { badge.textContent = String(unread); badge.classList.toggle('is-hidden', unread === 0); }
  const sub = document.getElementById('notificationSubtitle');
  if (sub) sub.textContent = unread ? unread + ' unread' : 'All caught up';
  const markAllBtn = document.getElementById('markAllNotificationsBtn');
  if (markAllBtn) markAllBtn.disabled = unread === 0;
  if (el) {
    el.classList.add('marking-read');
    setTimeout(() => el.classList.add('read'), 140);
    setTimeout(renderBellNotifications, 360);
  } else renderBellNotifications();
}
function markAllNotificationsRead() {
  const name = myName() || 'Admin';
  const list = bellNotifications().map(n => n.targetUser === name ? { ...n, read:true } : n);
  saveBellNotifications(list);
  renderBellNotifications();
  showToast('All notifications marked as read.', 'success', 'Inbox cleared');
}

const MASTER_DATA = {
  cities: ['Mumbai','Delhi','Bangalore','Chennai','Kolkata','Pune','Hyderabad','Ahmedabad'],
  leadSources: ['Referral','Existing Client','Website','Social Media','Digital Campaign','Walk-in','Employee Referral','Seminar/Webinar','Calling','Angel One Referral','Other'],
  leadTypes: ['New','Existing'],
  productCategories: ['Trading','Investment','Insurance','Other Services'],
  clientSegments: ['A - High Value','B - Growth','C - Standard','D - Inactive'],
  lostReasons: ['Price too high','Chose competitor','No response','Not interested','KYC rejected','Other'],
  documentTypes: ['PAN Card','Aadhaar','Address Proof','Bank Statement','Photograph','Signature','Nominee Declaration','DDPI'],
  complaintCategories: ['Account','Trading','KYC','IPO','Portfolio','Technical','Billing','Other'],
  branches: ['Head Office','Mumbai','Delhi','Bangalore','Chennai']
};

/* ---------------- Live demo engine (localStorage) ---------------- */
/* The arrays above are the seed data. Every mutation saves a snapshot so the
   GitHub Pages demo behaves like a real CRM with fully persistent state. */
const DEMO_STATE_KEY = 'smcrm_demo_state_v1';
const DATASET = {
  leads: () => LEADS,
  clients: () => CLIENTS,
  activities: () => ACTIVITIES,
  meetings: () => MEETINGS,
  calls: () => CALLS,
  kyc: () => KYC,
  pendingDocs: () => PENDING_DOCS,
  products: () => PRODUCTS,
  opportunities: () => OPPORTUNITIES,
  ipoApps: () => IPO_APPS,
  tickets: () => TICKETS,
  tasks: () => TASKS,
  escalations: () => ESCALATIONS,
  rms: () => RM_LIST,
  otherEmployees: () => OTHER_EMPLOYEES,
  automation: () => AUTOMATION,
  roles: () => ROLES,
  workflows: () => WORKFLOWS,
  notificationTemplates: () => NOTIFICATIONS,
  master: () => MASTER_DATA
};
function cloneData(v) { return JSON.parse(JSON.stringify(v)); }
function captureDemoState() {
  const out = {};
  Object.keys(DATASET).forEach(k => { out[k] = cloneData(DATASET[k]()); });
  out.savedAt = new Date().toISOString();
  return out;
}
function applyDemoState(state) {
  if (!state || typeof state !== 'object') return;
  Object.keys(DATASET).forEach(k => {
    if (!(k in state)) return;
    const ref = DATASET[k]();
    if (Array.isArray(ref) && Array.isArray(state[k])) {
      ref.splice(0, ref.length, ...state[k]);
    } else if (ref && typeof ref === 'object') {
      Object.keys(ref).forEach(key => { delete ref[key]; });
      Object.assign(ref, state[k] || {});
    }
  });
  rebuildPortfolio();
}
function rebuildPortfolio() {
  const fresh = CLIENTS.map(c => {
    const base = c.revenue * 42 + 250000;
    return {
      client: c.name, segment: c.segment, rm: c.rm, total: base,
      equity: Math.round(base * 0.38), mf: Math.round(base * 0.24),
      pms: Math.round(base * 0.18), ipo: Math.round(base * 0.08),
      insurance: Math.round(base * 0.12),
      lastReview: c.lastActivity, nextReview: '2026-12-15'
    };
  });
  PORTFOLIO.splice(0, PORTFOLIO.length, ...fresh);
}
function saveDemoState() {
  try { localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(captureDemoState())); } catch (e) {}
}
function initDemoState() {
  const raw = localStorage.getItem(DEMO_STATE_KEY);
  if (raw) {
    try { applyDemoState(JSON.parse(raw)); }
    catch (e) { saveDemoState(); }
  } else saveDemoState();
  bellNotifications();
}
const SEED_STATE = captureDemoState();
function resetDemoData() {
  askConfirm('Reset all demo data to the original sample records? Your local changes will be removed.', () => {
    localStorage.removeItem(DEMO_STATE_KEY);
    localStorage.removeItem(BELL_NOTIFICATION_KEY);
    applyDemoState(cloneData(SEED_STATE));
    saveDemoState();
    bellNotifications();
    renderEverything();
    renderBellNotifications();
    updateNavCounts();
    showToast('Demo data reset to fresh sample records.', 'success', 'Demo reset');
  }, { title: 'Reset demo data', confirmLabel: 'Reset demo', tonal: 'primary' });
}
function handleStorageChange(e) {
  if (e.key === DEMO_STATE_KEY && e.newValue) {
    try {
      applyDemoState(JSON.parse(e.newValue));
      renderEverything();
      renderBellNotifications();
      updateNavCounts();
      showToast('CRM data synced from another tab.', 'info', 'Live sync');
    } catch (err) {}
  } else if (e.key === BELL_NOTIFICATION_KEY) {
    renderBellNotifications();
  }
}
window.addEventListener('storage', handleStorageChange);

const DASHBOARD_KPIS = [
  { label:'Total AUM',          value:'₹148.6 Cr', change:'+8.2%', trend:'positive', icon:'fa-chart-line',     color:'gold' },
  { label:'Active Clients',     value:'2,450',     change:'+4.1%', trend:'positive', icon:'fa-users',          color:'blue' },
  { label:'New Leads (Month)',  value:'120',       change:'+12.5%',trend:'positive', icon:'fa-user-plus',      color:'green' },
  { label:'Revenue (MTD)',      value:'₹32.4 L',   change:'+6.8%', trend:'positive', icon:'fa-rupee-sign',     color:'orange' },
  { label:'KYC Pending',        value:'8',         change:'-2',    trend:'negative', icon:'fa-id-card',        color:'red' },
  { label:'Open Tickets',       value:'5',         change:'+1',    trend:'negative', icon:'fa-headset',        color:'purple' }
];

const FUNNEL = [
  { name:'Leads Captured', value:120, percent:100 },
  { name:'Contacted',      value:86,  percent:72 },
  { name:'Qualified',      value:54,  percent:45 },
  { name:'KYC Started',    value:38,  percent:32 },
  { name:'Account Opened', value:27,  percent:22 },
  { name:'Activated',      value:22,  percent:18 }
];

const RM_PERFORMANCE = [
  { rm:'Yagnik', target:7500000, achievement:8200000, leads:38, clients:52, active:48 },
  { rm:'Keyur',  target:7000000, achievement:6400000, leads:33, clients:45, active:41 },
  { rm:'Harsh',  target:7200000, achievement:6900000, leads:35, clients:49, active:44 }
];

const PRODUCT_REVENUE = [
  { product:'Equity',        revenue:820000, count:340, growth:12.4 },
  { product:'Mutual Funds',  revenue:610000, count:220, growth:18.2 },
  { product:'F&O',           revenue:540000, count:180, growth:9.6 },
  { product:'PMS',           revenue:480000, count:42,  growth:22.1 },
  { product:'Insurance',     revenue:290000, count:95,  growth:6.3 },
  { product:'IPO',           revenue:180000, count:64,  growth:15.8 },
  { product:'Commodity',     revenue:140000, count:48,  growth:-3.2 }
];

const REVENUE_KPIS = [
  { label:'Total Revenue (YTD)', value:'₹2.86 Cr', change:'+14.2%', trend:'positive', icon:'fa-rupee-sign', color:'gold' },
  { label:'Target Achievement',  value:'87.4%',    change:'+5.1%',  trend:'positive', icon:'fa-bullseye',   color:'green' },
  { label:'Avg Revenue/Client',  value:'₹11,673',  change:'+3.8%',  trend:'positive', icon:'fa-user-tag',   color:'blue' },
  { label:'New Client Revenue',  value:'₹62.4 L',  change:'+18.9%', trend:'positive', icon:'fa-user-plus',  color:'orange' }
];

const REPORT_DEFS = {
  leadReports: [
    ['Lead Source Analysis','Conversion by acquisition channel'],
    ['Lead Funnel Report','Stage-wise lead progression'],
    ['Conversion Rate Report','Lead to client conversion metrics'],
    ['Lost Lead Analysis','Reasons and trends for lost leads']
  ],
  clientReports: [
    ['Client Segmentation','AUM by client segment'],
    ['Client Activity Report','Engagement and touchpoints'],
    ['Dormant Client Report','Inactive clients for win-back'],
    ['Client Product Holding','Cross-sell coverage']
  ],
  revenueReports: [
    ['Revenue by RM','RM-wise revenue performance'],
    ['Revenue by Product','Product contribution analysis'],
    ['Target vs Achievement','RM target tracking'],
    ['Monthly Revenue Trend','6-month revenue movement']
  ],
  kycReports: [
    ['KYC Status Report','Onboarding pipeline status'],
    ['Pending Documents','Outstanding document tracker'],
    ['KYC TAT Report','Turnaround time analysis']
  ],
  serviceReports: [
    ['Ticket Summary','Volume by category and status'],
    ['SLA Compliance','SLA adherence and breaches'],
    ['Complaint Trend','Complaint patterns over time']
  ],
  ipoReports: [
    ['IPO Application Report','Applications and allotments'],
    ['IPO Refund Tracker','Refund processing status'],
    ['IPO RM Performance','RM-wise IPO sourcing']
  ]
};
/* ---------------- App State ---------------- */
const State = {
  currentModule: 'dashboard',
  leadFilters: { status:'', source:'', priority:'', rm:'', search:'' },
  clientFilters: { segment:'', status:'', rm:'', search:'' },
  activityFilters: { type:'', rm:'', search:'' },
  followupFilter: 'today',
  kycFilters: { status:'', account:'', search:'' },
  productFilters: { category:'', search:'' },
  oppFilters: { stage:'', product:'', rm:'', search:'' },
  matrixSearch: '',
  ipoFilters: { status:'', mandate:'', recommendation:'', search:'' },
  ticketFilters: { status:'', priority:'', category:'', search:'' },
  portfolioFilters: { segment:'', rm:'', search:'' },
  empFilters: { role:'', status:'', search:'' },
  taskFilter: 'all',
  charts: {}
};

/* ---------------- Table helper ---------------- */
function setRows(tableId, html) {
  const tbody = document.querySelector('#' + tableId + ' tbody');
  if (!tbody) return;
  if (!html) {
    const cols = tbody.closest('table').querySelectorAll('thead th').length;
    tbody.innerHTML = `<tr><td colspan="${cols}" style="text-align:center;color:var(--text-muted);padding:2rem">No records found</td></tr>`;
    return;
  }
  tbody.innerHTML = html;
}

function matches(text, q) {
  return !q || String(text).toLowerCase().includes(String(q).toLowerCase());
}

/* ---------------- Navigation ---------------- */
const ADMIN_ONLY_MODULES = new Set(['employees', 'settings']);

function switchModule(module) {
  if (!isAdmin() && ADMIN_ONLY_MODULES.has(module)) {
    showToast('This section is restricted to Admin users.', 'warning', 'Admin access only');
    return;
  }
  State.currentModule = module;
  $$('.module').forEach(m => m.classList.remove('active'));
  const target = document.getElementById('module-' + module);
  if (target) target.classList.add('active');
  $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.module === module));
  document.getElementById('mainContent')?.scrollTo({ top: 0, behavior: 'smooth' });
  if (window.innerWidth <= 992) closeSidebar();
  renderModule(module);
}

/* Mobile sidebar drawer */
function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebarBackdrop')?.classList.remove('show');
  document.body.classList.remove('sidebar-open');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const open = sidebar.classList.toggle('open');
  document.getElementById('sidebarBackdrop')?.classList.toggle('show', open);
  document.body.classList.toggle('sidebar-open', open);
}

function renderModule(module) {
  switch (module) {
    case 'dashboard':   renderDashboard(); break;
    case 'leads':       renderLeads(); break;
    case 'clients':     renderClients(); break;
    case 'client360':   renderClient360Placeholder(); break;
    case 'activities':  renderActivities(); renderFollowups(); renderMeetings(); renderCalls(); break;
    case 'kyc':         renderKYC(); renderPendingDocs(); renderAccountStatus(); break;
    case 'products':    renderProducts(); renderOpportunities(); renderClientMatrix(); break;
    case 'pipeline':    renderPipeline(); break;
    case 'ipo':         renderIPOKPIs(); renderIPO(); break;
    case 'service':     renderTickets(); renderMyTickets(); renderSLA(); break;
    case 'portfolio':   renderPortfolio(); break;
    case 'revenue':     renderRevenue(); break;
    case 'reports':     renderReports(); break;
    case 'employees':   renderEmployees(); renderRMs(); renderTeams(); renderTargets(); break;
    case 'tasks':       renderTaskBoard(); renderEscalations(); renderAutomation(); break;
    case 'settings':    renderRoles(); renderWorkflows(); renderNotifications(); break;
  }
}

/* ---------------- Tabs (generic delegation) ---------------- */
function initTabs() {
  document.addEventListener('click', (e) => {
    const fbtn = e.target.closest('.form-tab');
    if (fbtn) {
      const wrap = fbtn.closest('.form-tabs');
      const modal = fbtn.closest('.modal');
      $$('.form-tab', wrap).forEach(b => b.classList.remove('active'));
      fbtn.classList.add('active');
      $$('.form-tab-content', modal).forEach(c => c.classList.remove('active'));
      document.getElementById('tab-' + fbtn.dataset.tab)?.classList.add('active');
      return;
    }
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    const wrap = btn.closest('.tabs');
    if (!wrap) return;
    $$('.tab-btn', wrap).forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    const container = wrap.parentElement;
    $$('.tab-content', container).forEach(c => c.classList.remove('active'));
    const content = document.getElementById('tab-' + tab);
    if (content) content.classList.add('active');
    // lazy render specific tabs
    if (tab === 'followups') renderFollowups();
    if (tab === 'meetings') renderMeetings();
    if (tab === 'calls') renderCalls();
    if (tab === 'pending-docs') renderPendingDocs();
    if (tab === 'account-status') renderAccountStatus();
    if (tab === 'opportunities') renderOpportunities();
    if (tab === 'client-matrix') renderClientMatrix();
    if (tab === 'my-tickets') renderMyTickets();
    if (tab === 'sla') renderSLA();
    if (tab === 'rms') renderRMs();
    if (tab === 'teams') renderTeams();
    if (tab === 'targets') renderTargets();
    if (tab === 'escalations') renderEscalations();
    if (tab === 'automation') renderAutomation();
    if (tab === 'roles') renderRoles();
    if (tab === 'workflows') renderWorkflows();
    if (tab === 'notifications') renderNotifications();
  });
}

/* ---------------- Modal system ---------------- */
const prefersReducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function openModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.remove('closing');
  m.classList.add('show');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (!m || !m.classList.contains('show') || m.classList.contains('closing')) return;
  if (prefersReducedMotion()) { m.classList.remove('show', 'closing'); return; }
  m.classList.add('closing');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    m.classList.remove('show', 'closing');
    m.removeEventListener('animationend', onEnd);
  };
  const onEnd = (e) => {
    if (e.target === m || e.target.classList?.contains('modal-content')) finish();
  };
  m.addEventListener('animationend', onEnd);
  setTimeout(finish, 300);
}

function initModals() {
  document.addEventListener('click', (e) => {
    const backdrop = e.target.closest('.modal');
    if (backdrop && e.target === backdrop) closeModal(backdrop.id);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { $$('.modal.show').forEach(m => closeModal(m.id)); closeSidebar(); }
  });
}

/* ---------------- Toast ---------------- */
function dismissToast(toast) {
  if (!toast || toast.classList.contains('leaving')) return;
  if (prefersReducedMotion()) { toast.remove(); return; }
  toast.classList.add('leaving');
  setTimeout(() => toast.remove(), 280);
}

function showToast(message, type = 'info', title) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const icons = { success:'fa-check-circle', error:'fa-exclamation-circle', warning:'fa-exclamation-triangle', info:'fa-info-circle' };
  const toast = document.createElement('div');
  toast.className = 'toast ' + type;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info} toast-icon"></i>
    <div class="toast-content"><div class="toast-title">${esc(title || message)}</div>${title ? `<div class="toast-message">${esc(message)}</div>` : ''}</div>
    <button class="toast-close" onclick="dismissToast(this.parentElement)">&times;</button>`;
  container.appendChild(toast);
  setTimeout(() => dismissToast(toast), 4200);
}

/* ---------------- Select population ---------------- */
function populateSelect(selectId, items, placeholder) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const first = sel.querySelector('option[value=""]');
  const keep = first ? first.outerHTML : (placeholder ? `<option value="">${placeholder}</option>` : '');
  sel.innerHTML = keep + items.map(i => `<option value="${esc(i)}">${esc(i)}</option>`).join('');
}

/* Product interest pills (multi-select) */
const LEAD_PRODUCTS = ['Equity','F&O','Commodity','Currency','Mutual Funds','SIP','IPO','PMS','Life Insurance','General Insurance','Demat','PAN Services','Loan Against Securities'];
function initProductPills() {
  const wrap = document.getElementById('leadProductPills');
  if (!wrap) return;
  wrap.innerHTML = LEAD_PRODUCTS.map((p, i) => `
    <label class="product-pill">
      <input type="checkbox" value="${esc(p)}" id="leadPill${i}">
      <span>${esc(p)}</span>
      <i class="fas fa-check" aria-hidden="true"></i>
    </label>`).join('');
  $$('input[type="checkbox"]', wrap).forEach(input => {
    input.addEventListener('change', syncLeadProductPills);
  });
}
function syncLeadProductPills() {
  const wrap = document.getElementById('leadProductPills');
  const sel = document.getElementById('leadProducts');
  if (!wrap || !sel) return;
  const checked = $$('input[type="checkbox"]:checked', wrap).map(i => i.value);
  Array.from(sel.options).forEach(o => { o.selected = checked.includes(o.value); });
  wrap.classList.toggle('has-selection', checked.length > 0);
}
function setLeadProductPills(values = []) {
  const wrap = document.getElementById('leadProductPills');
  if (!wrap) return;
  const chosen = new Set(values);
  $$('input[type="checkbox"]', wrap).forEach(i => { i.checked = chosen.has(i.value); });
  syncLeadProductPills();
}
function productBadges(list) {
  const items = Array.isArray(list) ? list.filter(Boolean) : [];
  if (!items.length) return '<span class="text-muted">—</span>';
  const shown = items.slice(0, 2).map(p => `<span class="product-mini-badge">${esc(p)}</span>`).join('');
  const more = items.length > 2 ? `<span class="product-mini-badge product-mini-badge-more">+${items.length - 2}</span>` : '';
  return shown + more;
}

/* ---------------- Dashboard ---------------- */
function employeeFunnel() {
  const leads = visibleLeads();
  const has = (statuses) => leads.filter(l => statuses.includes(l.status)).length;
  const rows = [
    { name:'Leads Captured', value: leads.length },
    { name:'Contacted',      value: has(['Contacted','Follow-up','Interested','Qualified','KYC Started','KYC Completed','Account Opened','Activated','Converted']) },
    { name:'Qualified',      value: has(['Qualified','Interested','KYC Started','KYC Completed','Account Opened','Activated','Converted']) },
    { name:'KYC Started',    value: has(['KYC Started','KYC Completed','Account Opened','Activated','Converted']) },
    { name:'Account Opened', value: has(['Account Opened','Activated','Converted']) },
    { name:'Activated',      value: has(['Activated','Converted']) }
  ];
  const top = rows[0].value || 1;
  return rows.map(r => ({ ...r, percent: Math.round(r.value / top * 100) }));
}

function renderDashboard() {
  const admin = isAdmin();
  const me = myName();
  const perf = RM_PERFORMANCE.find(p => p.rm === me) || { target: 6000000, achievement: 0, leads: 0, clients: 0, active: 0 };
  const myClients = visibleClients();
  const myLeads = visibleLeads();
  const myTickets = visibleTickets();
  const myTasks = visibleTasks();
  const myIPOs = visibleIPO();
  const myRevenue = myClients.reduce((s, c) => s + (c.revenue || 0), 0);

  document.getElementById('dashboardTitle') && (document.getElementById('dashboardTitle').textContent = admin ? 'Management Dashboard' : 'My Dashboard');
  document.getElementById('funnelTitle') && (document.getElementById('funnelTitle').textContent = admin ? 'Sales Funnel' : 'My Pipeline');
  document.getElementById('revenueTrendTitle') && (document.getElementById('revenueTrendTitle').textContent = admin ? 'Revenue Trend' : 'My Revenue Trend');
  document.getElementById('rmPerfTitle') && (document.getElementById('rmPerfTitle').textContent = admin ? 'RM Performance Overview' : 'My Performance');

  const kpis = admin ? DASHBOARD_KPIS : [
    { label:'My Active Clients', value: myClients.filter(c => c.status === 'Active').length, change: myClients.length + ' total', trend:'positive', icon:'fa-users', color:'blue' },
    { label:'My Open Leads',     value: myLeads.filter(l => !['Converted','Lost'].includes(l.status)).length, change: myLeads.length + ' total', trend:'positive', icon:'fa-user-plus', color:'green' },
    { label:'My Book Revenue',   value: money(myRevenue), change: 'own clients', trend:'positive', icon:'fa-rupee-sign', color:'gold' },
    { label:'My Target Achieved',value: pct(perf.target ? perf.achievement / perf.target * 100 : 0), change: money(perf.achievement), trend: perf.achievement >= perf.target ? 'positive' : 'negative', icon:'fa-bullseye', color:'orange' },
    { label:'My Pending Tasks',  value: myTasks.filter(t => t.status !== 'Completed').length, change: myTasks.length + ' assigned', trend:'negative', icon:'fa-tasks', color:'red' },
    { label:'My IPO Applications', value: myIPOs.length, change: myIPOs.filter(i => i.recommendation === 'Worth Applying').length + ' worth applying', trend:'positive', icon:'fa-chart-bar', color:'purple' }
  ];

  const kpiGrid = document.getElementById('kpiGrid');
  if (kpiGrid) {
    kpiGrid.innerHTML = kpis.map(k => `
      <div class="kpi-card">
        <div class="kpi-icon ${k.color}"><i class="fas ${k.icon}"></i></div>
        <div class="kpi-content">
          <div class="kpi-label">${k.label}</div>
          <div class="kpi-value">${k.value}</div>
          <div class="kpi-change ${k.trend}"><i class="fas fa-arrow-${k.trend === 'positive' ? 'up' : 'down'}"></i> ${k.change}${admin ? ' vs last month' : ''}</div>
        </div>
      </div>`).join('');
  }

  const funnel = document.getElementById('funnelChart');
  if (funnel) {
    const rows = admin ? FUNNEL : employeeFunnel();
    funnel.innerHTML = rows.map((f, i) => `
      <div class="funnel-step ${i === 2 ? 'active' : ''}">
        <span class="funnel-step-number">${i + 1}</span>
        <span class="funnel-step-name">${f.name}</span>
        <span class="funnel-step-value">${f.value}</span>
        <span class="funnel-step-percent">${f.percent}%</span>
      </div>`).join('');
  }

  // Today's activities
  const today = '2026-11-27';
  const todays = visibleActivities().filter(a => a.date === today);
  setRows('todaysActivitiesTable', todays.map(a => `
    <tr>
      <td>${a.time}</td>
      <td>${statusBadge(a.type === 'Call' ? 'Contacted' : a.type === 'Meeting' ? 'Qualified' : 'Interested').replace(/>(.*)</, '>' + a.type + '<')}</td>
      <td><strong>${esc(a.client)}</strong></td>
      <td>${esc(a.purpose)}</td>
      <td>${esc(a.rm)}</td>
      <td>${statusBadge('Completed')}</td>
    </tr>`).join(''));

  // Pending actions
  const pending = myTasks.filter(t => t.status !== 'Completed').slice(0, 6);
  setRows('pendingActionsTable', pending.map(t => `
    <tr>
      <td>${priorityBadge(t.priority)}</td>
      <td>${esc(t.title)}</td>
      <td>${esc(t.client)}</td>
      <td>${shortDate(t.due)}</td>
      <td>${esc(t.assigned)}</td>
    </tr>`).join(''));

  // RM performance (employees only see their own row)
  const perfRows = admin ? RM_PERFORMANCE : RM_PERFORMANCE.filter(r => r.rm === me);
  setRows('rmPerformanceTable', perfRows.map(r => {
    const p = Math.round(r.achievement / r.target * 100);
    const gap = r.achievement - r.target;
    return `<tr>
      <td><strong>${esc(r.rm)}</strong></td>
      <td>${money(r.target)}</td>
      <td>${money(r.achievement)}</td>
      <td><span class="badge ${p >= 100 ? 'badge-success' : p >= 80 ? 'badge-gold' : 'badge-danger'}">${p}%</span></td>
      <td style="color:${gap >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}">${gap >= 0 ? '+' : ''}${money(gap)}</td>
      <td>${r.leads}</td>
      <td>${r.clients}</td>
      <td>${r.active}</td>
    </tr>`;
  }).join(''));

  drawRevenueChart();
}

function drawRevenueChart() {
  const canvas = document.getElementById('revenueChart');
  if (!canvas || typeof Chart === 'undefined') return;
  if (State.charts.revenue) State.charts.revenue.destroy();
  const perf = RM_PERFORMANCE.find(p => p.rm === myName()) || { achievement: 5000000 };
  const series = isAdmin()
    ? [22, 25, 27, 29, 31, 32.4]
    : [0.62, 0.7, 0.79, 0.87, 0.94, 1].map(v => +(perf.achievement * v / 100000).toFixed(1));
  State.charts.revenue = new Chart(canvas, {
    type: 'line',
    data: {
      labels: ['Jun','Jul','Aug','Sep','Oct','Nov'],
      datasets: [{
        label: isAdmin() ? 'Revenue (₹L)' : 'My revenue (₹L)',
        data: series,
        borderColor: '#0B1D3A',
        backgroundColor: 'rgba(212,168,67,0.18)',
        fill: true,
        tension: 0.42,
        pointBackgroundColor: '#D4A843',
        pointBorderColor: '#0B1D3A',
        pointBorderWidth: 2,
        pointHoverRadius: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#E2E8F0' }, ticks: { color: '#64748B' } },
        x: { grid: { display: false }, ticks: { color: '#64748B' } }
      }
    }
  });
}

/* ---------------- Leads ---------------- */
function renderLeads() {
  const f = State.leadFilters;
  const base = visibleLeads();
  const list = base.filter(l =>
    (!f.status || l.status === f.status) &&
    (!f.source || l.source === f.source) &&
    (!f.priority || l.priority === f.priority) &&
    (!f.rm || l.rm === f.rm) &&
    matches(l.name + l.mobile + l.email + l.city + l.id, f.search)
  );
  document.getElementById('leadsCount') && (document.getElementById('leadsCount').textContent = base.length);
  setRows('leadsTable', list.map(l => `
    <tr>
      <td><strong>${l.id}</strong></td>
      <td>${shortDate(l.date)}</td>
      <td>${esc(l.name)}</td>
      <td>${esc(l.mobile)}</td>
      <td>${esc(l.email)}</td>
      <td>${esc(l.city)}</td>
      <td>${esc(l.source)}</td>
      <td>${esc(l.type)}</td>
      <td>${productBadges(l.products)}</td>
      <td>${esc(l.rm)}</td>
      <td>${priorityBadge(l.priority)}</td>
      <td>${statusBadge(l.status)}</td>
      <td>${money(l.expectedValue)}</td>
      <td>${l.nextFollowup ? shortDate(l.nextFollowup) : '—'}</td>
      <td>${scoreBadge(l.score)}</td>
      <td>${actionBtns(l.id, 'lead')}</td>
    </tr>`).join(''));
}

/* ---------------- Clients ---------------- */
function renderClients() {
  const f = State.clientFilters;
  const base = visibleClients();
  const list = base.filter(c =>
    (!f.segment || c.segment === f.segment) &&
    (!f.status || c.status === f.status) &&
    (!f.rm || c.rm === f.rm) &&
    matches(c.name + c.mobile + c.email + c.city + c.id + (c.pan || '') + (c.address || ''), f.search)
  );
  document.getElementById('clientsCount') && (document.getElementById('clientsCount').textContent = base.length);
  setRows('clientsTable', list.map(c => `
    <tr>
      <td><strong>${c.id}</strong></td>
      <td>${esc(c.name)}</td>
      <td>${esc(c.mobile)}</td>
      <td>${esc(c.email)}</td>
      <td><span class="pan-cell">${esc(c.pan || '—')}</span></td>
      <td>${esc(c.city)}</td>
      <td><span class="badge badge-gold">${c.segment}</span></td>
      <td>${esc(c.rm)}</td>
      <td>${shortDate(c.since)}</td>
      <td>${statusBadge(c.status)}</td>
      <td>${c.products.join(', ')}</td>
      <td>${money(c.revenue)}</td>
      <td>${shortDate(c.lastActivity)}</td>
      <td>${actionBtns(c.id, 'client')}</td>
    </tr>`).join(''));
}
/* ---------------- Activities ---------------- */
function renderActivities() {
  const f = State.activityFilters;
  const base = visibleActivities();
  const list = base.filter(a =>
    (!f.type || a.type === f.type) &&
    (!f.rm || a.rm === f.rm) &&
    matches(a.client + a.purpose + a.outcome + a.rm, f.search)
  );
  document.getElementById('followupsCount') && (document.getElementById('followupsCount').textContent =
    base.filter(a => a.nextFollowup).length);
  setRows('activitiesTable', list.map(a => `
    <tr>
      <td>${shortDate(a.date)}</td>
      <td>${a.time}</td>
      <td><span class="badge badge-info">${esc(a.type)}</span></td>
      <td><strong>${esc(a.client)}</strong></td>
      <td>${esc(a.rm)}</td>
      <td>${esc(a.purpose)}</td>
      <td>${esc(a.outcome)}</td>
      <td>${esc(a.nextAction)}</td>
      <td>${a.nextFollowup ? shortDate(a.nextFollowup) : '—'}</td>
      <td>${priorityBadge(a.priority)}</td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-info" onclick="viewClient360ByName('${esc(a.client)}')"><i class="fas fa-eye"></i></button>
          <button class="btn btn-sm btn-secondary" onclick="showToast('Activity ${a.id} logged','info')"><i class="fas fa-edit"></i></button>
        </div>
      </td>
    </tr>`).join(''));
}

/* ---------------- Follow-ups ---------------- */
function renderFollowups() {
  const container = document.getElementById('followupsList');
  if (!container) return;
  const base = new Date('2026-11-27T00:00:00');
  const dayDiff = (d) => Math.round((new Date(d + 'T00:00:00') - base) / 86400000);
  let items = visibleActivities().filter(a => a.nextFollowup).map(a => ({ ...a, diff: dayDiff(a.nextFollowup) }));
  const mode = State.followupFilter;
  if (mode === 'today')     items = items.filter(i => i.diff === 0);
  if (mode === 'tomorrow')  items = items.filter(i => i.diff === 1);
  if (mode === 'overdue')   items = items.filter(i => i.diff < 0);
  if (mode === 'thisweek')  items = items.filter(i => i.diff >= 0 && i.diff <= 7);
  if (mode === 'high')      items = items.filter(i => i.priority === 'High' || i.priority === 'Critical');
  if (!items.length) {
    container.innerHTML = '<div class="followup-card"><div class="followup-info"><div class="followup-client">No follow-ups in this view</div><div class="followup-purpose">You are all caught up.</div></div></div>';
    return;
  }
  container.innerHTML = items.map(i => {
    const cls = i.diff < 0 ? 'overdue' : i.diff === 0 ? 'due-today' : 'upcoming';
    const pr = i.priority === 'Critical' || i.priority === 'High' ? 'high' : i.priority === 'Medium' ? 'medium' : 'low';
    return `<div class="followup-card ${cls}">
      <div class="followup-status"></div>
      <div class="followup-info">
        <div class="followup-client">${esc(i.client)}</div>
        <div class="followup-purpose">${esc(i.purpose)} • ${esc(i.nextAction)}</div>
      </div>
      <div class="followup-meta">
        <span>${dateStr(i.nextFollowup)}</span>
        <span class="followup-priority ${pr}">${esc(i.priority)}</span>
      </div>
      <div class="followup-actions">
        <button class="btn btn-sm btn-primary" onclick="showToast('Follow-up completed for ${esc(i.client)}','success')"><i class="fas fa-check"></i> Done</button>
        <button class="btn btn-sm btn-secondary" onclick="showToast('Rescheduled follow-up','info')"><i class="fas fa-clock"></i></button>
      </div>
    </div>`;
  }).join('');
}

/* ---------------- Meetings & Calls ---------------- */
function renderMeetings() {
  setRows('meetingsTable', visibleMeetings().map(m => `
    <tr>
      <td>${shortDate(m.date)}</td>
      <td>${m.time}</td>
      <td><strong>${esc(m.client)}</strong></td>
      <td>${esc(m.rm)}</td>
      <td><span class="badge badge-info">${esc(m.type)}</span></td>
      <td>${esc(m.agenda)}</td>
      <td>${statusBadge(m.status)}</td>
      <td><button class="btn btn-sm btn-info" onclick="showToast('Meeting details opened','info')"><i class="fas fa-eye"></i></button></td>
    </tr>`).join(''));
}

function renderCalls() {
  setRows('callsTable', visibleCalls().map(c => `
    <tr>
      <td>${shortDate(c.date)}</td>
      <td>${c.time}</td>
      <td><strong>${esc(c.client)}</strong></td>
      <td>${esc(c.rm)}</td>
      <td><span class="badge ${c.direction === 'Inbound' ? 'badge-success' : 'badge-info'}">${esc(c.direction)}</span></td>
      <td>${c.duration}</td>
      <td>${esc(c.purpose)}</td>
      <td>${esc(c.outcome)}</td>
      <td><button class="btn btn-sm btn-info" onclick="showToast('Call recording opened','info')"><i class="fas fa-phone"></i></button></td>
    </tr>`).join(''));
}

/* ---------------- KYC ---------------- */
function renderKYC() {
  const f = State.kycFilters;
  const base = visibleKYC();
  const list = base.filter(k =>
    (!f.status || k.kycStatus === f.status) &&
    (!f.account || k.accountStatus === f.account) &&
    matches(k.client + k.pendingReason + k.assigned, f.search)
  );
  document.getElementById('kycCount') && (document.getElementById('kycCount').textContent =
    base.filter(k => k.kycStatus !== 'KYC Completed').length);
  setRows('kycTable', list.map(k => `
    <tr>
      <td><strong>${esc(k.client)}</strong></td>
      <td>${statusBadge(k.kycStatus)}</td>
      <td>${statusBadge(k.accountStatus)}</td>
      <td>${esc(k.pendingReason)}</td>
      <td>${k.documents}</td>
      <td>${k.submitted === '—' ? '—' : shortDate(k.submitted)}</td>
      <td>${esc(k.assigned)}</td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-primary" onclick="openKYCModal('${k.id}')"><i class="fas fa-id-card"></i></button>
          <button class="btn btn-sm btn-secondary" onclick="showToast('Reminder sent to ${esc(k.client)}','success')"><i class="fas fa-bell"></i></button>
        </div>
      </td>
    </tr>`).join(''));
}

function renderPendingDocs() {
  setRows('pendingDocsTable', visiblePendingDocs().map(p => `
    <tr>
      <td><strong>${esc(p.client)}</strong></td>
      <td>${esc(p.doc)}</td>
      <td>${statusBadge(p.status)}</td>
      <td>${shortDate(p.requested)}</td>
      <td>${p.followups}</td>
      <td><button class="btn btn-sm btn-primary" onclick="showToast('Document reminder sent to ${esc(p.client)}','success')"><i class="fas fa-paper-plane"></i> Remind</button></td>
    </tr>`).join(''));
}

function renderAccountStatus() {
  setRows('accountStatusTable', visibleKYC().filter(k => k.accountStatus !== 'Active').map(k => `
    <tr>
      <td><strong>${esc(k.client)}</strong></td>
      <td>${statusBadge(k.accountStatus)}</td>
      <td>${k.submitted === '—' ? '—' : shortDate(k.submitted)}</td>
      <td>${esc(k.pendingReason)}</td>
      <td>${statusBadge(k.kycStatus)}</td>
      <td>${esc(k.assigned)}</td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Status updated','success')"><i class="fas fa-sync"></i> Update</button></td>
    </tr>`).join(''));
}

function openKYCModal(id) {
  const k = KYC.find(x => x.id === id);
  if (!k) return;
  if (!isAdmin() && k.assigned !== myName()) { showToast('This KYC record is not assigned to you.', 'warning', 'Access restricted'); return; }
  const body = document.getElementById('kycModalBody');
  const title = document.getElementById('kycModalTitle');
  if (title) title.textContent = 'KYC — ' + k.client;
  if (body) body.innerHTML = `
    <div class="form-grid">
      <div class="form-group"><label>Client</label><input class="form-control" value="${esc(k.client)}" readonly></div>
      <div class="form-group"><label>KYC Status</label><input class="form-control" value="${esc(k.kycStatus)}" readonly></div>
      <div class="form-group"><label>Account Status</label><input class="form-control" value="${esc(k.accountStatus)}" readonly></div>
      <div class="form-group"><label>Documents</label><input class="form-control" value="${esc(k.documents)}" readonly></div>
      <div class="form-group"><label>Pending Reason</label><input class="form-control" value="${esc(k.pendingReason)}" readonly></div>
      <div class="form-group"><label>Assigned To</label><input class="form-control" value="${esc(k.assigned)}" readonly></div>
      <div class="form-group full-width"><label>Update KYC Status</label>
        <select class="form-control" id="kycUpdateStatus">
          <option ${k.kycStatus==='Not Started'?'selected':''}>Not Started</option>
          <option ${k.kycStatus==='Documents Pending'?'selected':''}>Documents Pending</option>
          <option ${k.kycStatus==='KYC In Progress'?'selected':''}>KYC In Progress</option>
          <option ${k.kycStatus==='KYC Submitted'?'selected':''}>KYC Submitted</option>
          <option ${k.kycStatus==='KYC Completed'?'selected':''}>KYC Completed</option>
          <option ${k.kycStatus==='KYC Rejected'?'selected':''}>KYC Rejected</option>
        </select>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal('kycModal')">Cancel</button>
      <button class="btn btn-primary" onclick="saveKYC('${k.id}')">Save Changes</button>
    </div>`;
  openModal('kycModal');
}

function saveKYC(id) {
  const k = KYC.find(x => x.id === id);
  if (!k) return;
  if (!isAdmin() && k.assigned !== myName()) { showToast('This KYC record is not assigned to you.', 'warning', 'Access restricted'); return; }
  const v = document.getElementById('kycUpdateStatus')?.value;
  if (v) k.kycStatus = v;
  recordChange({ adminTitle: 'KYC status updated', adminDetail: 'KYC status for ' + k.client + ' changed to ' + v + '.', icon: 'fas fa-id-card', assignee: k.assigned });
  closeModal('kycModal');
  renderKYC();
  renderAccountStatus();
  showToast('KYC status updated for ' + k.client, 'success');
}
/* ---------------- Products ---------------- */
function renderProducts() {
  const f = State.productFilters;
  const list = PRODUCTS.filter(p =>
    (!f.category || p.category === f.category) &&
    matches(p.name + p.code + p.subCategory + p.description, f.search)
  );
  setRows('productsTable', list.map(p => `
    <tr>
      <td><strong>${p.code}</strong></td>
      <td>${esc(p.name)}</td>
      <td><span class="badge badge-info">${esc(p.category)}</span></td>
      <td>${esc(p.subCategory)}</td>
      <td style="max-width:260px;color:var(--text-secondary)">${esc(p.description)}</td>
      <td>${esc(p.pricing)}</td>
      <td>${statusBadge(p.status)}</td>
      <td>
        ${isAdmin()
          ? `<div style="display:flex;gap:4px">
               <button class="btn btn-sm btn-secondary" onclick="openProductModal('${p.code}')"><i class="fas fa-edit"></i></button>
               <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p.code}')"><i class="fas fa-trash"></i></button>
             </div>`
          : `<span class="badge badge-info"><i class="fas fa-lock"></i> View only</span>`}
      </td>
    </tr>`).join(''));
}

/* ---------------- Opportunities ---------------- */
function renderOpportunities() {
  const f = State.oppFilters;
  const list = visibleOpportunities().filter(o =>
    (!f.stage || o.stage === f.stage) &&
    (!f.product || o.product === f.product) &&
    (!f.rm || o.rm === f.rm) &&
    matches(o.client + o.product + o.nextAction, f.search)
  );
  setRows('opportunitiesTable', list.map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${esc(o.client)}</td>
      <td>${esc(o.product)}</td>
      <td>${statusBadge(o.stage)}</td>
      <td>${money(o.value)}</td>
      <td>
        <div style="display:flex;align-items:center;gap:6px">
          <div class="progress" style="width:56px;height:6px;background:var(--border-color);border-radius:4px;overflow:hidden">
            <div style="width:${o.probability}%;height:100%;background:${o.probability >= 70 ? 'var(--accent-green)' : o.probability >= 40 ? 'var(--accent-orange)' : 'var(--accent-red)'}"></div>
          </div>
          <span>${o.probability}%</span>
        </div>
      </td>
      <td>${shortDate(o.expectedClose)}</td>
      <td>${esc(o.rm)}</td>
      <td>${esc(o.nextAction)}</td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-secondary" onclick="openOpportunityModal('${o.id}')"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-danger" onclick="deleteOpportunity('${o.id}')"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`).join(''));
}

/* ---------------- Client Product Matrix ---------------- */
function renderClientMatrix() {
  const products = ['Equity','F&O','Commodity','Currency','Mutual Funds','SIP','IPO','PMS','Life Insurance','General Insurance','Demat','PAN Services','LAS'];
  const q = State.matrixSearch;
  const list = visibleClients().filter(c => matches(c.name, q));
  setRows('clientMatrixTable', list.map(c => {
    const cells = products.map(p => {
      const has = c.products.some(x => x.toLowerCase() === p.toLowerCase() || (p === 'LAS' && x.includes('Loan')));
      return `<td>${has ? '<span class="product-status existing"><i class="fas fa-check"></i></span>' : '<span class="product-status not-interested">—</span>'}</td>`;
    }).join('');
    return `<tr><td><strong>${esc(c.name)}</strong></td><td><span class="badge badge-gold">${c.segment}</span></td>${cells}</tr>`;
  }).join(''));
}

/* ---------------- Pipeline ---------------- */
const PIPELINE_STAGES = [
  { key:'new',       label:'New',            status:'New',           test: l => l.status === 'New' },
  { key:'contacted', label:'Contacted',      status:'Contacted',     test: l => l.status === 'Contacted' || l.status === 'Follow-up' },
  { key:'qualified', label:'Qualified',      status:'Qualified',     test: l => l.status === 'Qualified' || l.status === 'Interested' },
  { key:'kyc',       label:'KYC Started',    status:'KYC Started',   test: l => l.status === 'KYC Started' || l.status === 'KYC Completed' },
  { key:'opened',    label:'Account Opened', status:'Account Opened',test: l => l.status === 'Account Opened' },
  { key:'active',    label:'Activated',      status:'Activated',     test: l => l.status === 'Activated' || l.status === 'Converted' }
];

function moveLeadStage(id, stageKey) {
  const lead = LEADS.find(l => l.id === id);
  const stage = PIPELINE_STAGES.find(s => s.key === stageKey);
  if (!lead || !stage) return;
  if (!isAdmin() && lead.rm !== myName()) { showToast('You can only update your own leads.', 'warning'); return; }
  if (lead.status === stage.status) return;
  lead.status = stage.status;
  if (stage.status === 'New') lead.nextFollowup = lead.nextFollowup || '2026-11-29';
  recordChange({ adminTitle: 'Lead stage changed', adminDetail: 'moved ' + lead.name + ' to ' + stage.label + '.', icon: 'fas fa-project-diagram', assignee: lead.rm });
  renderPipeline();
  renderLeads();
  showToast(lead.name + ' moved to ' + stage.label, 'success');
}

function initPipelineDnD() {
  const view = document.getElementById('pipelineView');
  if (!view) return;
  let draggingId = null;

  view.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.pipeline-card');
    if (!card) return;
    draggingId = card.dataset.leadId;
    card.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', draggingId);
  });

  view.addEventListener('dragend', () => {
    draggingId = null;
    $$('.pipeline-card.dragging', view).forEach(c => c.classList.remove('dragging'));
    $$('.pipeline-column.drag-over', view).forEach(c => c.classList.remove('drag-over'));
  });

  view.addEventListener('dragover', (e) => {
    const col = e.target.closest('.pipeline-column');
    if (!col || !draggingId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    $$('.pipeline-column', view).forEach(c => c.classList.remove('drag-over'));
    col.classList.add('drag-over');
  });

  view.addEventListener('dragleave', (e) => {
    const col = e.target.closest('.pipeline-column');
    if (col && !col.contains(e.relatedTarget)) col.classList.remove('drag-over');
  });

  view.addEventListener('drop', (e) => {
    const col = e.target.closest('.pipeline-column');
    if (!col) return;
    e.preventDefault();
    const id = draggingId || e.dataTransfer.getData('text/plain');
    $$('.pipeline-column', view).forEach(c => c.classList.remove('drag-over'));
    draggingId = null;
    if (id) moveLeadStage(id, col.dataset.stage);
  });
}

function renderPipeline() {
  const view = document.getElementById('pipelineView');
  if (!view) return;
  view.innerHTML = PIPELINE_STAGES.map(stage => {
    const cards = visibleLeads().filter(stage.test);
    const total = cards.reduce((s, c) => s + (c.expectedValue || 0), 0);
    return `<div class="pipeline-column ${stage.key}" data-stage="${stage.key}">
      <div class="pipeline-header"><span>${stage.label}</span><span class="count">${cards.length}</span></div>
      <div class="pipeline-cards">
        ${cards.map(c => `
          <div class="pipeline-card" draggable="true" data-lead-id="${esc(c.id)}" title="Drag to change stage · Click to edit">
            <div class="pipeline-card-header">
              <span class="pipeline-card-client"><i class="fas fa-grip-vertical drag-grip"></i> ${esc(c.name)}</span>
              <span class="pipeline-card-value">${money(c.expectedValue)}</span>
            </div>
            <div class="pipeline-card-product">${c.products.join(', ')}</div>
            <div class="pipeline-card-meta">
              <span><i class="fas fa-user"></i> ${esc(c.rm)}</span>
              <span>${c.nextFollowup ? shortDate(c.nextFollowup) : '—'}</span>
            </div>
            <div class="pipeline-card-actions">
              <select class="pipeline-stage-select" title="Move to stage" onclick="event.stopPropagation()" onchange="moveLeadStage('${esc(c.id)}', this.value)">
                ${PIPELINE_STAGES.map(s => `<option value="${s.key}" ${s.test(c) ? 'selected' : ''}>${s.label}</option>`).join('')}
              </select>
              <button class="pipeline-edit" onclick="event.stopPropagation(); editLead('${esc(c.id)}')" title="Edit lead"><i class="fas fa-pen"></i></button>
            </div>
          </div>`).join('')}
        <button class="pipeline-add" onclick="openLeadModal()">+ Add Lead</button>
      </div>
      <div style="padding:8px 12px;font-size:12px;color:var(--text-muted)">Pipeline value: <strong style="color:var(--primary)">${money(total)}</strong></div>
    </div>`;
  }).join('');
}

/* ---------------- IPO ---------------- */
function renderIPOKPIs() {
  const el = document.getElementById('ipoKPIs');
  if (!el) return;
  const base = visibleIPO();
  const total = base.length;
  const worth = base.filter(i => i.recommendation === 'Worth Applying').length;
  const notWorth = base.filter(i => i.recommendation === 'Not Worth Applying').length;
  const allotted = base.filter(i => i.status === 'Allotted').length;
  const pending = base.filter(i => i.status === 'Mandate Pending' || i.status === 'Applied').length;
  const cards = [
    { label:'Total Applications', value: total, icon:'fa-file-signature', color:'gold' },
    { label:'Worth Applying',     value: worth, icon:'fa-circle-check', color:'green' },
    { label:'Not Worth Applying', value: notWorth, icon:'fa-circle-xmark', color:'red' },
    { label:'Allotted',           value: allotted, icon:'fa-check-circle', color:'green' },
    { label:'Pending',            value: pending, icon:'fa-clock', color:'orange' }
  ];
  el.innerHTML = cards.map(c => `
    <div class="kpi-card">
      <div class="kpi-icon ${c.color}"><i class="fas ${c.icon}"></i></div>
      <div class="kpi-content">
        <div class="kpi-label">${c.label}</div>
        <div class="kpi-value">${c.value}</div>
      </div>
    </div>`).join('');
  document.getElementById('ipoCount') && (document.getElementById('ipoCount').textContent = pending);
}

function renderIPO() {
  const f = State.ipoFilters;
  const list = visibleIPO().filter(i =>
    (!f.status || i.status === f.status) &&
    (!f.mandate || i.mandate === f.mandate) &&
    (!f.recommendation || i.recommendation === f.recommendation) &&
    matches(i.ipoName + i.client + i.id + i.recommendation, f.search)
  );
  setRows('ipoTable', list.map(i => {
    const rm = CLIENTS.find(c => c.name === i.client)?.rm || '—';
    return `<tr>
      <td><strong>${esc(i.ipoName)}</strong></td>
      <td>${recommendationBadge(i.recommendation)}</td>
      <td>${esc(i.client)}</td>
      <td>${shortDate(i.date)}</td>
      <td>${money(i.amount)}</td>
      <td>${i.quantity}</td>
      <td>${esc(i.upi)}</td>
      <td>${statusBadge(i.mandate)}</td>
      <td>${statusBadge(i.status)}</td>
      <td>${esc(i.allotment)}</td>
      <td>${esc(i.refund)}</td>
      <td>${esc(rm)}</td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-secondary" onclick="openIPOModal('${i.id}')"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-danger" onclick="deleteIPO('${i.id}')"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join(''));
}

/* ---------------- Service & Support ---------------- */
function renderTickets() {
  const f = State.ticketFilters;
  const base = visibleTickets();
  const list = base.filter(t =>
    (!f.status || t.status === f.status) &&
    (!f.priority || t.priority === f.priority) &&
    (!f.category || t.category === f.category) &&
    matches(t.id + t.client + t.category, f.search)
  );
  document.getElementById('ticketsCount') && (document.getElementById('ticketsCount').textContent =
    base.filter(t => t.status !== 'Closed' && t.status !== 'Resolved').length);
  setRows('ticketsTable', list.map(t => `
    <tr>
      <td><strong>${t.id}</strong></td>
      <td>${esc(t.client)}</td>
      <td>${esc(t.type)}</td>
      <td>${esc(t.category)}</td>
      <td>${priorityBadge(t.priority)}</td>
      <td>${esc(t.assigned)}</td>
      <td>${shortDate(t.raised)}</td>
      <td>${t.sla}h</td>
      <td>${statusBadge(t.status)}</td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-secondary" onclick="openTicketModal('${t.id}')"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-success" onclick="resolveTicket('${t.id}')"><i class="fas fa-check"></i></button>
        </div>
      </td>
    </tr>`).join(''));
}

function renderMyTickets() {
  setRows('myTicketsTable', (isAdmin() ? TICKETS : TICKETS.filter(t => t.assigned === myName())).map(t => `
    <tr>
      <td><strong>${t.id}</strong></td>
      <td>${esc(t.client)}</td>
      <td>${esc(t.type)}</td>
      <td>${priorityBadge(t.priority)}</td>
      <td>${shortDate(t.raised)}</td>
      <td>${statusBadge(t.status)}</td>
      <td><button class="btn btn-sm btn-success" onclick="resolveTicket('${t.id}')"><i class="fas fa-check"></i> Resolve</button></td>
    </tr>`).join(''));
}

function renderSLA() {
  const now = new Date('2026-11-27T12:00:00');
  setRows('slaTable', visibleTickets().map(t => {
    const elapsed = Math.max(1, Math.round((now - new Date(t.raised + 'T09:00:00')) / 3600000));
    const remaining = t.sla - elapsed;
    const breached = remaining < 0;
    return `<tr>
      <td><strong>${t.id}</strong></td>
      <td>${esc(t.client)}</td>
      <td>${esc(t.category)}</td>
      <td>${priorityBadge(t.priority)}</td>
      <td>${t.sla}h</td>
      <td>${elapsed}h</td>
      <td style="color:${breached ? 'var(--accent-red)' : 'var(--accent-green)'};font-weight:600">${breached ? 'Breached ' + Math.abs(remaining) + 'h' : remaining + 'h'}</td>
      <td>${breached ? '<span class="badge badge-danger">SLA Breach</span>' : '<span class="badge badge-success">Within SLA</span>'}</td>
    </tr>`;
  }).join(''));
}

function resolveTicket(id) {
  const t = TICKETS.find(x => x.id === id);
  if (!t) return;
  if (!isAdmin() && t.assigned !== myName()) { showToast('You can only resolve your own tickets.', 'warning'); return; }
  t.status = 'Resolved';
  recordChange({ adminTitle: 'Ticket resolved', adminDetail: 'resolved ticket ' + id + '.', icon: 'fas fa-check-circle', assignee: t.assigned });
  renderTickets(); renderMyTickets();
  showToast('Ticket ' + id + ' resolved', 'success');
}
/* ---------------- Portfolio ---------------- */
const PORTFOLIO = CLIENTS.map(c => {
  const base = c.revenue * 42 + 250000;
  return {
    client: c.name, segment: c.segment, rm: c.rm,
    total: base,
    equity: Math.round(base * 0.38), mf: Math.round(base * 0.24),
    pms: Math.round(base * 0.18), ipo: Math.round(base * 0.08),
    insurance: Math.round(base * 0.12),
    lastReview: c.lastActivity, nextReview: '2026-12-15'
  };
});

function renderPortfolio() {
  const f = State.portfolioFilters;
  const list = visiblePortfolio().filter(p =>
    (!f.segment || p.segment === f.segment) &&
    (!f.rm || p.rm === f.rm) &&
    matches(p.client, f.search)
  );
  setRows('portfolioTable', list.map(p => `
    <tr>
      <td><strong>${esc(p.client)}</strong></td>
      <td><span class="badge badge-gold">${p.segment}</span></td>
      <td><strong style="color:var(--primary)">${money(p.total)}</strong></td>
      <td>${money(p.equity)}</td>
      <td>${money(p.mf)}</td>
      <td>${money(p.pms)}</td>
      <td>${money(p.ipo)}</td>
      <td>${money(p.insurance)}</td>
      <td>${shortDate(p.lastReview)}</td>
      <td>${shortDate(p.nextReview)}</td>
      <td>${esc(p.rm)}</td>
      <td><button class="btn btn-sm btn-primary" onclick="viewClient360ByName('${esc(p.client)}')"><i class="fas fa-chart-pie"></i> Review</button></td>
    </tr>`).join(''));
}

/* ---------------- Revenue & Performance ---------------- */
function ownProductRevenue() {
  const clients = visibleClients();
  const book = clients.reduce((s, c) => s + (c.revenue || 0), 0);
  const counts = {};
  clients.forEach(c => (c.products || []).forEach(p => { counts[p] = (counts[p] || 0) + 1; }));
  const totalCount = Object.values(counts).reduce((s, n) => s + n, 0) || 1;
  return Object.entries(counts).map(([product, count]) => ({
    product, count,
    revenue: Math.round(book * count / totalCount),
    growth: 0
  })).sort((a, b) => b.revenue - a.revenue);
}

function renderRevenue() {
  const admin = isAdmin();
  const me = myName();
  const perf = RM_PERFORMANCE.find(p => p.rm === me) || { target: 6000000, achievement: 0, clients: 0 };
  const myClients = visibleClients();
  const myRevenue = myClients.reduce((s, c) => s + (c.revenue || 0), 0);
  const achievementPct = perf.target ? Math.round(perf.achievement / perf.target * 100) : 0;

  const kpis = admin ? REVENUE_KPIS : [
    { label:'My Revenue (YTD)',    value: money(myRevenue), change:'own client book', trend:'positive', icon:'fa-rupee-sign', color:'gold' },
    { label:'My Target Achievement', value: pct(achievementPct), change: money(perf.achievement) + ' achieved', trend: achievementPct >= 80 ? 'positive' : 'negative', icon:'fa-bullseye', color:'green' },
    { label:'My Avg Revenue/Client', value: money(myClients.length ? Math.round(myRevenue / myClients.length) : 0), change:'across ' + myClients.length + ' clients', trend:'positive', icon:'fa-user-tag', color:'blue' },
    { label:'My Active Clients',   value: myClients.filter(c => c.status === 'Active').length, change:'of ' + myClients.length + ' assigned', trend:'positive', icon:'fa-users', color:'orange' }
  ];

  const kpisEl = document.getElementById('revenueKPIs');
  if (kpisEl) {
    kpisEl.innerHTML = kpis.map(k => `
      <div class="kpi-card">
        <div class="kpi-icon ${k.color}"><i class="fas ${k.icon}"></i></div>
        <div class="kpi-content">
          <div class="kpi-label">${k.label}</div>
          <div class="kpi-value">${k.value}</div>
          <div class="kpi-change ${k.trend}"><i class="fas fa-arrow-${k.trend === 'positive' ? 'up' : 'down'}"></i> ${k.change}</div>
        </div>
      </div>`).join('');
  }

  const perfRows = admin ? RM_PERFORMANCE : RM_PERFORMANCE.filter(r => r.rm === me);
  setRows('revenueRMTable', perfRows.map(r => {
    const p = Math.round(r.achievement / r.target * 100);
    const gap = r.achievement - r.target;
    const newRev = Math.round(r.achievement * 0.28);
    const existing = r.achievement - newRev;
    return `<tr>
      <td><strong>${esc(r.rm)}</strong></td>
      <td>${money(r.target)}</td>
      <td>${money(r.achievement)}</td>
      <td><span class="badge ${p >= 100 ? 'badge-success' : p >= 80 ? 'badge-gold' : 'badge-danger'}">${p}%</span></td>
      <td style="color:${gap >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}">${gap >= 0 ? '+' : ''}${money(gap)}</td>
      <td>${money(newRev)}</td>
      <td>${money(existing)}</td>
      <td>${money(Math.round(r.achievement / r.clients))}</td>
    </tr>`;
  }).join(''));

  const productRows = admin ? PRODUCT_REVENUE : ownProductRevenue();
  setRows('productRevenueTable', productRows.map(p => `
    <tr>
      <td><strong>${esc(p.product)}</strong></td>
      <td>${money(p.revenue)}</td>
      <td>${p.count}</td>
      <td>${money(p.count ? Math.round(p.revenue / p.count) : 0)}</td>
      <td style="color:${p.growth >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'}">${p.growth >= 0 ? '+' : ''}${p.growth}%</td>
    </tr>`).join(''));

  drawRevenueCharts();
}

function drawRevenueCharts() {
  if (typeof Chart === 'undefined') return;
  const productRows = isAdmin() ? PRODUCT_REVENUE : ownProductRevenue();
  const c1 = document.getElementById('revenueByProductChart');
  if (c1) {
    if (State.charts.byProduct) State.charts.byProduct.destroy();
    State.charts.byProduct = new Chart(c1, {
      type: 'doughnut',
      data: {
        labels: productRows.map(p => p.product),
        datasets: [{ data: productRows.map(p => p.revenue),
          backgroundColor: ['#0B1D3A','#D4A843','#3B82F6','#10B981','#F59E0B','#8B5CF6','#EF4444','#14B8A6','#F43F5E'],
          borderWidth: 2, borderColor: '#fff' }]
      },
      options: { responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{ position:'right', labels:{ boxWidth:12, font:{ size:11 }, color:'#64748B' } } } }
    });
  }
  if (!isAdmin()) return; // employees never see the company-wide RM comparison
  const c2 = document.getElementById('revenueByRMChart');
  if (c2) {
    if (State.charts.byRM) State.charts.byRM.destroy();
    State.charts.byRM = new Chart(c2, {
      type: 'bar',
      data: {
        labels: RM_PERFORMANCE.map(r => r.rm.split(' ')[0]),
        datasets: [{ label:'Achievement', data: RM_PERFORMANCE.map(r => r.achievement / 100000),
          backgroundColor:'#0B1D3A', borderRadius:6, borderSkipped:false },
          { label:'Target', data: RM_PERFORMANCE.map(r => r.target / 100000),
          backgroundColor:'#D4A843', borderRadius:6, borderSkipped:false }]
      },
      options: { responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{ labels:{ boxWidth:12, color:'#64748B' } } },
        scales:{ y:{ beginAtZero:true, grid:{ color:'#E2E8F0' }, ticks:{ color:'#64748B' } },
                 x:{ grid:{ display:false }, ticks:{ color:'#64748B' } } } }
    });
  }
}

/* ---------------- Reports ---------------- */
function renderReports() {
  const scope = document.getElementById('reportScopeText');
  if (scope) scope.textContent = isAdmin()
    ? 'Admin scope: company-wide data is included.'
    : 'Employee scope: only records assigned to ' + myName() + ' are included.';

  Object.entries(REPORT_DEFS).forEach(([elId, reports]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = reports.map(([name, desc]) => `
      <div class="report-item" data-report="${esc(name)}" onclick="generatePDFReport(this.dataset.report)" role="button" tabindex="0">
        <div class="report-item-info">
          <i class="fas fa-file-pdf"></i>
          <div>
            <div class="report-item-name">${esc(name)}</div>
            <div class="report-item-desc">${esc(desc)}</div>
          </div>
        </div>
        <span class="report-item-action"><i class="fas fa-download"></i> PDF</span>
      </div>`).join('');
  });
}

/* ---------------- PDF report export (jsPDF + AutoTable) ---------------- */
function pdfSlug(text) {
  return String(text || 'report').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'report';
}

/* jsPDF's built-in Helvetica uses WinAnsi and cannot encode the rupee glyph,
   so PDF tables and headers use a plain "Rs" prefix instead. */
function pdfMoney(n) {
  return money(n).replace('₹', 'Rs ');
}

function generatePDFReport(reportName = 'Full MIS Report') {
  const jspdf = window.jspdf;
  if (!jspdf || typeof jspdf.jsPDF !== 'function') {
    showToast('PDF library is still loading. Check your connection and try again.', 'error', 'PDF unavailable');
    return;
  }
  const doc = new jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  if (typeof doc.autoTable !== 'function') {
    showToast('The PDF table plugin could not load. Please try again.', 'error', 'PDF unavailable');
    return;
  }

  const navy = [11, 29, 58];
  const gold = [212, 168, 67];
  const slate = [100, 116, 139];
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const now = new Date();
  const user = CURRENT_USER || { name:'Guest', displayRole:'Viewer', branch:'—' };
  const scopeLabel = isAdmin() ? 'Company-wide (Admin)' : 'My records (' + user.name + ')';
  const leads = visibleLeads();
  const clients = visibleClients();
  const ipos = visibleIPO();
  const tickets = visibleTickets();
  const tasks = visibleTasks();
  const kycRows = visibleKYC();
  const worth = ipos.filter(i => i.recommendation === 'Worth Applying').length;
  const notWorth = ipos.filter(i => i.recommendation === 'Not Worth Applying').length;
  const bookRevenue = clients.reduce((s, c) => s + (c.revenue || 0), 0);
  const openTickets = tickets.filter(t => !['Closed', 'Resolved'].includes(t.status)).length;
  const pendingTasks = tasks.filter(t => t.status !== 'Completed').length;

  const setHeader = (page) => {
    if (page === 1) {
      doc.setFillColor(navy[0], navy[1], navy[2]);
      doc.rect(0, 0, pageW, 118, 'F');
      doc.setFillColor(gold[0], gold[1], gold[2]);
      doc.rect(0, 118, pageW, 4, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(19);
      doc.setTextColor(255, 255, 255);
      doc.text('S.M. SECURITIES', margin, 44);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(gold[0], gold[1], gold[2]);
      doc.text('CLIENT PROFILE CRM  ·  MANAGEMENT INFORMATION REPORT', margin, 62);
      doc.setTextColor(203, 213, 225);
      doc.text('Generated: ' + dateStr(now) + ' at ' + now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' }), margin, 82);
      doc.text('Prepared for: ' + user.name + '  ·  ' + (user.displayRole || 'User') + '  ·  ' + (user.branch || '—'), margin, 98);
      doc.text('Scope: ' + scopeLabel, margin, 112);
      doc.setFillColor(gold[0], gold[1], gold[2]);
      doc.roundedRect(pageW - margin - 92, 32, 92, 24, 6, 6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(navy[0], navy[1], navy[2]);
      doc.text(isAdmin() ? 'ADMIN' : 'EMPLOYEE', pageW - margin - 46, 48, { align:'center' });
    } else {
      doc.setFillColor(navy[0], navy[1], navy[2]);
      doc.rect(0, 0, pageW, 30, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text('S.M. SECURITIES  ·  ' + reportName.toUpperCase(), margin, 19);
      doc.setTextColor(gold[0], gold[1], gold[2]);
      doc.text(isAdmin() ? 'ADMIN' : 'EMPLOYEE', pageW - margin, 19, { align:'right' });
    }
  };

  setHeader(1);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text(reportName, margin, 152);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.text('Business snapshot, client book, IPO recommendations and open actions prepared from the live CRM workspace.', margin, 168);

  // Summary metric cards
  doc.autoTable({
    startY: 184,
    body: [
      ['Leads', String(leads.length), 'Clients', String(clients.length), 'Client Book', pdfMoney(bookRevenue)],
      ['IPO Applications', String(ipos.length), 'Worth Applying', String(worth), 'Not Worth Applying', String(notWorth)],
      ['Open Tickets', String(openTickets), 'Pending Tasks', String(pendingTasks), 'KYC Incomplete', String(kycRows.filter(k => k.kycStatus !== 'KYC Completed').length)]
    ],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 5, textColor: navy, lineColor: [226, 232, 240], lineWidth: 0.6 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [245, 247, 250], cellWidth: 82 },
      2: { fontStyle: 'bold', fillColor: [245, 247, 250], cellWidth: 82 },
      4: { fontStyle: 'bold', fillColor: [245, 247, 250], cellWidth: 82 },
      1: { fontStyle: 'bold', textColor: navy, halign: 'center', cellWidth: 48 },
      3: { fontStyle: 'bold', textColor: navy, halign: 'center', cellWidth: 48 },
      5: { fontStyle: 'bold', textColor: navy, halign: 'right' }
    },
    margin: { left: margin, right: margin }
  });

  const addSection = (title, head, body, options = {}) => {
    if (!body.length) return;
    const startY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 184) + 22;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(navy[0], navy[1], navy[2]);
    doc.text(title, margin, startY);
    doc.autoTable({
      startY: startY + 8,
      head: [head],
      body,
      theme: 'striped',
      styles: { font: 'helvetica', fontSize: 7.6, cellPadding: 4, overflow: 'linebreak', textColor: [30, 41, 59] },
      headStyles: { fillColor: navy, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.6 },
      alternateRowStyles: { fillColor: [247, 249, 252] },
      margin: { left: margin, right: margin, top: 42 },
      ...options
    });
  };

  const leadStatuses = [...new Set(leads.map(l => l.status))];
  addSection(
    'Lead Pipeline by Status',
    ['Status', 'Leads', 'Expected Value'],
    leadStatuses.map(status => [
      status,
      String(leads.filter(l => l.status === status).length),
      pdfMoney(leads.filter(l => l.status === status).reduce((s, l) => s + (l.expectedValue || 0), 0))
    ])
  );

  addSection(
    isAdmin() ? 'Client Book (Top 20 by Revenue)' : 'My Client Book',
    ['Client', 'RM', 'Segment', 'Products', 'Revenue', 'Status'],
    [...clients].sort((a, b) => b.revenue - a.revenue).slice(0, 20).map(c => [
      c.name, c.rm, c.segment, (c.products || []).join(', '), pdfMoney(c.revenue), c.status
    ])
  );

  addSection(
    'IPO Applications & Recommendations',
    ['IPO', 'Client', 'Amount', 'Recommendation', 'Status', 'Allotment'],
    ipos.slice(0, 24).map(i => [
      i.ipoName, i.client, pdfMoney(i.amount), i.recommendation || '—', i.status, i.allotment || '—'
    ]),
    {
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 3) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = data.cell.raw === 'Worth Applying' ? [4, 120, 87] : [185, 28, 28];
        }
      }
    }
  );

  const productRows = isAdmin() ? PRODUCT_REVENUE : ownProductRevenue();
  addSection(
    isAdmin() ? 'Revenue by Product' : 'My Revenue by Product',
    ['Product', 'Revenue', 'Count', 'Avg Value', 'Growth'],
    productRows.map(p => [
      p.product, pdfMoney(p.revenue), String(p.count),
      pdfMoney(p.count ? Math.round(p.revenue / p.count) : 0), (p.growth >= 0 ? '+' : '') + p.growth + '%'
    ])
  );

  addSection(
    'Open Tasks & Follow-ups',
    ['Task', 'Client', 'Due', 'Priority', 'Status', 'Assigned'],
    tasks.filter(t => t.status !== 'Completed').slice(0, 18).map(t => [
      t.title, t.client, shortDate(t.due), t.priority, t.status, t.assigned
    ])
  );

  addSection(
    'KYC / Onboarding Pending',
    ['Client', 'KYC Status', 'Account Status', 'Pending Reason', 'Documents', 'Assigned'],
    kycRows.filter(k => k.kycStatus !== 'KYC Completed').slice(0, 18).map(k => [
      k.client, k.kycStatus, k.accountStatus, k.pendingReason, k.documents, k.assigned
    ])
  );

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    if (i > 1) setHeader(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.6);
    doc.line(margin, pageH - 34, pageW - margin, pageH - 34);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(slate[0], slate[1], slate[2]);
    doc.text('S.M. Securities  ·  Confidential — internal use only', margin, pageH - 20);
    doc.text('Page ' + i + ' of ' + pages, pageW - margin, pageH - 20, { align: 'right' });
  }

  doc.save('SM-Securities_' + pdfSlug(reportName) + '_' + new Date().toISOString().slice(0, 10) + '.pdf');
  showToast('PDF report downloaded: ' + reportName, 'success', 'Report ready');
}

/* ---------------- Employees ---------------- */
function renderEmployees() {
  if (!isAdmin()) return;
  const all = [...RM_LIST, ...OTHER_EMPLOYEES];
  const f = State.empFilters;
  const list = all.filter(e =>
    (!f.role || e.role === f.role) &&
    (!f.status || e.status === f.status) &&
    matches(e.name + e.email + e.id + e.branch, f.search)
  );
  setRows('employeesTable', list.map(e => `
    <tr>
      <td><strong>${e.id}</strong></td>
      <td>${esc(e.name)}</td>
      <td><span class="badge badge-info">${e.role === 'RM' ? 'Relationship Manager' : esc(e.role)}</span></td>
      <td>${esc(e.branch)}</td>
      <td>${esc(e.email)}</td>
      <td>${esc(e.mobile)}</td>
      <td>${shortDate(e.joiningDate)}</td>
      <td>${statusBadge(e.status)}</td>
      <td>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-secondary" onclick="openEmployeeModal('${e.id}')"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-danger" onclick="deleteEmployee('${e.id}')"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`).join(''));
}

function renderRMs() {
  if (!isAdmin()) return;
  const rows = RM_LIST.map(r => {
    const perf = RM_PERFORMANCE.find(p => p.rm === r.name) || { target: 3000000, achievement: 0 };
    const p = Math.round(perf.achievement / perf.target * 100);
    return `<tr>
      <td><strong>${esc(r.name)}</strong></td>
      <td>${esc(r.branch)}</td>
      <td>${LEADS.filter(l => l.rm === r.name).length}</td>
      <td>${CLIENTS.filter(c => c.rm === r.name).length}</td>
      <td>${CLIENTS.filter(c => c.rm === r.name && c.status === 'Active').length}</td>
      <td>${CLIENTS.filter(c => c.rm === r.name && c.status === 'Inactive').length}</td>
      <td>${money(perf.achievement)}</td>
      <td>${money(perf.target)}</td>
      <td><span class="badge ${p >= 100 ? 'badge-success' : p >= 80 ? 'badge-gold' : 'badge-danger'}">${p}%</span></td>
      <td><button class="btn btn-sm btn-info" onclick="showToast('RM profile: ${esc(r.name)}','info')"><i class="fas fa-eye"></i></button></td>
    </tr>`;
  }).join('');
  setRows('rmsTable', rows);
}

function renderTeams() {
  if (!isAdmin()) return;
  const branches = [...new Set(RM_LIST.map(r => r.branch))];
  const rows = branches.map(b => {
    const members = RM_LIST.filter(r => r.branch === b);
    const leads = LEADS.filter(l => members.some(m => m.name === l.rm)).length;
    const clients = CLIENTS.filter(c => members.some(m => m.name === c.rm)).length;
    const rev = RM_PERFORMANCE.filter(p => members.some(m => m.name === p.rm)).reduce((s, p) => s + p.achievement, 0);
    const target = RM_PERFORMANCE.filter(p => members.some(m => m.name === p.rm)).reduce((s, p) => s + p.target, 0);
    return `<tr>
      <td><strong>${esc(b)} Branch</strong></td>
      <td>${esc(members[0]?.name || '—')}</td>
      <td>${members.length}</td>
      <td>${leads}</td>
      <td>${clients}</td>
      <td>${money(rev)}</td>
      <td>${money(target)}</td>
      <td><button class="btn btn-sm btn-info" onclick="showToast('Team details opened','info')"><i class="fas fa-eye"></i></button></td>
    </tr>`;
  }).join('');
  setRows('teamsTable', rows);
}

function renderTargets() {
  if (!isAdmin()) return;
  setRows('targetsTable', RM_PERFORMANCE.map(r => {
    const p = Math.round(r.achievement / r.target * 100);
    return `<tr>
      <td><strong>${esc(r.rm)}</strong></td>
      <td>Q3 FY27</td>
      <td>${r.leads}</td>
      <td>${Math.round(r.clients / 6)}</td>
      <td>${money(r.target)}</td>
      <td>${Math.round(r.clients / 3)}</td>
      <td><span class="badge ${p >= 100 ? 'badge-success' : p >= 80 ? 'badge-gold' : 'badge-danger'}">${p >= 100 ? 'Achieved' : 'On Track'}</span></td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Target edit opened','info')"><i class="fas fa-edit"></i></button></td>
    </tr>`;
  }).join(''));
}

/* ---------------- Tasks ---------------- */
function renderTaskBoard() {
  const board = document.getElementById('taskBoard');
  if (!board) return;
  const cols = [
    { key:'Pending',     label:'Pending' },
    { key:'In Progress', label:'In Progress' },
    { key:'Overdue',     label:'Overdue' },
    { key:'Completed',   label:'Completed' }
  ];
  const filter = State.taskFilter;
  const scopedTasks = visibleTasks();
  board.innerHTML = cols.map(col => {
    let items = scopedTasks.filter(t => t.status === col.key);
    if (filter !== 'all' && filter !== col.key.toLowerCase().replace(' ', '-')) {
      if (!(filter === 'pending' && col.key === 'Pending') &&
          !(filter === 'in-progress' && col.key === 'In Progress') &&
          !(filter === 'completed' && col.key === 'Completed') &&
          !(filter === 'overdue' && col.key === 'Overdue')) items = [];
    }
    return `<div class="task-column">
      <div class="task-column-header"><span>${col.label}</span><span class="count">${items.length}</span></div>
      <div class="task-list">
        ${items.map(t => `
          <div class="task-card ${t.status === 'Overdue' ? 'overdue' : ''}">
            <div class="task-card-header">
              <span class="task-title">${esc(t.title)}</span>
              <span class="task-priority ${t.priority.toLowerCase()}">${esc(t.priority)}</span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px">${esc(t.client)}</div>
            <div class="task-meta"><span><i class="fas fa-user"></i> ${esc(t.assigned)}</span><span><i class="fas fa-calendar"></i> ${shortDate(t.due)}</span></div>
            ${t.status !== 'Completed' ? `<button class="btn btn-sm btn-success" style="margin-top:8px;width:100%" onclick="completeTask('${t.id}')"><i class="fas fa-check"></i> Mark Complete</button>` : ''}
          </div>`).join('') || '<div style="text-align:center;color:var(--text-muted);font-size:12px;padding:16px">No tasks</div>'}
      </div>
    </div>`;
  }).join('');
}

function completeTask(id) {
  const t = TASKS.find(x => x.id === id);
  if (!t) return;
  if (!isAdmin() && t.assigned !== myName()) { showToast('You can only complete your own tasks.', 'warning'); return; }
  t.status = 'Completed';
  recordChange({ adminTitle: 'Task completed', adminDetail: 'completed task “' + t.title + '”.', icon: 'fas fa-check-circle', assignee: t.assigned });
  renderTaskBoard();
  showToast('Task completed: ' + t.title, 'success');
}

function renderEscalations() {
  setRows('escalationsTable', visibleEscalations().map(e => `
    <tr>
      <td><strong>${e.id}</strong></td>
      <td><span class="badge badge-info">${esc(e.type)}</span></td>
      <td>${esc(e.client)}</td>
      <td>${esc(e.issue)}</td>
      <td><span class="badge ${e.level === 'L3' ? 'badge-danger' : e.level === 'L2' ? 'badge-warning' : 'badge-info'}">${e.level}</span></td>
      <td>${esc(e.raisedBy)}</td>
      <td>${shortDate(e.raisedOn)}</td>
      <td>${statusBadge(e.status)}</td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Escalation ${e.id} opened','info')"><i class="fas fa-eye"></i></button></td>
    </tr>`).join(''));
}

function renderAutomation() {
  if (!isAdmin()) return;
  setRows('automationTable', AUTOMATION.map(a => `
    <tr>
      <td><strong>${esc(a.name)}</strong></td>
      <td>${esc(a.trigger)}</td>
      <td>${esc(a.condition)}</td>
      <td>${esc(a.action)}</td>
      <td>${esc(a.recipients)}</td>
      <td>${statusBadge(a.status)}</td>
      <td>${esc(a.lastRun)}</td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Rule editor opened','info')"><i class="fas fa-edit"></i></button></td>
    </tr>`).join(''));
}

/* ---------------- Settings ---------------- */
function renderRoles() {
  setRows('rolesTable', ROLES.map(r => `
    <tr>
      <td><strong>${esc(r.role)}</strong></td>
      <td>${esc(r.desc)}</td>
      <td><span class="badge badge-gold">${esc(r.access)}</span></td>
      <td style="font-size:12px;color:var(--text-secondary)">${esc(r.modules)}</td>
      <td>${statusBadge(r.status)}</td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Role permissions opened','info')"><i class="fas fa-edit"></i></button></td>
    </tr>`).join(''));
}

function renderWorkflows() {
  setRows('workflowsTable', WORKFLOWS.map(w => `
    <tr>
      <td><strong>${esc(w.name)}</strong></td>
      <td>${esc(w.trigger)}</td>
      <td>${w.steps} steps</td>
      <td>${statusBadge(w.status)}</td>
      <td>${esc(w.lastRun)}</td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Workflow editor opened','info')"><i class="fas fa-edit"></i></button></td>
    </tr>`).join(''));
}

function renderNotifications() {
  setRows('notificationsTable', NOTIFICATIONS.map(n => `
    <tr>
      <td><strong>${esc(n.template)}</strong></td>
      <td><span class="badge badge-info">${esc(n.channel)}</span></td>
      <td>${esc(n.trigger)}</td>
      <td>${esc(n.recipients)}</td>
      <td>${statusBadge(n.status)}</td>
      <td><button class="btn btn-sm btn-secondary" onclick="showToast('Notification template opened','info')"><i class="fas fa-edit"></i></button></td>
    </tr>`).join(''));
}
/* ---------------- Client Profile ---------------- */
function renderClient360Placeholder() {
  const c = document.getElementById('client360Container');
  if (!c || c.dataset.loaded === '1') return;
  c.innerHTML = `<div class="client-select-placeholder">
      <img src="./logo.png" alt="Client" class="client-placeholder-logo">
      <h3>Select a Client</h3>
      <p>Search and select a client to view their complete profile</p>
    </div>`;
}

function viewClient360ByName(name) {
  const client = CLIENTS.find(c => c.name === name);
  if (!client) { showToast('Client profile not found for ' + name, 'warning'); return; }
  if (!canAccessClient(client.name)) { showToast('This client is not assigned to you.', 'warning', 'Access restricted'); return; }
  viewClient360(client.id);
}

function viewClient360(id) {
  const c = CLIENTS.find(x => x.id === id);
  if (!c) { showToast('Client not found', 'error'); return; }
  if (!canAccessClient(c.name)) { showToast('This client is not assigned to you.', 'warning', 'Access restricted'); return; }
  switchModule('client360');
  const container = document.getElementById('client360Container');
  if (!container) return;
  container.dataset.loaded = '1';

  const acts = ACTIVITIES.filter(a => a.client === c.name);
  const opps = OPPORTUNITIES.filter(o => o.client === c.name);
  const kyc = KYC.find(k => k.client === c.name);
  const totalAum = c.revenue * 42 + 250000;

  container.innerHTML = `
    <div class="client-360-header">
      <div class="client-360-avatar">${initials(c.name)}</div>
      <div class="client-360-info">
        <div class="client-360-name">${esc(c.name)}</div>
        <div class="client-360-meta">
          <span><i class="fas fa-id-badge"></i> ${c.id}</span>
          <span><i class="fas fa-phone"></i> ${esc(c.mobile)}</span>
          <span><i class="fas fa-envelope"></i> ${esc(c.email)}</span>
          <span><i class="fas fa-id-card"></i> PAN: ${esc(c.pan || '—')}</span>
          <span><i class="fas fa-map-marker-alt"></i> ${esc([c.address, c.city, c.state, c.pincode].filter(Boolean).join(', '))}</span>
          <span><i class="fas fa-user-tie"></i> RM: ${esc(c.rm)}</span>
          <span>${statusBadge(c.status)}</span>
        </div>
      </div>
      <div class="client-360-stats">
        <div class="client-360-stat"><div class="client-360-stat-value">${money(totalAum)}</div><div class="client-360-stat-label">AUM</div></div>
        <div class="client-360-stat"><div class="client-360-stat-value">${c.products.length}</div><div class="client-360-stat-label">Products</div></div>
        <div class="client-360-stat"><div class="client-360-stat-value">${acts.length}</div><div class="client-360-stat-label">Activities</div></div>
      </div>
    </div>

    <div class="client-360-tabs">
      <button class="client-360-tab active" onclick="switch360Tab('overview', this)">Overview</button>
      <button class="client-360-tab" onclick="switch360Tab('activities', this)">Activities</button>
      <button class="client-360-tab" onclick="switch360Tab('products', this)">Products & Opportunities</button>
      <button class="client-360-tab" onclick="switch360Tab('kyc', this)">KYC & Documents</button>
      <button class="client-360-tab" onclick="switch360Tab('notes', this)">Notes</button>
    </div>

    <div class="client-360-tab-content active" id="c360-overview">
      <div class="kpi-grid" style="margin-bottom:16px">
        <div class="kpi-card"><div class="kpi-icon gold"><i class="fas fa-rupee-sign"></i></div><div class="kpi-content"><div class="kpi-label">Total Revenue</div><div class="kpi-value">${money(c.revenue)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icon blue"><i class="fas fa-layer-group"></i></div><div class="kpi-content"><div class="kpi-label">Segment</div><div class="kpi-value">${c.segment}</div></div></div>
        <div class="kpi-card"><div class="kpi-icon green"><i class="fas fa-calendar"></i></div><div class="kpi-content"><div class="kpi-label">Client Since</div><div class="kpi-value" style="font-size:16px">${dateStr(c.since)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icon orange"><i class="fas fa-clock"></i></div><div class="kpi-content"><div class="kpi-label">Last Activity</div><div class="kpi-value" style="font-size:16px">${dateStr(c.lastActivity)}</div></div></div>
      </div>
      <div class="table-card" style="margin-bottom:16px"><div class="table-header"><h3>Address &amp; PAN Details</h3>
        <button class="btn btn-sm btn-secondary" onclick="openClientModal('${c.id}')"><i class="fas fa-pen"></i> Edit</button></div>
        <div class="table-responsive"><table class="data-table"><tbody>
          <tr><th style="width:180px">PAN Number</th><td><strong>${esc(c.pan || '—')}</strong> ${c.panStatus ? `<span class="badge ${c.panStatus === 'Verified' ? 'badge-success' : 'badge-warning'}" style="margin-left:6px">${esc(c.panStatus)}</span>` : ''}</td><th style="width:180px">Aadhaar Number</th><td>${esc(c.aadhaar || '—')}</td></tr>
          <tr><th>Residential Address</th><td colspan="3">${esc([c.address, c.city, c.state, c.pincode].filter(Boolean).join(', ') || '—')}</td></tr>
          <tr><th>Date of Birth</th><td>${c.dob ? dateStr(c.dob) : '—'}</td><th>Gender</th><td>${esc(c.gender || '—')}</td></tr>
          <tr><th>Occupation</th><td>${esc(c.occupation || '—')}</td><th>Employer / Business</th><td>${esc(c.employer || '—')}</td></tr>
          <tr><th>Annual Income</th><td>${c.annualIncome ? money(c.annualIncome) : '—'}</td><th>Risk Profile</th><td>${esc(c.riskProfile || '—')}</td></tr>
        </tbody></table></div>
      </div>
      <div class="table-card"><div class="table-header"><h3>Products Held</h3></div>
        <div class="table-responsive"><table class="data-table"><thead><tr><th>Product</th><th>Status</th></tr></thead>
        <tbody>${c.products.map(p => `<tr><td>${esc(p)}</td><td><span class="badge badge-success">Active</span></td></tr>`).join('')}</tbody></table></div>
      </div>
    </div>

    <div class="client-360-tab-content" id="c360-activities">
      <div class="table-card"><div class="table-responsive"><table class="data-table">
        <thead><tr><th>Date</th><th>Type</th><th>Purpose</th><th>Outcome</th><th>Next Follow-up</th></tr></thead>
        <tbody>${acts.length ? acts.map(a => `<tr><td>${shortDate(a.date)}</td><td><span class="badge badge-info">${esc(a.type)}</span></td><td>${esc(a.purpose)}</td><td>${esc(a.outcome)}</td><td>${a.nextFollowup ? shortDate(a.nextFollowup) : '—'}</td></tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No activities</td></tr>'}</tbody>
      </table></div></div>
    </div>

    <div class="client-360-tab-content" id="c360-products">
      <div class="table-card"><div class="table-responsive"><table class="data-table">
        <thead><tr><th>Opportunity</th><th>Product</th><th>Stage</th><th>Value</th><th>Probability</th></tr></thead>
        <tbody>${opps.length ? opps.map(o => `<tr><td>${o.id}</td><td>${esc(o.product)}</td><td>${statusBadge(o.stage)}</td><td>${money(o.value)}</td><td>${o.probability}%</td></tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No open opportunities</td></tr>'}</tbody>
      </table></div></div>
    </div>

    <div class="client-360-tab-content" id="c360-kyc">
      <div class="table-card"><div class="table-responsive"><table class="data-table">
        <thead><tr><th>KYC Status</th><th>Account Status</th><th>Documents</th><th>Pending Reason</th><th>Assigned</th></tr></thead>
        <tbody>${kyc ? `<tr><td>${statusBadge(kyc.kycStatus)}</td><td>${statusBadge(kyc.accountStatus)}</td><td>${kyc.documents}</td><td>${esc(kyc.pendingReason)}</td><td>${esc(kyc.assigned)}</td></tr>` : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No KYC record</td></tr>'}</tbody>
      </table></div></div>
    </div>

    <div class="client-360-tab-content" id="c360-notes">
      <div class="form-group"><label>Relationship Notes</label>
        <textarea class="form-control" rows="5" placeholder="Add notes about this client..."></textarea>
      </div>
      <button class="btn btn-primary" style="margin-top:12px" onclick="showToast('Note saved for ${esc(c.name)}','success')"><i class="fas fa-save"></i> Save Note</button>
    </div>`;
}

function switch360Tab(tab, btn) {
  $$('.client-360-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  $$('.client-360-tab-content').forEach(c => c.classList.remove('active'));
  document.getElementById('c360-' + tab)?.classList.add('active');
}

/* ---------------- Master Data ---------------- */
function openMasterModal(type) {
  const body = document.getElementById('masterModalBody');
  const title = document.getElementById('masterModalTitle');
  if (!body) return;
  const data = MASTER_DATA[type] || [];
  if (title) title.textContent = 'Manage ' + type.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
  body.innerHTML = `
    <table class="data-table">
      <thead><tr><th>#</th><th>Value</th><th>Action</th></tr></thead>
      <tbody>${data.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v)}</td>
        <td><button class="btn btn-sm btn-danger" onclick="removeMaster('${type}',${i})"><i class="fas fa-trash"></i></button></td></tr>`).join('')}</tbody>
    </table>
    <div style="display:flex;gap:8px;margin-top:16px">
      <input class="form-control" id="masterNewValue" placeholder="New value" style="flex:1">
      <button class="btn btn-primary" onclick="addMaster('${type}')"><i class="fas fa-plus"></i> Add</button>
    </div>`;
  openModal('masterModal');
}

function addMaster(type) {
  const input = document.getElementById('masterNewValue');
  const v = input?.value.trim();
  if (!v) { showToast('Enter a value', 'warning'); return; }
  MASTER_DATA[type].push(v);
  saveDemoState();
  showToast('Added: ' + v, 'success');
  openMasterModal(type);
}

function removeMaster(type, idx) {
  const v = MASTER_DATA[type][idx];
  MASTER_DATA[type].splice(idx, 1);
  saveDemoState();
  showToast('Removed: ' + v, 'info');
  openMasterModal(type);
}

/* ---------------- Modal openers ---------------- */
function resetForm(formId) {
  const f = document.getElementById(formId);
  if (f) f.reset();
}

function openLeadModal(id) {
  const l = id ? LEADS.find(x => x.id === id) : null;
  if (l && !isAdmin() && l.rm !== myName()) { showToast('This lead is not assigned to you.', 'warning', 'Access restricted'); return; }
  resetForm('leadForm');
  setLeadProductPills([]);
  const t = document.getElementById('leadModalTitle');
  if (t) t.textContent = l ? 'Edit Lead — ' + l.name : 'New Lead';
  const form = document.getElementById('leadForm');
  if (form) form.dataset.editId = l ? l.id : '';
  if (form && !l && !isAdmin() && form.assignedRM) form.assignedRM.value = myName();
  if (l && form) {
    form.leadName.value = l.name; form.mobile.value = l.mobile; form.email.value = l.email;
    form.city.value = l.city; form.source.value = l.source; form.type.value = l.type;
    form.priority.value = l.priority; form.status.value = l.status;
    form.expectedValue.value = l.expectedValue;
    setLeadProductPills(l.products || []);
    form.assignedRM.value = l.rm;
  }
  openModal('leadModal');
}

function openClientModal(id) {
  const existing = id ? CLIENTS.find(x => x.id === id) : null;
  if (existing && !isAdmin() && existing.rm !== myName()) { showToast('This client is not assigned to you.', 'warning', 'Access restricted'); return; }
  resetForm('clientForm');
  const t = document.getElementById('clientModalTitle');
  const c = existing;
  if (!c && !isAdmin()) {
    const cf = document.getElementById('clientForm');
    if (cf && cf.assignedRM) cf.assignedRM.value = myName();
  }
  if (t) t.textContent = c ? 'Edit Client — ' + c.name : 'New Client';
  const form = document.getElementById('clientForm');
  if (!form) { openModal('clientModal'); return; }
  form.dataset.editId = c ? c.id : '';
  // Show Basic Info by default
  $$('.form-tab', form).forEach(b => b.classList.toggle('active', b.dataset.tab === 'basic'));
  $$('.form-tab-content', form).forEach(p => p.classList.toggle('active', p.id === 'tab-basic'));
  if (c) {
    const map = {
      clientName:c.name, mobile:c.mobile, email:c.email, city:c.city, segment:c.segment,
      assignedRM:c.rm, branch:c.branch, clientSince:c.since, category:c.category,
      priority:c.priority, relationshipStatus:c.status, pan:c.pan, aadhaar:c.aadhaar,
      address:c.address, state:c.state, pincode:c.pincode, panStatus:c.panStatus,
      dob:c.dob, gender:c.gender, occupation:c.occupation, employer:c.employer,
      annualIncome:c.annualIncome, riskProfile:c.riskProfile,
      investmentExperience:c.investmentExperience, kycStatus:c.kycStatus, accountStatus:c.accountStatus
    };
    Object.entries(map).forEach(([k, v]) => {
      if (v != null && form.elements[k]) form.elements[k].value = v;
    });
  }
  openModal('clientModal');
}

/* Live client/lead search used by Schedule Follow-up */
function followupSearchRecords() {
  const seen = new Set();
  const records = [
    ...visibleClients().map(c => ({ name:c.name, kind:'Client', contact:[c.mobile, c.email].filter(Boolean).join(' · '), rm:c.rm })),
    ...visibleLeads().map(l => ({ name:l.name, kind:'Lead', contact:[l.mobile, l.email].filter(Boolean).join(' · '), rm:l.rm }))
  ];
  return records.filter(r => {
    if (seen.has(r.name)) return false;
    seen.add(r.name);
    return true;
  });
}
function renderFollowupSearch(q) {
  const box = document.getElementById('followupClientResults');
  if (!box) return;
  const term = String(q || '').trim().toLowerCase();
  if (!term) { box.hidden = true; box.innerHTML = ''; return; }
  const matches = followupSearchRecords().filter(r =>
    (r.name + ' ' + r.contact).toLowerCase().includes(term)
  ).slice(0, 8);
  if (!matches.length) {
    box.innerHTML = '<div class="client-search-empty">No clients or leads found</div>';
    box.hidden = false;
    return;
  }
  box.innerHTML = matches.map(r => `
    <button type="button" class="client-search-item" data-name="${esc(r.name)}" data-kind="${esc(r.kind)}" data-rm="${esc(r.rm)}">
      <span class="client-search-name">${esc(r.name)} <em>${esc(r.kind)}</em></span>
      <span class="client-search-contact">${esc(r.contact)}</span>
    </button>`).join('');
  box.hidden = false;
}
function selectFollowupRecord(name, kind, rm) {
  const form = document.getElementById('activityForm');
  const select = document.getElementById('activityClient');
  if (!form || !select) return;
  if (!Array.from(select.options).some(o => o.value === name)) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name + ' (' + kind + ')';
    select.appendChild(opt);
  }
  select.value = name;
  const rmSelect = form.elements.rm;
  if (rmSelect && Array.from(rmSelect.options).some(o => o.value === rm)) rmSelect.value = rm;
  const input = document.getElementById('followupClientSearch');
  if (input) input.value = name;
  const box = document.getElementById('followupClientResults');
  if (box) box.hidden = true;
  showToast(name + ' linked to this entry.', 'success', kind + ' selected');
}

function openActivityModal(id, followupMode = false) {
  const a = id ? ACTIVITIES.find(x => x.id === id) : null;
  if (a && !isAdmin() && a.rm !== myName()) { showToast('This activity is not assigned to you.', 'warning', 'Access restricted'); return; }
  resetForm('activityForm');
  const t = document.getElementById('activityModalTitle');
  if (t) t.textContent = a ? 'Edit Activity' : (followupMode ? 'Schedule Follow-up' : 'Log Activity');
  const submit = document.getElementById('activitySubmitBtn');
  if (submit) submit.textContent = followupMode ? 'Schedule Follow-up' : 'Save Activity';
  const form = document.getElementById('activityForm');
  if (form) form.dataset.editId = a ? a.id : '';
  if (form && !isAdmin() && form.rm) form.rm.value = myName();
  const searchBox = document.getElementById('followupClientResults');
  if (searchBox) searchBox.hidden = true;
  if (!a && followupMode && form) {
    if (form.type) form.type.value = 'Follow-up';
    if (form.date) form.date.value = '2026-11-27';
    if (form.nextFollowup) form.nextFollowup.value = '2026-11-28T10:00';
  }
  if (a && form) {
    if (form.client) form.client.value = a.client;
    if (form.rm) form.rm.value = a.rm;
    if (form.date) form.date.value = a.date;
    if (form.time) form.time.value = a.time;
    if (form.type) form.type.value = a.type;
    if (form.purpose) form.purpose.value = a.purpose;
    if (form.outcome) form.outcome.value = a.outcome;
    if (form.nextAction) form.nextAction.value = a.nextAction;
    if (form.nextFollowup) form.nextFollowup.value = a.nextFollowup || '';
    if (form.priority) form.priority.value = a.priority;
  }
  openModal('activityModal');
}

function openOpportunityModal(id) {
  const o = id ? OPPORTUNITIES.find(x => x.id === id) : null;
  if (o && !isAdmin() && o.rm !== myName()) { showToast('This opportunity is not assigned to you.', 'warning', 'Access restricted'); return; }
  resetForm('opportunityForm');
  const t = document.getElementById('opportunityModalTitle');
  if (t) t.textContent = o ? 'Edit Opportunity' : 'New Opportunity';
  const form = document.getElementById('opportunityForm');
  if (form) form.dataset.editId = o ? o.id : '';
  if (form && !isAdmin() && form.rm) form.rm.value = myName();
  if (o && form) {
    if (form.client) form.client.value = o.client;
    if (form.product) form.product.value = o.product;
    if (form.stage) form.stage.value = o.stage;
    if (form.value) form.value.value = o.value;
    if (form.probability) form.probability.value = o.probability;
    if (form.expectedClose) form.expectedClose.value = o.expectedClose;
    if (form.nextAction) form.nextAction.value = o.nextAction;
  }
  openModal('opportunityModal');
}

function openIPOModal(id) {
  const i = id ? IPO_APPS.find(x => x.id === id) : null;
  if (i && !canAccessClient(i.client)) { showToast('This IPO application belongs to another RM\'s client.', 'warning', 'Access restricted'); return; }
  resetForm('ipoForm');
  const t = document.getElementById('ipoModalTitle');
  if (t) t.textContent = i ? 'Edit IPO Application' : 'New IPO Application';
  const form = document.getElementById('ipoForm');
  if (form) form.dataset.editId = i ? i.id : '';
  if (form && !i) {
    if (form.ipoRecommendation) form.ipoRecommendation.value = 'Worth Applying';
    if (form.rm) form.rm.value = isAdmin() ? (form.rm.value || '') : myName();
  }
  if (i && form) {
    if (form.ipoName) form.ipoName.value = i.ipoName;
    if (form.client) form.client.value = i.client;
    if (form.appDate) form.appDate.value = i.date;
    if (form.appAmount) form.appAmount.value = i.amount;
    if (form.quantity) form.quantity.value = i.quantity;
    if (form.mandateStatus) form.mandateStatus.value = i.mandate;
    if (form.appStatus) form.appStatus.value = i.status;
    if (form.ipoRecommendation) form.ipoRecommendation.value = i.recommendation || 'Worth Applying';
    if (form.allotmentStatus) form.allotmentStatus.value = i.allotment === 'Not allotted' ? 'Not Allotted' : i.allotment;
    if (form.refundStatus) form.refundStatus.value = i.refund;
  }
  openModal('ipoModal');
}

function openTicketModal(id) {
  const tk = id ? TICKETS.find(x => x.id === id) : null;
  if (tk && !isAdmin() && tk.assigned !== myName()) { showToast('This ticket is not assigned to you.', 'warning', 'Access restricted'); return; }
  resetForm('ticketForm');
  const t = document.getElementById('ticketModalTitle');
  if (t) t.textContent = tk ? 'Edit Ticket — ' + tk.id : 'New Ticket';
  const form = document.getElementById('ticketForm');
  if (form) form.dataset.editId = tk ? tk.id : '';
  if (form && !tk && !isAdmin() && form.assigned) form.assigned.value = myName();
  if (tk && form) {
    if (form.client) form.client.value = tk.client;
    if (form.type) form.type.value = tk.type;
    if (form.category) form.category.value = tk.category;
    if (form.priority) form.priority.value = tk.priority;
    if (form.assigned) form.assigned.value = tk.assigned;
    if (form.description) form.description.value = tk.issue || '';
  }
  openModal('ticketModal');
}

function openProductModal(code) {
  if (!isAdmin()) { showToast('Product management is restricted to Admin users.', 'warning', 'Admin access only'); return; }
  resetForm('productForm');
  const t = document.getElementById('productModalTitle');
  const p = code ? PRODUCTS.find(x => x.code === code) : null;
  if (t) t.textContent = p ? 'Edit Product' : 'New Product';
  const form = document.getElementById('productForm');
  if (form) form.dataset.editId = p ? p.code : '';
  if (p && form) {
    if (form.code) form.code.value = p.code;
    if (form.elements.name) form.elements.name.value = p.name;
    if (form.category) form.category.value = p.category;
    if (form.subCategory) form.subCategory.value = p.subCategory;
    if (form.description) form.description.value = p.description;
    if (form.pricing) form.pricing.value = p.pricing;
    if (form.status) form.status.value = p.status;
  }
  openModal('productModal');
}

function openEmployeeModal(id) {
  if (!isAdmin()) { showToast('Employee management is restricted to Admin users.', 'warning', 'Admin access only'); return; }
  resetForm('employeeForm');
  const t = document.getElementById('employeeModalTitle');
  const all = [...RM_LIST, ...OTHER_EMPLOYEES];
  const e = id ? all.find(x => x.id === id) : null;
  if (t) t.textContent = e ? 'Edit Employee — ' + e.name : 'New Employee';
  const form = document.getElementById('employeeForm');
  if (form) form.dataset.editId = e ? e.id : '';
  if (e && form) {
    if (form.empId) form.empId.value = e.id;
    if (form.elements.name) form.elements.name.value = e.name;
    if (form.role) form.role.value = e.role;
    if (form.branch) form.branch.value = e.branch;
    if (form.email) form.email.value = e.email;
    if (form.mobile) form.mobile.value = e.mobile;
    if (form.joiningDate) form.joiningDate.value = e.joiningDate;
    if (form.status) form.status.value = e.status;
  }
  openModal('employeeModal');
}

function openTaskModal(id) {
  const tk = id ? TASKS.find(x => x.id === id) : null;
  if (tk && !isAdmin() && tk.assigned !== myName()) { showToast('This task is not assigned to you.', 'warning', 'Access restricted'); return; }
  resetForm('taskForm');
  const t = document.getElementById('taskModalTitle');
  if (t) t.textContent = tk ? 'Edit Task' : 'New Task';
  const form = document.getElementById('taskForm');
  if (form) form.dataset.editId = tk ? tk.id : '';
  if (form && !tk && !isAdmin() && form.assigned) form.assigned.value = myName();
  if (tk && form) {
    if (form.elements.title) form.elements.title.value = tk.title;
    if (form.type) form.type.value = tk.type;
    if (form.priority) form.priority.value = tk.priority;
    if (form.description) form.description.value = tk.description;
  }
  openModal('taskModal');
}

function openNewKYC() {
  const body = document.getElementById('kycModalBody');
  const title = document.getElementById('kycModalTitle');
  if (title) title.textContent = 'New KYC Record';
  const kycClients = visibleClients();
  const kycRMs = isAdmin() ? RM_LIST.map(r => r.name) : [myName()];
  if (body) body.innerHTML = `
    <div class="form-grid">
      <div class="form-group"><label>Client *</label>
        <select class="form-control" id="newKYCClient">${kycClients.map(c => `<option>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="form-group"><label>KYC Status</label>
        <select class="form-control" id="newKYCStatus"><option>Not Started</option><option>Documents Pending</option><option>KYC In Progress</option></select></div>
      <div class="form-group"><label>Account Status</label>
        <select class="form-control" id="newKYCAccount"><option>Lead</option><option>Application Started</option><option>In Progress</option></select></div>
      <div class="form-group"><label>Assigned To</label>
        <select class="form-control" id="newKYCAssigned">${kycRMs.map(n => `<option ${n === myName() ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal('kycModal')">Cancel</button>
      <button class="btn btn-primary" onclick="createKYC()">Create KYC</button>
    </div>`;
  openModal('kycModal');
}

function createKYC() {
  const client = document.getElementById('newKYCClient')?.value;
  const status = document.getElementById('newKYCStatus')?.value;
  const account = document.getElementById('newKYCAccount')?.value;
  const assigned = isAdmin() ? document.getElementById('newKYCAssigned')?.value : myName();
  if (!client) { showToast('Select a client first.', 'warning'); return; }
  if (!canAccessClient(client)) { showToast('You can only create KYC records for your own clients.', 'warning'); return; }
  KYC.push({ id:'KY' + (6010 + KYC.length), client, kycStatus:status, accountStatus:account, pendingReason:'New record', documents:'0/6', submitted:'—', assigned });
  recordChange({ adminTitle: 'KYC record created', adminDetail: 'KYC record for ' + client + ' assigned to ' + assigned + '.', icon: 'fas fa-id-card', assignee: assigned, employeeTitle: 'New KYC record assigned', employeeDetail: client });
  closeModal('kycModal');
  renderKYC(); renderAccountStatus();
  showToast('KYC record created for ' + client, 'success');
}
/* ---------------- Form helpers ---------------- */
const val = (form, name) => (form.elements[name] ? form.elements[name].value : '');
const num = (form, name) => Number(val(form, name)) || 0;
function multiVal(form, name) {
  const el = form.elements[name];
  if (!el) return [];
  return Array.from(el.selectedOptions || []).map(o => o.value);
}

/* ---------------- Submit handlers ---------------- */
function bindForms() {
  document.getElementById('leadForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || 'LD' + (1000 + LEADS.length + 1),
      date: val(f, 'firstContactDate') || '2026-11-27',
      name: val(f, 'leadName'), mobile: val(f, 'mobile'), email: val(f, 'email'),
      city: val(f, 'city'), source: val(f, 'source'), type: val(f, 'type') || 'New',
      products: multiVal(f, 'products'), rm: isAdmin() ? val(f, 'assignedRM') : myName(),
      priority: val(f, 'priority') || 'Medium', status: val(f, 'status') || 'New',
      expectedValue: num(f, 'expectedValue'), nextFollowup: val(f, 'nextFollowup'),
      score: editId ? (LEADS.find(l => l.id === editId)?.score || 50) : 50
    };
    if (editId) { const i = LEADS.findIndex(l => l.id === editId); if (i > -1) LEADS[i] = { ...LEADS[i], ...obj }; }
    else LEADS.unshift(obj);
    recordChange({
      adminTitle: editId ? 'Lead updated' : 'Lead created',
      adminDetail: (editId ? 'updated lead ' : 'created lead ') + obj.name + ' assigned to ' + obj.rm + '.',
      icon: 'fas fa-user-plus', assignee: obj.rm,
      employeeTitle: editId ? 'Your lead was updated' : 'New lead assigned to you',
      employeeDetail: obj.name
    });
    closeModal('leadModal'); renderLeads(); renderPipeline();
    showToast(editId ? 'Lead updated' : 'Lead created: ' + obj.name, 'success');
  });

  document.getElementById('clientForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const existing = editId ? CLIENTS.find(c => c.id === editId) : null;
    const obj = {
      id: editId || 'CL' + (2100 + CLIENTS.length + 1),
      name: val(f, 'clientName'), mobile: val(f, 'mobile'), email: val(f, 'email'),
      city: val(f, 'city'), segment: val(f, 'segment') || 'C', rm: isAdmin() ? (val(f, 'assignedRM') || 'Yagnik') : myName(),
      since: val(f, 'clientSince') || '2026-11-27', status: val(f, 'relationshipStatus') || 'Active',
      products: existing?.products || ['Equity'],
      revenue: existing?.revenue || 0,
      lastActivity: '2026-11-27',
      branch: val(f, 'branch'), category: val(f, 'category'), priority: val(f, 'priority'),
      pan: String(val(f, 'pan') || '').toUpperCase(),
      aadhaar: val(f, 'aadhaar'), address: val(f, 'address'), state: val(f, 'state'),
      pincode: val(f, 'pincode'), panStatus: val(f, 'panStatus') || 'Pending',
      dob: val(f, 'dob'), gender: val(f, 'gender'), occupation: val(f, 'occupation'),
      employer: val(f, 'employer'), annualIncome: Number(val(f, 'annualIncome')) || 0,
      riskProfile: val(f, 'riskProfile'), investmentExperience: val(f, 'investmentExperience'),
      kycStatus: val(f, 'kycStatus'), accountStatus: val(f, 'accountStatus')
    };
    if (editId) { const i = CLIENTS.findIndex(c => c.id === editId); if (i > -1) CLIENTS[i] = { ...CLIENTS[i], ...obj }; }
    else CLIENTS.unshift(obj);
    recordChange({
      adminTitle: editId ? 'Client profile updated' : 'Client created',
      adminDetail: (editId ? 'updated client profile ' : 'created client profile ') + obj.name + ' for RM ' + obj.rm + '.',
      icon: 'fas fa-user-edit', assignee: obj.rm,
      employeeTitle: 'Your client profile was updated', employeeDetail: obj.name
    });
    closeModal('clientModal'); renderClients();
    if (State.currentModule === 'client360' && document.getElementById('client360Container')?.dataset.loaded) viewClient360(obj.id);
    showToast(editId ? 'Client updated' : 'Client created: ' + obj.name, 'success');
  });

  document.getElementById('activityForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || 'AC' + (3000 + ACTIVITIES.length + 1),
      date: val(f, 'date') || '2026-11-27', time: val(f, 'time') || '10:00',
      type: val(f, 'type') || 'Call', client: val(f, 'client'), rm: isAdmin() ? val(f, 'rm') : myName(),
      purpose: val(f, 'purpose'), outcome: val(f, 'outcome') || 'Logged',
      nextAction: val(f, 'nextAction') || '—', nextFollowup: val(f, 'nextFollowup'),
      priority: val(f, 'priority') || 'Medium'
    };
    if (!obj.client) { showToast('Select a client for this activity.', 'warning'); return; }
    const linkable = isAdmin() || visibleClients().some(c => c.name === obj.client) || visibleLeads().some(l => l.name === obj.client);
    if (!linkable) { showToast('You can only log activity for your own clients or leads.', 'warning'); return; }
    if (editId) { const i = ACTIVITIES.findIndex(a => a.id === editId); if (i > -1) ACTIVITIES[i] = { ...ACTIVITIES[i], ...obj }; }
    else ACTIVITIES.unshift(obj);
    const isFollowup = obj.type === 'Follow-up' || !!obj.nextFollowup;
    if (isFollowup) {
      recordChange({
        adminTitle: 'Follow-up scheduled',
        adminDetail: 'follow-up for ' + obj.client + ' on ' + (obj.nextFollowup || obj.date) + ' (' + obj.rm + ').',
        icon: 'fas fa-calendar-check', assignee: obj.rm,
        employeeTitle: 'Follow-up assigned to you', employeeDetail: obj.client + ' — ' + (obj.nextFollowup || obj.date)
      });
    } else recordChange({ adminTitle: 'Activity logged', adminDetail: 'logged a ' + obj.type + ' for ' + obj.client + '.', icon: 'fas fa-comments', assignee: obj.rm });
    closeModal('activityModal'); renderActivities(); renderFollowups(); renderDashboard();
    showToast('Activity logged for ' + obj.client, 'success');
  });

  document.getElementById('opportunityForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || 'OP' + (8000 + OPPORTUNITIES.length + 1),
      client: val(f, 'client'), product: val(f, 'product'), stage: val(f, 'stage') || 'Created',
      value: num(f, 'value'), probability: num(f, 'probability'),
      expectedClose: val(f, 'expectedClose') || '2026-12-31',
      rm: isAdmin() ? (val(f, 'rm') || val(f, 'assignedRM') || 'Yagnik') : myName(),
      nextAction: val(f, 'nextAction') || '—'
    };
    if (editId) { const i = OPPORTUNITIES.findIndex(o => o.id === editId); if (i > -1) OPPORTUNITIES[i] = { ...OPPORTUNITIES[i], ...obj }; }
    else OPPORTUNITIES.unshift(obj);
    recordChange({ adminTitle: editId ? 'Opportunity updated' : 'Opportunity created', adminDetail: (editId ? 'updated opportunity for ' : 'created opportunity for ') + obj.client + ' (' + obj.product + ').', icon: 'fas fa-handshake', assignee: obj.rm });
    closeModal('opportunityModal'); renderOpportunities();
    showToast(editId ? 'Opportunity updated' : 'Opportunity created', 'success');
  });

  document.getElementById('ipoForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || 'IP' + (9000 + IPO_APPS.length + 1),
      ipoName: val(f, 'ipoName'), client: val(f, 'client'),
      date: val(f, 'appDate') || '2026-11-27', amount: num(f, 'appAmount'),
      quantity: num(f, 'quantity'), upi: val(f, 'upiStatus') || 'UPI',
      mandate: val(f, 'mandateStatus') || 'Pending', status: val(f, 'appStatus') || 'Applied',
      allotment: val(f, 'allotmentStatus') || 'Pending', refund: val(f, 'refundStatus') || '—',
      recommendation: val(f, 'ipoRecommendation') || 'Worth Applying'
    };
    if (!isAdmin() && !canAccessClient(obj.client)) {
      showToast('You can only add IPO applications for your own clients.', 'warning');
      return;
    }
    if (editId) { const i = IPO_APPS.findIndex(x => x.id === editId); if (i > -1) IPO_APPS[i] = { ...IPO_APPS[i], ...obj }; }
    else IPO_APPS.unshift(obj);
    recordChange({ adminTitle: editId ? 'IPO application updated' : 'IPO application added', adminDetail: (editId ? 'updated IPO application ' : 'added IPO application ') + obj.ipoName + ' for ' + obj.client + '.', icon: 'fas fa-chart-line' });
    closeModal('ipoModal'); renderIPO(); renderIPOKPIs();
    showToast(editId ? 'IPO application updated' : 'IPO application created', 'success');
  });

  document.getElementById('ticketForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || 'TK' + (1000 + TICKETS.length + 1),
      client: val(f, 'client'), type: val(f, 'type') || 'Query',
      category: val(f, 'category') || 'Other', priority: val(f, 'priority') || 'Medium',
      assigned: isAdmin() ? (val(f, 'assigned') || 'Keyur') : myName(), raised: '2026-11-27',
      sla: num(f, 'sla') || 24, status: editId ? (TICKETS.find(t => t.id === editId)?.status || 'Open') : 'Open',
      resolution: val(f, 'resolution') || ''
    };
    if (editId) { const i = TICKETS.findIndex(t => t.id === editId); if (i > -1) TICKETS[i] = { ...TICKETS[i], ...obj }; }
    else TICKETS.unshift(obj);
    recordChange({ adminTitle: editId ? 'Ticket updated' : 'Ticket raised', adminDetail: (editId ? 'updated ticket ' : 'raised ticket ') + obj.id + ' for ' + obj.client + '.', icon: 'fas fa-headset', assignee: obj.assigned, employeeTitle: 'New ticket assigned to you', employeeDetail: obj.id + ' — ' + obj.client });
    closeModal('ticketModal'); renderTickets(); renderMyTickets(); renderSLA();
    showToast(editId ? 'Ticket updated' : 'Ticket created: ' + obj.id, 'success');
  });

  document.getElementById('productForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      code: val(f, 'code'), name: val(f, 'name'), category: val(f, 'category'),
      subCategory: val(f, 'subCategory'), description: val(f, 'description'),
      pricing: val(f, 'pricing') || 'Flat', status: val(f, 'status') || 'Active'
    };
    if (editId) { const i = PRODUCTS.findIndex(p => p.code === editId); if (i > -1) PRODUCTS[i] = { ...PRODUCTS[i], ...obj }; }
    else PRODUCTS.unshift(obj);
    recordChange({ adminTitle: editId ? 'Product updated' : 'Product added', adminDetail: (editId ? 'updated product ' : 'added product ') + obj.name + '.', icon: 'fas fa-box' });
    closeModal('productModal'); renderProducts();
    showToast(editId ? 'Product updated' : 'Product created: ' + obj.name, 'success');
  });

  document.getElementById('employeeForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || val(f, 'empId') || 'EMP' + (100 + RM_LIST.length + OTHER_EMPLOYEES.length + 1),
      name: val(f, 'name'), role: val(f, 'role') || 'RM', branch: val(f, 'branch') || 'Head Office',
      email: val(f, 'email'), mobile: val(f, 'mobile'),
      joiningDate: val(f, 'joiningDate') || '2026-11-27', status: val(f, 'status') || 'Active'
    };
    const all = [...RM_LIST, ...OTHER_EMPLOYEES];
    if (editId && all.some(x => x.id === editId)) {
      const i = RM_LIST.findIndex(x => x.id === editId);
      if (i > -1) RM_LIST[i] = { ...RM_LIST[i], ...obj };
      else { const j = OTHER_EMPLOYEES.findIndex(x => x.id === editId); if (j > -1) OTHER_EMPLOYEES[j] = { ...OTHER_EMPLOYEES[j], ...obj }; }
    } else {
      (obj.role === 'RM' ? RM_LIST : OTHER_EMPLOYEES).push(obj);
    }
    recordChange({ adminTitle: editId ? 'Employee updated' : 'Employee added', adminDetail: (editId ? 'updated employee ' : 'added employee ') + obj.name + ' (' + obj.role + ').', icon: 'fas fa-users' });
    closeModal('employeeModal'); renderEmployees(); renderRMs();
    showToast(editId ? 'Employee updated' : 'Employee added: ' + obj.name, 'success');
  });

  document.getElementById('taskForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, editId = f.dataset.editId;
    const obj = {
      id: editId || 'TS' + (2000 + TASKS.length + 1),
      title: val(f, 'title'), type: val(f, 'type') || 'Follow-up',
      client: val(f, 'client'), assigned: isAdmin() ? (val(f, 'assigned') || 'Yagnik') : myName(),
      priority: val(f, 'priority') || 'Medium', due: (val(f, 'dueDate') || '2026-11-30').split('T')[0],
      status: editId ? (TASKS.find(t => t.id === editId)?.status || 'Pending') : 'Pending',
      description: val(f, 'description')
    };
    if (editId) { const i = TASKS.findIndex(t => t.id === editId); if (i > -1) TASKS[i] = { ...TASKS[i], ...obj }; }
    else TASKS.unshift(obj);
    recordChange({
      adminTitle: editId ? 'Task updated' : 'Task assigned',
      adminDetail: (editId ? 'updated task “' : 'assigned task “') + obj.title + '” to ' + obj.assigned + '.',
      icon: 'fas fa-clipboard-check', assignee: obj.assigned,
      employeeTitle: editId ? 'Your task was updated' : 'New task assigned to you',
      employeeDetail: obj.title + ' — due ' + obj.due
    });
    closeModal('taskModal'); renderTaskBoard(); renderDashboard();
    showToast(editId ? 'Task updated' : 'Task created', 'success');
  });
}

/* ---------------- Generic edit / delete ---------------- */
function editItem(type, id) {
  switch (type) {
    case 'lead': openLeadModal(id); break;
    case 'client': openClientModal(id); break;
    case 'activity': openActivityModal(id); break;
    case 'opportunity': openOpportunityModal(id); break;
    case 'ipo': openIPOModal(id); break;
    case 'ticket': openTicketModal(id); break;
    case 'product': openProductModal(id); break;
    case 'employee': openEmployeeModal(id); break;
    case 'task': openTaskModal(id); break;
  }
}

/* ---------------- Confirm dialog ---------------- */
let pendingConfirm = null;
function askConfirm(message, onConfirm, options = {}) {
  pendingConfirm = onConfirm;
  const title = document.getElementById('confirmTitle');
  const msg = document.getElementById('confirmMessage');
  const ok = document.getElementById('confirmOk');
  const icon = document.getElementById('confirmIcon');
  if (title) title.textContent = options.title || 'Please confirm';
  if (msg) msg.textContent = message;
  if (ok) {
    ok.textContent = options.confirmLabel || 'Confirm';
    ok.className = 'btn ' + (options.tonal === 'primary' ? 'btn-primary' : 'btn-danger');
  }
  if (icon) icon.className = 'confirm-icon ' + (options.tonal === 'primary' ? 'primary' : '');
  openModal('confirmModal');
  setTimeout(() => ok?.focus(), 120);
}
function resolveConfirm(ok) {
  const cb = pendingConfirm;
  pendingConfirm = null;
  closeModal('confirmModal');
  if (ok && typeof cb === 'function') setTimeout(cb, prefersReducedMotion() ? 0 : 220);
}

function canModifyRecord(type, id) {
  if (isAdmin()) return true;
  if (type === 'lead') return LEADS.some(x => x.id === id && x.rm === myName());
  if (type === 'client') return CLIENTS.some(x => x.id === id && x.rm === myName());
  if (type === 'activity') return ACTIVITIES.some(x => x.id === id && x.rm === myName());
  if (type === 'opportunity') return OPPORTUNITIES.some(x => x.id === id && x.rm === myName());
  if (type === 'ipo') { const i = IPO_APPS.find(x => x.id === id); return !!i && canAccessClient(i.client); }
  if (type === 'ticket') return TICKETS.some(x => x.id === id && x.assigned === myName());
  if (type === 'task') return TASKS.some(x => x.id === id && x.assigned === myName());
  return false;
}

function deleteItem(type, id) {
  if (!canModifyRecord(type, id)) {
    showToast('You can only delete records assigned to you.', 'warning', 'Access restricted');
    return;
  }
  askConfirm('Delete this record? This action cannot be undone.', () => {
    let arr = null, key = 'id';
    if (type === 'lead') arr = LEADS;
    else if (type === 'client') arr = CLIENTS;
    else if (type === 'activity') arr = ACTIVITIES;
    else if (type === 'opportunity') arr = OPPORTUNITIES;
    else if (type === 'ipo') arr = IPO_APPS;
    else if (type === 'ticket') arr = TICKETS;
    else if (type === 'product') { arr = PRODUCTS; key = 'code'; }
    else if (type === 'employee') { const i = RM_LIST.findIndex(x => x.id === id); if (i > -1) RM_LIST.splice(i, 1); else { const j = OTHER_EMPLOYEES.findIndex(x => x.id === id); if (j > -1) OTHER_EMPLOYEES.splice(j, 1); } }
    else if (type === 'task') arr = TASKS;
    if (arr) { const i = arr.findIndex(x => x[key] === id); if (i > -1) arr.splice(i, 1); }
    recordChange({ adminTitle: 'Record deleted', adminDetail: 'deleted ' + type + ' ' + id + '.', icon: 'fas fa-trash' });
    renderModule(State.currentModule);
    updateNavCounts();
    showToast('Record deleted', 'info');
  }, { title: 'Delete record', confirmLabel: 'Delete' });
}

/* Backwards-compatible named handlers used in HTML */
function editLead(id) { openLeadModal(id); }
function deleteLead(id) { deleteItem('lead', id); }
function editClient(id) { openClientModal(id); }
function editEmployee(id) { openEmployeeModal(id); }
function deleteEmployee(id) { deleteItem('employee', id); }
function deleteProduct(code) { deleteItem('product', code); }
function deleteOpportunity(id) { deleteItem('opportunity', id); }
function deleteIPO(id) { deleteItem('ipo', id); }
function saveSystemSettings() {
  if (!isAdmin()) { showToast('Settings are restricted to Admin users.', 'warning'); return; }
  showToast('System settings saved successfully!', 'success');
}

/* ---------------- Session, login & user chrome ---------------- */
function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return AUTH_USERS.find(u => u.username.toLowerCase() === String(data.username || '').toLowerCase()) || null;
  } catch (e) { return null; }
}

function writeSession(user, remember) {
  const payload = JSON.stringify({ username: user.username, ts: Date.now() });
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, payload);
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

function applyUserChrome() {
  const user = CURRENT_USER;
  if (!user) return;
  const admin = isAdmin();
  const av = initials(user.name).slice(0, 2);
  const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  ['headerAvatar','sidebarAvatar','dropdownAvatar'].forEach(id => setText(id, av));
  ['headerUserName','sidebarUserName','dropdownUserName'].forEach(id => setText(id, user.name));
  setText('dropdownUserRole', user.displayRole || (admin ? 'Administrator' : 'Relationship Manager'));
  const scope = document.querySelector('#dropdownScope span');
  if (scope) scope.textContent = admin ? 'Company-wide access' : 'My records only';

  ['headerRoleBadge','sidebarRoleBadge'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = roleLabel();
    el.className = 'role-badge ' + (admin ? 'role-badge-admin' : 'role-badge-employee');
  });

  document.documentElement.classList.toggle('role-admin', admin);
  document.documentElement.classList.toggle('role-employee', !admin);
  $$('[data-admin-only]').forEach(el => { el.hidden = !admin; });
  document.getElementById('userDropdown')?.classList.remove('show');
  renderBellNotifications();
}

function resetFilters() {
  State.leadFilters = { status:'', source:'', priority:'', rm:'', search:'' };
  State.clientFilters = { segment:'', status:'', rm:'', search:'' };
  State.activityFilters = { type:'', rm:'', search:'' };
  State.followupFilter = 'today';
  State.kycFilters = { status:'', account:'', search:'' };
  State.productFilters = { category:'', search:'' };
  State.oppFilters = { stage:'', product:'', rm:'', search:'' };
  State.matrixSearch = '';
  State.ipoFilters = { status:'', mandate:'', recommendation:'', search:'' };
  State.ticketFilters = { status:'', priority:'', category:'', search:'' };
  State.portfolioFilters = { segment:'', rm:'', search:'' };
  State.empFilters = { role:'', status:'', search:'' };
  State.taskFilter = 'all';
  $$('.filter-bar input, .filter-bar select').forEach(el => {
    if (el.tagName === 'SELECT') el.selectedIndex = 0;
    else el.value = '';
  });
  const globalSearch = document.getElementById('globalSearch');
  if (globalSearch) globalSearch.value = '';
}

function resetTabs() {
  $$('.tabs').forEach(wrap => {
    const buttons = $$('.tab-btn', wrap).filter(btn => !btn.hidden);
    if (!buttons.length) return;
    buttons.forEach(btn => btn.classList.remove('active'));
    buttons[0].classList.add('active');
    const container = wrap.parentElement;
    $$('.tab-content', container).forEach(content => content.classList.remove('active'));
    document.getElementById('tab-' + buttons[0].dataset.tab)?.classList.add('active');
  });
}

function updateNavCounts() {
  const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  const leads = visibleLeads();
  const clients = visibleClients();
  const activities = visibleActivities();
  const kyc = visibleKYC();
  const ipos = visibleIPO();
  const tickets = visibleTickets();
  set('leadsCount', leads.length);
  set('clientsCount', clients.length);
  set('followupsCount', activities.filter(a => a.nextFollowup).length);
  set('kycCount', kyc.filter(k => k.kycStatus !== 'KYC Completed').length);
  set('ipoCount', ipos.filter(i => i.status === 'Applied' || i.status === 'Mandate Pending').length);
  set('ticketsCount', tickets.filter(t => !['Closed','Resolved'].includes(t.status)).length);
}

function renderEverything() {
  populateAllSelects();
  renderDashboard();
  renderClient360Placeholder();
  renderLeads();
  renderClients();
  renderActivities();
  renderFollowups();
  renderMeetings();
  renderCalls();
  renderKYC();
  renderPendingDocs();
  renderAccountStatus();
  renderProducts();
  renderOpportunities();
  renderClientMatrix();
  renderPipeline();
  renderIPOKIsSafe();
  renderTickets();
  renderMyTickets();
  renderSLA();
  renderPortfolio();
  renderRevenue();
  renderReports();
  renderEmployees();
  renderTaskBoard();
  renderEscalations();
  renderAutomation();
  updateNavCounts();
}

function renderIPOKIsSafe() { renderIPOKPIs(); renderIPO(); }

function showLoginScreen() {
  document.documentElement.classList.remove('has-session');
  const screen = document.getElementById('loginScreen');
  if (screen) screen.setAttribute('aria-hidden', 'false');
  const err = document.getElementById('loginError');
  if (err) err.textContent = '';
  setTimeout(() => document.getElementById('loginUsername')?.focus(), 80);
}

function performLogout() {
  clearSession();
  CURRENT_USER = null;
  $$('.modal.show').forEach(m => closeModal(m.id));
  pendingConfirm = null;
  resetFilters();
  resetTabs();
  State.currentModule = 'dashboard';
  switchModule('dashboard');
  showLoginScreen();
  const form = document.getElementById('loginForm');
  if (form) form.reset();
  const remember = document.getElementById('loginRemember');
  if (remember) remember.checked = true;
  showToast('You have been signed out securely.', 'info', 'Logged out');
}

function logout() {
  askConfirm('Sign out of S.M. Securities CRM on this device?', performLogout, {
    title: 'Sign out', confirmLabel: 'Logout', tonal: 'primary'
  });
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername')?.value.trim() || '';
  const password = document.getElementById('loginPassword')?.value || '';
  const remember = !!document.getElementById('loginRemember')?.checked;
  const error = document.getElementById('loginError');
  const user = AUTH_USERS.find(u =>
    u.username.toLowerCase() === username.toLowerCase() && u.password === password
  );
  if (!user) {
    if (error) error.textContent = 'Incorrect username or password. Please try again.';
    const panel = document.querySelector('.login-card');
    panel?.classList.remove('login-shake');
    void panel?.offsetWidth;
    panel?.classList.add('login-shake');
    document.getElementById('loginPassword')?.select();
    return;
  }
  CURRENT_USER = user;
  writeSession(user, remember);
  document.documentElement.classList.add('has-session');
  if (error) error.textContent = '';
  const screen = document.getElementById('loginScreen');
  if (screen) screen.setAttribute('aria-hidden', 'true');
  applyUserChrome();
  resetFilters();
  resetTabs();
  State.currentModule = 'dashboard';
  switchModule('dashboard');
  renderEverything();
  showToast('Welcome back, ' + user.name + '.', 'success', user.displayRole);
  const form = document.getElementById('loginForm');
  if (form) form.reset();
  const rememberBox = document.getElementById('loginRemember');
  if (rememberBox) rememberBox.checked = true;
}

function initAuth() {
  const eye = document.getElementById('loginEye');
  const pass = document.getElementById('loginPassword');
  if (eye && pass) {
    eye.addEventListener('click', () => {
      const show = pass.type === 'password';
      pass.type = show ? 'text' : 'password';
      eye.innerHTML = `<i class="fas fa-eye${show ? '-slash' : ''}"></i>`;
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      pass.focus();
    });
  }
  document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
  document.querySelectorAll('.demo-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const u = document.getElementById('loginUsername');
      const p = document.getElementById('loginPassword');
      if (u) u.value = chip.dataset.user || '';
      if (p) p.value = chip.dataset.pass || '';
      const err = document.getElementById('loginError');
      if (err) err.textContent = '';
      p?.focus();
      if (chip.dataset.user === 'Admin') document.getElementById('loginRemember') && (document.getElementById('loginRemember').checked = true);
      showToast(chip.dataset.user + ' credentials filled — click Sign In.', 'info', 'Quick fill');
    });
  });

  const existing = readSession();
  if (existing) {
    CURRENT_USER = existing;
    document.documentElement.classList.add('has-session');
    applyUserChrome();
  } else {
    clearSession();
    document.documentElement.classList.remove('has-session');
    showLoginScreen();
  }
}

/* ---------------- Filters & controls ---------------- */
function on(id, evt, fn) { document.getElementById(id)?.addEventListener(evt, fn); }

function wireFilters() {
  // Leads
  on('leadStatusFilter', 'change', e => { State.leadFilters.status = e.target.value; renderLeads(); });
  on('leadSourceFilter', 'change', e => { State.leadFilters.source = e.target.value; renderLeads(); });
  on('leadPriorityFilter', 'change', e => { State.leadFilters.priority = e.target.value; renderLeads(); });
  on('leadRMFilter', 'change', e => { State.leadFilters.rm = e.target.value; renderLeads(); });
  on('leadSearch', 'input', e => { State.leadFilters.search = e.target.value; renderLeads(); });
  // Clients
  on('clientSegmentFilter', 'change', e => { State.clientFilters.segment = e.target.value; renderClients(); });
  on('clientStatusFilter', 'change', e => { State.clientFilters.status = e.target.value; renderClients(); });
  on('clientRMFilter', 'change', e => { State.clientFilters.rm = e.target.value; renderClients(); });
  on('clientSearch', 'input', e => { State.clientFilters.search = e.target.value; renderClients(); });
  // Activities
  on('activityTypeFilter', 'change', e => { State.activityFilters.type = e.target.value; renderActivities(); });
  on('activityRMFilter', 'change', e => { State.activityFilters.rm = e.target.value; renderActivities(); });
  on('activitySearch', 'input', e => { State.activityFilters.search = e.target.value; renderActivities(); });
  on('followupFilter', 'change', e => { State.followupFilter = e.target.value; renderFollowups(); });
  on('followupRMFilter', 'change', () => renderFollowups());
  // KYC
  on('kycStatusFilter', 'change', e => { State.kycFilters.status = e.target.value; renderKYC(); });
  on('accountStatusFilter', 'change', e => { State.kycFilters.account = e.target.value; renderKYC(); });
  on('kycSearch', 'input', e => { State.kycFilters.search = e.target.value; renderKYC(); });
  // Products
  on('productCategoryFilter', 'change', e => { State.productFilters.category = e.target.value; renderProducts(); });
  on('productSearch', 'input', e => { State.productFilters.search = e.target.value; renderProducts(); });
  on('oppStageFilter', 'change', e => { State.oppFilters.stage = e.target.value; renderOpportunities(); });
  on('oppProductFilter', 'change', e => { State.oppFilters.product = e.target.value; renderOpportunities(); });
  on('oppRMFilter', 'change', e => { State.oppFilters.rm = e.target.value; renderOpportunities(); });
  on('oppSearch', 'input', e => { State.oppFilters.search = e.target.value; renderOpportunities(); });
  on('matrixSearch', 'input', e => { State.matrixSearch = e.target.value; renderClientMatrix(); });
  // IPO
  on('ipoStatusFilter', 'change', e => { State.ipoFilters.status = e.target.value; renderIPO(); });
  on('ipoMandateFilter', 'change', e => { State.ipoFilters.mandate = e.target.value; renderIPO(); });
  on('ipoRecommendationFilter', 'change', e => { State.ipoFilters.recommendation = e.target.value; renderIPO(); });
  on('ipoSearch', 'input', e => { State.ipoFilters.search = e.target.value; renderIPO(); });
  // Service
  on('ticketStatusFilter', 'change', e => { State.ticketFilters.status = e.target.value; renderTickets(); });
  on('ticketPriorityFilter', 'change', e => { State.ticketFilters.priority = e.target.value; renderTickets(); });
  on('ticketCategoryFilter', 'change', e => { State.ticketFilters.category = e.target.value; renderTickets(); });
  on('ticketSearch', 'input', e => { State.ticketFilters.search = e.target.value; renderTickets(); });
  // Portfolio
  on('portfolioSegmentFilter', 'change', e => { State.portfolioFilters.segment = e.target.value; renderPortfolio(); });
  on('portfolioRMFilter', 'change', e => { State.portfolioFilters.rm = e.target.value; renderPortfolio(); });
  on('portfolioSearch', 'input', e => { State.portfolioFilters.search = e.target.value; renderPortfolio(); });
  // Employees
  on('empRoleFilter', 'change', e => { State.empFilters.role = e.target.value; renderEmployees(); });
  on('empStatusFilter', 'change', e => { State.empFilters.status = e.target.value; renderEmployees(); });
  on('empSearch', 'input', e => { State.empFilters.search = e.target.value; renderEmployees(); });
  // Tasks
  on('taskFilter', 'change', e => { State.taskFilter = e.target.value; renderTaskBoard(); });
  // Client Profile search
  on('client360Search', 'input', e => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) { const c = document.getElementById('client360Container'); if (c) { c.dataset.loaded = '0'; renderClient360Placeholder(); } return; }
    const found = visibleClients().find(c => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
    if (found) viewClient360(found.id);
  });
  // Schedule Follow-up client search
  on('followupClientSearch', 'input', e => renderFollowupSearch(e.target.value));
  on('followupClientSearch', 'focus', e => { if (e.target.value.trim()) renderFollowupSearch(e.target.value); });
  // Revenue period
  on('revenuePeriod', 'change', () => { renderRevenue(); showToast('Revenue view updated', 'info'); });
}

function wireButtons() {
  on('addLeadBtn', 'click', () => openLeadModal());
  on('addClientBtn', 'click', () => openClientModal());
  on('addActivityBtn', 'click', () => openActivityModal());
  on('addFollowupBtn', 'click', () => openActivityModal(null, true));
  on('addKYCBtn', 'click', () => openNewKYC());
  on('addProductBtn', 'click', () => openProductModal());
  on('addOpportunityBtn', 'click', () => openOpportunityModal());
  on('addPipelineLeadBtn', 'click', () => openLeadModal());
  on('addIPOBtn', 'click', () => openIPOModal());
  on('addTicketBtn', 'click', () => openTicketModal());
  on('addEmployeeBtn', 'click', () => openEmployeeModal());
  on('addTaskBtn', 'click', () => openTaskModal());
  on('importLeadsBtn', 'click', () => showToast('Lead import wizard opened', 'info'));
  on('refreshDashboard', 'click', () => { renderDashboard(); showToast('Dashboard refreshed', 'success'); });
  on('scheduleReviewBtn', 'click', () => showToast('Portfolio review scheduled', 'success'));
  on('generateReportBtn', 'click', () => generatePDFReport('Full MIS Report'));
  on('resetDemoBtn', 'click', resetDemoData);
  on('notificationBtn', 'click', toggleNotificationDropdown);
  on('markAllNotificationsBtn', 'click', (e) => { e.stopPropagation(); markAllNotificationsRead(); });
  on('notificationList', 'click', (e) => {
    const item = e.target.closest('.notification-item');
    if (item) markNotificationRead(item.dataset.id, item);
  });
  on('followupClientResults', 'click', (e) => {
    const item = e.target.closest('.client-search-item');
    if (item) selectFollowupRecord(item.dataset.name, item.dataset.kind, item.dataset.rm);
  });
  on('sidebarToggleBtn', 'click', toggleSidebar);
  on('sidebarBackdrop', 'click', closeSidebar);
  window.addEventListener('resize', () => { if (window.innerWidth > 992) closeSidebar(); });
  on('userMenuBtn', 'click', (e) => { e.stopPropagation(); document.getElementById('userDropdown')?.classList.toggle('show'); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.user-menu')) document.getElementById('userDropdown')?.classList.remove('show');
    if (!e.target.closest('#notificationMenu')) closeNotificationDropdown();
    if (!e.target.closest('.client-search-wrap')) {
      const box = document.getElementById('followupClientResults');
      if (box) box.hidden = true;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeNotificationDropdown();
      const box = document.getElementById('followupClientResults');
      if (box) box.hidden = true;
    }
    const item = e.target.closest?.('.report-item');
    if (item && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      generatePDFReport(item.dataset.report);
    }
  });
  on('globalSearch', 'keydown', (e) => {
    if (e.key !== 'Enter') return;
    const q = e.target.value.trim();
    if (!q) return;
    const mc = visibleClients().filter(c => (c.name + c.mobile + c.email).toLowerCase().includes(q.toLowerCase())).length;
    const ml = visibleLeads().filter(l => (l.name + l.mobile + l.email).toLowerCase().includes(q.toLowerCase())).length;
    if (mc + ml > 0) {
      State.clientFilters.search = q; renderClients(); switchModule('clients');
      showToast(`${mc} client(s) and ${ml} lead(s) match "${q}"`, 'success');
    } else showToast('No results for "' + q + '"', 'warning');
  });
}

/* ---------------- Populate selects ---------------- */
function populateAllSelects() {
  const admin = isAdmin();
  const rmNames = admin ? RM_LIST.map(r => r.name) : [myName()];
  const clientNames = visibleClients().map(c => c.name);
  const empNames = [...RM_LIST, ...OTHER_EMPLOYEES].map(e => e.name);
  const productNames = PRODUCTS.map(p => p.name);
  ['leadRMFilter','clientRMFilter','activityRMFilter','followupRMFilter','oppRMFilter','portfolioRMFilter']
    .forEach(id => populateSelect(id, rmNames, 'All RMs'));
  ['leadAssignedRM','clientAssignedRM','activityRM','taskAssigned','ticketAssigned','oppRM','ipoRM','empReporting']
    .forEach(id => populateSelect(id, rmNames));
  if (!admin) {
    ['leadAssignedRM','clientAssignedRM','activityRM','taskAssigned','ticketAssigned','oppRM','ipoRM']
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = myName(); });
  }
  ['ticketClient','taskClient','ipoClient','oppClient','activityClient']
    .forEach(id => populateSelect(id, clientNames));
  populateSelect('leadProducts', LEAD_PRODUCTS);
  populateSelect('leadSource', MASTER_DATA.leadSources);
  populateSelect('leadStatus', ['New','Contacted','Interested','Qualified','Follow-up','KYC Started','KYC Completed','Account Opened','Activated','Converted','Lost']);
  populateSelect('oppProduct', productNames);
  populateSelect('empRole', ['RM']);
}

/* ---------------- Init ---------------- */
function init() {
  initDemoState();
  initAuth();
  initModals();
  initTabs();
  initPipelineDnD();
  populateAllSelects();
  initProductPills();
  renderBellNotifications();
  wireFilters();
  wireButtons();
  bindForms();

  // Navigation
  $$('.nav-item[data-module]').forEach(item => {
    item.addEventListener('click', (e) => { e.preventDefault(); switchModule(item.dataset.module); });
  });
  $$('.view-all[data-module]').forEach(a => {
    a.addEventListener('click', (e) => { e.preventDefault(); switchModule(a.dataset.module); });
  });

  renderEverything();

  console.log('%c S.M. Securities CRM ready ', 'background:#0B1D3A;color:#D4A843;font-weight:bold;padding:4px 8px;border-radius:4px');
}

document.addEventListener('DOMContentLoaded', init);

/* Expose globals used by inline handlers */
Object.assign(window, {
  openModal, closeModal, showToast, dismissToast, switchModule, viewClient360, viewClient360ByName, switch360Tab,
  editItem, deleteItem, editLead, deleteLead, editClient, editEmployee, deleteEmployee,
  deleteProduct, deleteOpportunity, deleteIPO, openMasterModal, addMaster, removeMaster,
  openKYCModal, saveKYC, openNewKYC, createKYC, completeTask, resolveTicket,
  saveSystemSettings, logout, askConfirm, resolveConfirm, generatePDFReport,
  openLeadModal, openClientModal, openActivityModal, openOpportunityModal, openIPOModal,
  openTicketModal, openProductModal, openEmployeeModal, openTaskModal,
  toggleNotificationDropdown, closeNotificationDropdown, markNotificationRead, markAllNotificationsRead,
  renderBellNotifications, renderFollowupSearch, selectFollowupRecord, setLeadProductPills,
  resetDemoData, saveDemoState, pushNotification, notifyAdminChange, notifyAssignment
});

