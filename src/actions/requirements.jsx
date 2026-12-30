import { Form, FormError } from '../components/Form.jsx';
import { Select } from '../components/ui.jsx';
import { createId, formatINR, nowISO, today } from '../lib/utils.js';
import { can, currentUser, roleHolders } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit, notify } from '../store/store.js';

export function openNewRequirement() {
  return openModal(
    'New requirement',
    <Form onSubmit={submitRequirement} id="frq">
      <label className="fld">
        <span>Title</span>
        <input type="text" name="title" required />
      </label>
      <div className="fr">
        <label className="fld">
          <span>Category</span>
          <Select
            name="category"
            options={['IT equipment', 'Facilities', 'Software', 'Travel', 'Stationery', 'Other']}
            defaultValue="IT equipment"
          />
        </label>
        <label className="fld">
          <span>Priority</span>
          <Select
            name="priority"
            options={['Low', 'Medium', 'High', 'Critical']}
            defaultValue="Medium"
          />
        </label>
        <label className="fld">
          <span>Estimated cost (₹)</span>
          <input type="number" name="cost" min="0" required />
        </label>
        <label className="fld">
          <span>Needed by</span>
          <input type="date" name="needBy" min={today()} required />
        </label>
      </div>
      <label className="fld">
        <span>Details</span>
        <textarea name="desc" required />
      </label>
      <label className="fld">
        <span>Supporting document</span>
        <input type="file" name="att" />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="frq">
        Submit to management
      </button>
    </>,
  );
}

export function openRequirementDecision(d) {
  const r = db.requirements.find((x) => x.id === d.id);
  openModal(
    `${d.v === 'approved' ? 'Approve' : d.v === 'rejected' ? 'Reject' : 'Put on hold'} requirement`,
    <Form onSubmit={submitRequirementDecision} id="frd">
      <input type="hidden" name="id" defaultValue={d.id} />
      <input type="hidden" name="v" defaultValue={d.v} />
      <p className="mt0">
        <b>{r.title}</b> · {formatINR(r.cost)} · {r.priority}
      </p>
      <label className="fld">
        <span>Remarks {d.v === 'approved' ? '(optional)' : '(required)'}</span>
        <textarea name="remarks" required={!(d.v === 'approved')} />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button
        className={`btn ${d.v === 'approved' ? 'ok' : d.v === 'rejected' ? 'bad' : ''}`}
        type="submit"
        form="frd"
      >
        Confirm
      </button>
    </>,
  );
}

export function submitRequirement(f, fail) {
  const user = currentUser();
  if (!can('reqSubmit', user)) return;
  const o = {
    title: f.title.value.trim(),
    category: f.category.value,
    priority: f.priority.value,
    cost: +f.cost.value,
    needBy: f.needBy.value,
    desc: f.desc.value.trim(),
    doc: f.att.files[0] ? f.att.files[0].name : '',
  };
  if (o.title.length < 3 || !o.needBy || !(o.cost >= 0) || o.desc.length < 3)
    return fail('Fill in title, cost, needed-by date and details.');
  commit(() => {
    db.requirements.push({
      id: createId(),
      ...o,
      by: user.id,
      status: 'pending',
      createdAt: nowISO(),
      history: [
        { status: 'pending', by: user.id, role: user.role, at: nowISO(), remarks: 'Submitted' },
      ],
    });
    audit('Submitted requirement', o.title, formatINR(o.cost));
    notify(
      roleHolders(['gm', 'ceo']),
      `New requirement from Admin: ${o.title} (${formatINR(o.cost)})`,
      'approvals',
    );
  });
  closeModal();
  toast('Requirement sent to management', 'ok');
}

export function submitRequirementDecision(f, fail) {
  const user = currentUser();
  if (!can('reqDecide', user)) return;
  const r = db.requirements.find((x) => x.id === f.id.value);
  const v = f.v.value,
    rem = f.remarks.value.trim();
  if (v !== 'approved' && rem.length < 3) return fail('Remarks are required.');
  commit(() => {
    const prev = r.status;
    r.status = v;
    r.decision = { by: user.id, role: user.role, at: nowISO(), remarks: rem };
    r.history.push({ status: v, prev, by: user.id, role: user.role, at: nowISO(), remarks: rem });
    audit(`Requirement ${v}`, r.title, rem);
    notify([r.by], `Requirement “${r.title}” was ${v} by ${user.name}.`, 'requirements');
  });
  closeModal();
  toast(`Requirement ${v}`, 'ok');
}
