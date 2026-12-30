/* Sample data. Replace with your API when you connect a backend. */
import {
  MONTHS,
  MONTHS_SHORT,
  addDays,
  createId,
  createRng,
  pad,
  parseDate,
  today,
} from '../lib/utils.js';
import { calcPayrollRun, nextWorkday, resetCaches } from '../store/engine.js';
import { db, setDb } from '../store/state.js';

export function defaultPolicy() {
  return {
    version: 1,
    shiftStart: 540,
    shiftEnd: 1080,
    grace: 10,
    breakMin: 60,
    workDays: [1, 2, 3, 4, 5],
    holidays: [
      ['2026-01-01', "New Year's Day"],
      ['2026-01-14', 'Sankranti'],
      ['2026-01-26', 'Republic Day'],
      ['2026-03-04', 'Holi'],
      ['2026-03-19', 'Ugadi'],
      ['2026-05-01', 'May Day'],
      ['2026-08-15', 'Independence Day'],
      ['2026-09-14', 'Ganesh Chaturthi'],
      ['2026-10-02', 'Gandhi Jayanti'],
      ['2026-10-20', 'Dussehra'],
      ['2026-11-09', 'Diwali'],
      ['2026-12-25', 'Christmas'],
      ['2027-01-01', "New Year's Day"],
      ['2027-01-26', 'Republic Day'],
    ],
    leaveTypes: [
      { code: 'CL', name: 'Casual leave', days: 12 },
      { code: 'SL', name: 'Sick leave', days: 12 },
      { code: 'EL', name: 'Earned leave', days: 15 },
      { code: 'LOP', name: 'Loss of pay', days: null },
    ],
    slDocDays: 2,
    permMaxMin: 120,
    permPerMonth: 2,
    adminScope: ['Administration'],
    pfRate: 12,
    pfCeiling: 15000,
    esiRate: 0.75,
    esiCeiling: 21000,
    ptSlabs: [
      [15000, 0],
      [20000, 150],
      [1e12, 200],
    ],
    payrollFinal: ['ceo'],
    cofounderApprovals: true,
  };
}

export function seed() {
  const R = createRng(20261223),
    pol = defaultPolicy();
  const hol = new Set(pol.holidays.map((h) => h[0]));
  const isW = (ds) => pol.workDays.includes(parseDate(ds).getDay()) && !hol.has(ds);
  const E = [];
  let code = 1001;
  const add = (name, role, dept, desig, mgr, join) => {
    const id = 'e' + code;
    E.push({
      id,
      code: 'ANS-' + code,
      name,
      role,
      dept,
      desig,
      mgr,
      join,
      status: 'Active',
      type: 'Full-time',
      loc: 'Hyderabad',
      email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@ansoceanverse.com',
      phone: '+91 90000 ' + pad(code).padStart(5, '0'),
    });
    code++;
    return id;
  };
  const ceo = add('Arjun Mehta', 'ceo', 'Management', 'Founder & CEO', null, '2023-01-02');
  add('Kavya Reddy', 'cofounder', 'Management', 'Co-Founder & Director', ceo, '2023-01-02');
  const gm = add('Rohan Kapoor', 'gm', 'Management', 'General Manager', ceo, '2023-03-01');
  const hr = add('Sneha Iyer', 'hr', 'Human Resources', 'HR Manager', gm, '2023-04-10');
  add('Imran Shaikh', 'emp', 'Human Resources', 'HR Executive', hr, '2024-06-03');
  const adm = add('Priya Nair', 'admin', 'Administration', 'Admin Manager', gm, '2023-05-02');
  add('Suresh Kumar', 'emp', 'Administration', 'Admin Executive', adm, '2024-02-12');
  add('Farida Begum', 'emp', 'Administration', 'Office Coordinator', adm, '2025-01-06');
  const pm1 = add('Vivek Sharma', 'pm', 'Engineering', 'Project Manager', gm, '2023-06-12');
  const pm2 = add('Anjali Rao', 'pm', 'Engineering', 'Project Manager', gm, '2023-09-04');
  const pm3 = add(
    'Nikhil Joshi',
    'pm',
    'Design',
    'Design Lead & Project Manager',
    gm,
    '2024-01-08',
  );
  add('Aarav Patel', 'emp', 'Engineering', 'Software Engineer', pm1, '2024-07-15');
  const FN = [
    'Ananya',
    'Vikram',
    'Meera',
    'Karthik',
    'Diya',
    'Rahul',
    'Ishita',
    'Aditya',
    'Pooja',
    'Siddharth',
    'Nikita',
    'Varun',
    'Riya',
    'Harsh',
    'Tanvi',
    'Kiran',
    'Neha',
    'Manish',
    'Shreya',
    'Yusuf',
    'Ayesha',
    'Rajesh',
    'Lakshmi',
    'Sameer',
    'Fatima',
    'Gaurav',
    'Divya',
    'Naveen',
    'Swathi',
    'Abhishek',
    'Bhavana',
    'Chetan',
    'Deepika',
    'Farhan',
    'Gayatri',
    'Hemant',
    'Jyothi',
    'Kunal',
    'Lavanya',
    'Mohit',
  ];
  const LN = [
    'Sharma',
    'Rao',
    'Khan',
    'Reddy',
    'Gupta',
    'Naidu',
    'Verma',
    'Menon',
    'Kulkarni',
    'Chowdary',
    'Pillai',
    'Bose',
    'Ali',
    'Varma',
    'Shetty',
    'Desai',
    'Bhat',
    'Mishra',
    'Saxena',
    'Hegde',
  ];
  const used = new Set(E.map((e) => e.name));
  let ni = 0;
  const nm = () => {
    let n;
    do {
      n = FN[ni % FN.length] + ' ' + LN[(ni * 7 + 3) % LN.length];
      ni++;
    } while (used.has(n));
    used.add(n);
    return n;
  };
  const jn = () => {
    const r = R();
    if (r < 0.82) {
      const y = 2023 + Math.floor(R() * 3);
      return `${y}-${pad(1 + Math.floor(R() * 12))}-${pad(1 + Math.floor(R() * 27))}`;
    }
    return `2026-${pad(2 + Math.floor(R() * 8))}-${pad(1 + Math.floor(R() * 27))}`;
  };
  const grp = [
    [
      'Engineering',
      17,
      [
        'Software Engineer',
        'Senior Software Engineer',
        'Frontend Developer',
        'Backend Developer',
        'Mobile App Developer',
        'DevOps Engineer',
      ],
      (i) => (i % 2 ? pm2 : pm1),
    ],
    ['Design', 4, ['UI/UX Designer', 'Graphic Designer'], () => pm3],
    ['Quality Assurance', 5, ['QA Engineer', 'Senior QA Engineer'], () => pm2],
    [
      'Sales & Marketing',
      6,
      ['Business Development Executive', 'Digital Marketing Executive', 'Sales Manager'],
      () => gm,
    ],
    ['Operations', 4, ['Operations Executive', 'Customer Support Executive'], () => gm],
    ['Finance & Accounts', 3, ['Accountant', 'Accounts Executive'], () => gm],
  ];
  for (const [dep, n, ds, mg] of grp)
    for (let i = 0; i < n; i++) add(nm(), 'emp', dep, ds[i % ds.length], mg(i), jn());
  const sal = {};
  for (const e of E) {
    const r = R();
    let g =
      e.role === 'ceo'
        ? 250000
        : e.role === 'cofounder'
          ? 220000
          : e.role === 'gm'
            ? 160000
            : ['hr', 'admin', 'pm'].includes(e.role)
              ? 100000 + r * 30000
              : /Senior|Lead|Sales Manager/.test(e.desig)
                ? 68000 + r * 22000
                : 30000 + r * 24000;
    g = Math.round(g / 500) * 500;
    const b = Math.round(g * 0.5),
      h = Math.round(g * 0.2),
      c = 1600;
    sal[e.id] = {
      basic: b,
      hra: h,
      conveyance: c,
      special: g - b - h - c,
      pf: true,
      esi: false,
      pt: true,
    };
  }
  const byRole = (r) => E.find((e) => e.role === r).id;
  const route = (e) =>
    e.role === 'hr'
      ? ['gm', 'ceo', 'cofounder']
      : e.role === 'admin'
        ? ['hr']
        : ['ceo', 'cofounder', 'gm'].includes(e.role)
          ? ['ceo']
          : pol.adminScope.includes(e.dept)
            ? ['admin']
            : ['hr'];
  const T = today();
  const reqs = [];
  const taken = {};
  const at = (ds, min) => {
    const d = parseDate(ds);
    d.setHours(0, min, 0, 0);
    return d.toISOString();
  };
  const wdays = (a, b) => {
    let n = 0;
    for (let d = a; d <= b; d = addDays(d, 1)) if (isW(d)) n++;
    return n;
  };
  const mk = (e, o, status, remarks) => {
    const created =
      o.createdAt ||
      at(addDays(o.from || o.date, -3 - Math.floor(R() * 4)), 600 + Math.floor(R() * 300));
    const rt = route(e);
    const r = {
      id: createId(),
      empId: e.id,
      routeTo: rt,
      status: 'pending',
      createdAt: created,
      history: [{ status: 'pending', by: e.id, role: e.role, at: created, remarks: 'Submitted' }],
      ...o,
    };
    if (status !== 'pending') {
      const dec = byRole(rt[0]);
      const dat = new Date(new Date(created).getTime() + (2 + R() * 20) * 3600e3).toISOString();
      r.status = status;
      r.decision = { by: dec, role: rt[0], at: dat, remarks };
      r.history.push({ status, prev: 'pending', by: dec, role: rt[0], at: dat, remarks });
    }
    reqs.push(r);
    return r;
  };
  const free = (e, a, b) => {
    for (let d = a; d <= b; d = addDays(d, 1)) if (taken[e.id + d]) return false;
    return true;
  };
  const mark = (e, a, b) => {
    for (let d = a; d <= b; d = addDays(d, 1)) taken[e.id + d] = 1;
  };
  const randW = (e, lo, hi) => {
    for (let k = 0; k < 30; k++) {
      const span = (parseDate(hi) - parseDate(lo)) / 864e5;
      const d = addDays(lo, Math.floor(R() * span));
      if (d >= e.join && isW(d)) return d;
    }
    return null;
  };
  const yStart = T.slice(0, 4) + '-01-05',
    past = addDays(T, -4);
  const okRem = [
    'Approved. Enjoy your time off.',
    'Approved as per policy.',
    'Approved — please hand over pending tasks.',
    'Approved.',
  ];
  for (const e of E) {
    if (['ceo', 'cofounder'].includes(e.role)) continue;
    const nl = Math.floor(R() * 4);
    for (let k = 0; k < nl; k++) {
      const d = randW(e, yStart, past);
      if (!d) continue;
      const len = R() < 0.35 ? 2 : 1;
      let to = d;
      for (let j = 1; j < len; j++) {
        let n = addDays(to, 1);
        while (!isW(n)) n = addDays(n, 1);
        to = n;
      }
      if (to > past || !free(e, d, to)) continue;
      mark(e, d, to);
      const lt = R() < 0.5 ? 'CL' : R() < 0.6 ? 'SL' : 'EL';
      const rej = R() < 0.1;
      mk(
        e,
        {
          type: 'leave',
          leaveType: lt,
          from: d,
          to,
          days: wdays(d, to),
          half: false,
          reason:
            lt === 'SL'
              ? 'Fever and doctor-advised rest'
              : ['Family function', 'Personal work', 'Travelling home', 'Festival at home'][
                  Math.floor(R() * 4)
                ],
          attachment: lt === 'SL' && wdays(d, to) > 2 ? 'medical-certificate.pdf' : '',
        },
        rej ? 'rejected' : 'approved',
        rej
          ? 'Rejected — team deliverable due that week. Please reapply for another date.'
          : okRem[Math.floor(R() * okRem.length)],
      );
      if (rej) for (let x = d; x <= to; x = addDays(x, 1)) delete taken[e.id + x];
    }
    const nw = Math.floor(R() * 3);
    for (let k = 0; k < nw; k++) {
      const d = randW(e, yStart, past);
      if (!d || !free(e, d, d)) continue;
      mark(e, d, d);
      mk(
        e,
        {
          type: 'wfh',
          from: d,
          to: d,
          days: 1,
          reason: [
            'Internet technician visit at home',
            'Minor health issue, working remotely',
            'Travelling, will work remotely',
          ][Math.floor(R() * 3)],
        },
        'approved',
        'Approved. Keep status updated on the team channel.',
      );
    }
    const np = Math.floor(R() * 3);
    for (let k = 0; k < np; k++) {
      const d = randW(e, yStart, past);
      if (!d || !free(e, d, d)) continue;
      const early = R() < 0.5;
      mk(
        e,
        {
          type: 'permission',
          date: d,
          fromT: early ? 990 : 540,
          toT: early ? 1080 : 630,
          reason: early ? 'Bank appointment' : 'Hospital visit in the morning',
        },
        'approved',
        'Approved.',
      );
    }
  }
  const fut = (n) => {
    const out = [];
    let d = T;
    while (out.length < n) {
      d = addDays(d, 1);
      if (isW(d)) out.push(d);
    }
    return out;
  };
  const F = fut(12);
  const pend = (id, o) => {
    const e = E.find((x) => x.id === id);
    mk(e, { createdAt: at(T, 560 + Math.floor(R() * 90)), ...o }, 'pending');
  };
  pend(hr, {
    type: 'leave',
    leaveType: 'CL',
    from: F[4],
    to: F[5],
    days: 2,
    half: false,
    reason: 'Sister’s wedding in Vijayawada',
  });
  pend('e1007', {
    type: 'leave',
    leaveType: 'SL',
    from: F[0],
    to: F[0],
    days: 1,
    half: false,
    reason: 'Dental procedure scheduled',
  });
  pend('e1013', {
    type: 'leave',
    leaveType: 'EL',
    from: F[3],
    to: F[7],
    days: wdays(F[3], F[7]),
    half: false,
    reason: 'Annual vacation with family',
  });
  pend('e1016', {
    type: 'leave',
    leaveType: 'CL',
    from: F[1],
    to: F[1],
    days: 1,
    half: false,
    reason: 'Personal work at the passport office',
  });
  pend('e1021', {
    type: 'leave',
    leaveType: 'SL',
    from: F[0],
    to: F[1],
    days: 2,
    half: false,
    reason: 'Viral fever, doctor advised rest',
  });
  pend('e1030', {
    type: 'leave',
    leaveType: 'CL',
    from: F[2],
    to: F[2],
    days: 0.5,
    half: true,
    reason: 'Parent–teacher meeting (first half)',
  });
  pend('e1036', {
    type: 'permission',
    date: F[0],
    fromT: 960,
    toT: 1080,
    reason: 'Vehicle registration appointment',
  });
  pend('e1041', {
    type: 'permission',
    date: F[1],
    fromT: 540,
    toT: 630,
    reason: 'Blood test at the clinic',
  });
  pend('e1019', {
    type: 'wfh',
    from: F[2],
    to: F[3],
    days: 2,
    reason: 'Electrician work at home, need to be present',
  });
  pend('e1025', {
    type: 'wfh',
    from: F[0],
    to: F[0],
    days: 1,
    reason: 'Waiting for a courier delivery of documents',
  });
  pend(pm2, {
    type: 'wfh',
    from: F[5],
    to: F[5],
    days: 1,
    reason: 'Client calls across time zones in the evening',
  });
  const me = E.find((e) => e.id === 'e1012');
  if (!reqs.some((r) => r.empId === me.id && r.status === 'approved' && r.type === 'leave')) {
    const d = randW(me, yStart, past);
    if (d) {
      mk(
        me,
        {
          type: 'leave',
          leaveType: 'CL',
          from: d,
          to: d,
          days: 1,
          half: false,
          reason: 'Personal work',
        },
        'approved',
        'Approved.',
      );
    }
  }
  {
    const d = randW(me, addDays(T, -40), addDays(T, -10));
    if (d)
      mk(
        me,
        { type: 'wfh', from: d, to: d, days: 1, reason: 'Home internet installation' },
        'rejected',
        'Rejected — sprint demo that day needs you in office.',
      );
  }
  const corr = [];
  const lastW = (n) => {
    let d = T,
      k = 0;
    while (k < n) {
      d = addDays(d, -1);
      if (isW(d)) k++;
    }
    return d;
  };
  [
    ['e1015', lastW(2), 545, 1095, 'Forgot to check out after a late client call.'],
    ['e1022', lastW(4), 535, 1089, 'Check-in failed on my phone; I was in office from 8:55.'],
  ].forEach(([id, date, ni2, no, reason]) => {
    const e = E.find((x) => x.id === id);
    const cr = at(lastW(1), 620);
    corr.push({
      id: createId(),
      type: 'correction',
      empId: id,
      date,
      newIn: ni2,
      newOut: no,
      reason,
      routeTo: route(e),
      status: 'pending',
      createdAt: cr,
      history: [{ status: 'pending', by: id, role: e.role, at: cr, remarks: 'Submitted' }],
    });
  });
  const eng = E.filter((e) => e.dept === 'Engineering' && e.role === 'emp').map((e) => e.id),
    des = E.filter((e) => e.dept === 'Design' && e.role === 'emp').map((e) => e.id),
    qa = E.filter((e) => e.dept === 'Quality Assurance').map((e) => e.id);
  const projects = [
    {
      id: 'p1',
      name: 'OneBuddy — Customer App',
      client: 'Internal product',
      pmId: pm1,
      members: ['e1012', ...eng.slice(1, 6), qa[0]],
      start: '2026-06-01',
      deadline: addDays(T, 68),
      status: 'On track',
      desc: 'Multi-service super app: food, grocery, rides, home services and care.',
    },
    {
      id: 'p2',
      name: 'HiHubble — Social App',
      client: 'Internal product',
      pmId: pm2,
      members: [...eng.slice(6, 11), des[0], qa[1]],
      start: '2026-04-15',
      deadline: addDays(T, 30),
      status: 'At risk',
      desc: 'Social networking app with feed, stories, DMs and scheduling.',
    },
    {
      id: 'p3',
      name: 'HubbleBot — AI Assistant',
      client: 'Internal product',
      pmId: pm1,
      members: ['e1012', ...eng.slice(11, 14), qa[2]],
      start: '2026-08-01',
      deadline: addDays(T, 45),
      status: 'On track',
      desc: 'Voice and chat AI assistant with PDF understanding.',
    },
    {
      id: 'p4',
      name: 'OneBuddy — Partner App',
      client: 'Internal product',
      pmId: pm2,
      members: [...eng.slice(14, 17), qa[3]],
      start: '2026-07-01',
      deadline: addDays(T, -6),
      status: 'Delayed',
      desc: 'Service partner app for delivery partners, captains and providers.',
    },
    {
      id: 'p5',
      name: 'ANS Corporate Website',
      client: 'ANS Oceanverse',
      pmId: pm3,
      members: [...des.slice(1, 4), eng[0]],
      start: '2026-11-20',
      deadline: addDays(T, -2),
      status: 'Completed',
      desc: 'Company website with products, services and careers.',
    },
  ];
  const TT = {
    p1: [
      'Ride booking flow',
      'Cart & checkout',
      'Order tracking screen',
      'OTP sign-in hardening',
      'Grocery partner catalogue',
      'Payments integration',
    ],
    p2: [
      'Stories upload',
      'DM read receipts',
      'Feed ranking v2',
      'Post scheduling',
      'Profile privacy settings',
    ],
    p3: [
      'Voice Mode interrupt',
      'PDF Q&A pipeline',
      'Chat history sync',
      'Read-aloud voice selection',
    ],
    p4: [
      'Partner KYC upload',
      'Earnings dashboard',
      'Duty toggle & GPS gate',
      'Job assignment queue',
    ],
    p5: ['Products section', 'Services grid', 'Footer & SEO', 'Domain & DNS'],
  };
  const tasks = [];
  const sts = ['todo', 'progress', 'progress', 'done', 'blocked', 'done'];
  for (const p of projects)
    TT[p.id].forEach((t, i) => {
      const st = p.status === 'Completed' ? 'done' : sts[(i + p.id.length) % sts.length];
      tasks.push({
        id: createId(),
        projectId: p.id,
        title: t,
        assignee: p.members[i % p.members.length],
        status: st,
        due: addDays(T, i * 5 - 6),
        priority: ['High', 'Medium', 'Low'][i % 3],
        blocker:
          st === 'blocked'
            ? [
                'Waiting on payment gateway credentials',
                'API contract not finalised',
                'Design review pending',
                'Test devices unavailable',
              ][i % 4]
            : '',
      });
    });
  const reports = [];
  for (let k = 1; k <= 5; k++) {
    const d = lastW(k);
    for (const p of projects.slice(0, 4))
      p.members.slice(0, 3).forEach((m, i) => {
        if (R() < 0.7)
          reports.push({
            id: createId(),
            empId: m,
            date: d,
            projectId: p.id,
            hours: 6 + Math.round(R() * 4) / 2,
            summary: [
              'Implemented API endpoints and unit tests',
              'Fixed UI bugs reported by QA',
              'Code review and refactoring',
              'Integrated screens with backend',
              'Wrote test cases and regression run',
            ][(i + k) % 5],
            blockers: R() < 0.15 ? 'Waiting for staging credentials' : '',
            at: at(d, 1080),
          });
      });
  }
  const ann = [
    {
      id: createId(),
      title: 'Office closed on 25 December',
      body: 'The office will remain closed on Friday, 25 December for Christmas. Wishing everyone a joyful holiday!',
      scope: 'company',
      by: hr,
      at: at(lastW(1), 600),
      pinned: true,
    },
    {
      id: createId(),
      title: 'Year-end town hall',
      body: 'Join us for the year-end town hall in the main conference room. We will review 2026 and share plans for our product launches.',
      scope: 'company',
      by: ceo,
      at: at(lastW(2), 720),
      pinned: false,
    },
    {
      id: createId(),
      title: 'Updated WFH request guidelines',
      body: 'WFH requests should be raised at least one working day in advance, except for emergencies. Please mention your availability window in the reason.',
      scope: 'company',
      by: hr,
      at: at(lastW(6), 660),
      pinned: false,
    },
    {
      id: createId(),
      title: 'Sprint review moved to Thursday',
      body: 'The OneBuddy sprint review is moved to Thursday 4:00 PM. Please update your task status before the review.',
      scope: 'project',
      projectId: 'p1',
      by: pm1,
      at: at(lastW(1), 840),
      pinned: false,
    },
  ];
  const reqm = [
    {
      id: createId(),
      title: 'Laptops for new joiners (6 units)',
      category: 'IT equipment',
      cost: 420000,
      priority: 'High',
      needBy: addDays(T, 20),
      desc: 'Six developer laptops (16 GB RAM, 512 GB SSD) for January joiners.',
      doc: 'laptop-quotation.pdf',
      by: adm,
      status: 'pending',
      createdAt: at(lastW(2), 630),
      history: [
        { status: 'pending', by: adm, role: 'admin', at: at(lastW(2), 630), remarks: 'Submitted' },
      ],
    },
    {
      id: createId(),
      title: 'Backup internet line',
      category: 'Facilities',
      cost: 18000,
      priority: 'Medium',
      needBy: addDays(T, -10),
      desc: 'Secondary 200 Mbps line to avoid downtime during outages (monthly cost).',
      doc: 'isp-proposal.pdf',
      by: adm,
      status: 'approved',
      createdAt: at(lastW(15), 630),
      decision: {
        by: gm,
        role: 'gm',
        at: at(lastW(13), 700),
        remarks: 'Approved. Please proceed with the vendor.',
      },
      history: [
        { status: 'pending', by: adm, role: 'admin', at: at(lastW(15), 630), remarks: 'Submitted' },
        {
          status: 'approved',
          prev: 'pending',
          by: gm,
          role: 'gm',
          at: at(lastW(13), 700),
          remarks: 'Approved. Please proceed with the vendor.',
        },
      ],
    },
    {
      id: createId(),
      title: 'Ergonomic chairs (12 units)',
      category: 'Facilities',
      cost: 96000,
      priority: 'Low',
      needBy: addDays(T, 45),
      desc: 'Replacement chairs for the engineering bay.',
      doc: '',
      by: adm,
      status: 'on hold',
      createdAt: at(lastW(9), 630),
      decision: {
        by: ceo,
        role: 'ceo',
        at: at(lastW(8), 700),
        remarks: 'On hold until the Q1 budget review.',
      },
      history: [
        { status: 'pending', by: adm, role: 'admin', at: at(lastW(9), 630), remarks: 'Submitted' },
        {
          status: 'on hold',
          prev: 'pending',
          by: ceo,
          role: 'ceo',
          at: at(lastW(8), 700),
          remarks: 'On hold until the Q1 budget review.',
        },
      ],
    },
  ];
  setDb({
    v: 1,
    policy: pol,
    policyVersions: [
      {
        version: 1,
        at: at('2026-01-01', 600),
        by: hr,
        changes: 'Initial policy configuration (replace with approved ANS policy)',
      },
    ],
    employees: E,
    salary: sal,
    requests: reqs,
    corrections: corr,
    att: {},
    sessions: [],
    balAdj: [],
    announcements: ann,
    reads: {},
    projects,
    tasks,
    reports,
    requirements: reqm,
    payroll: [],
    notifications: [],
    audit: [],
    session: null,
  });
  db.audit.push({
    id: createId(),
    at: at(lastW(3), 700),
    by: adm,
    role: 'admin',
    action: 'Updated employee record',
    target: 'Suresh Kumar (ANS-1007)',
    details: 'Phone number changed',
  });
  db.audit.push({
    id: createId(),
    at: at(lastW(2), 900),
    by: hr,
    role: 'hr',
    action: 'Adjusted leave balance',
    target: 'Imran Shaikh (ANS-1005)',
    details: 'EL +1 day (carry-forward correction)',
  });
  db.balAdj.push({
    id: createId(),
    empId: 'e1005',
    code: 'EL',
    days: 1,
    reason: 'Carry-forward correction',
    by: hr,
    at: at(lastW(2), 900),
  });
  resetCaches();
  const d0 = new Date(parseDate(T));
  d0.setDate(1);
  const m1 = new Date(d0);
  m1.setMonth(m1.getMonth() - 1);
  const m2 = new Date(d0);
  m2.setMonth(m2.getMonth() - 2);
  const mo = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const r2 = {
    id: createId(),
    month: mo(m2),
    status: 'published',
    lines: calcPayrollRun(mo(m2)),
    history: [],
  };
  const r2t = new Date(m1);
  r2t.setDate(1);
  const iso = (dd, h) => {
    const x = new Date(dd);
    x.setHours(h, 0, 0, 0);
    return x.toISOString();
  };
  const b1 = new Date(m1);
  b1.setDate(2);
  const b2 = new Date(m1);
  b2.setDate(3);
  const b3 = new Date(m1);
  b3.setDate(4);
  r2.history = [
    {
      status: 'prepared',
      by: hr,
      role: 'hr',
      at: iso(b1, 11),
      remarks: 'Calculated from verified attendance and submitted to GM',
    },
    { status: 'verified', by: gm, role: 'gm', at: iso(b2, 15), remarks: 'Verified' },
    {
      status: 'published',
      by: ceo,
      role: 'ceo',
      at: iso(b3, 12),
      remarks: 'Approved. Payslips released.',
    },
  ];
  const r1 = {
    id: createId(),
    month: mo(m1),
    status: 'prepared',
    lines: calcPayrollRun(mo(m1)),
    history: [
      {
        status: 'prepared',
        by: hr,
        role: 'hr',
        at: at(lastW(1), 660),
        remarks: 'Calculated from verified attendance and submitted to GM',
      },
    ],
  };
  db.payroll = [r2, r1];
  const notes = [
    [gm, `${MONTHS_SHORT[m1.getMonth()]} payroll is waiting for your verification.`, 'payroll'],
    ['e1012', `Your ${MONTHS[m2.getMonth()]} payslip has been published.`, 'payslips'],
    [hr, '2 attendance corrections are waiting for review.', 'q-correction'],
    [ceo, 'Requirement “Laptops for new joiners” needs a decision.', 'approvals'],
  ];
  for (const [to, text, link] of notes)
    db.notifications.push({ id: createId(), to, text, link, at: at(lastW(1), 700), read: false });
  return db;
}

export function migrate() {
  db.photos = db.photos || {};
  db.prefs = db.prefs || {};
  for (const p of Object.values(db.prefs))
    for (const k of ['motion', 'compact', 'mAnn', 'mProj', 'start']) delete p[k];
  db.tickets = db.tickets || [];
  if (db.policy.wfhPerMonth == null || (db.policy.wfhPerMonth === 6 && !db.wfh5))
    db.policy.wfhPerMonth = 5;
  db.wfh5 = true;
  db.announcements.forEach((a) => {
    if (!a.priority) a.priority = a.pinned ? 'high' : 'info';
  });
  if (!db.events)
    db.events = [
      {
        id: createId(),
        title: 'Weekly project review',
        date: nextWorkday(1),
        from: 960,
        to: 1020,
        scope: 'company',
        projectId: null,
        where: 'Main conference room',
        by: 'e1003',
      },
      {
        id: createId(),
        title: 'Team sync — HiHubble',
        date: nextWorkday(2),
        from: 660,
        to: 690,
        scope: 'project',
        projectId: 'p2',
        where: 'Online',
        by: 'e1010',
      },
      {
        id: createId(),
        title: 'OneBuddy sprint planning',
        date: nextWorkday(3),
        from: 630,
        to: 720,
        scope: 'project',
        projectId: 'p1',
        where: 'Engineering bay',
        by: 'e1009',
      },
      {
        id: createId(),
        title: 'All-hands meeting',
        date: nextWorkday(6),
        from: 720,
        to: 780,
        scope: 'company',
        projectId: null,
        where: 'Main conference room',
        by: 'e1001',
      },
    ];
}
