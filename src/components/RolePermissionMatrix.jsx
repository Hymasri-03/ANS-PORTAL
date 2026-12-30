import { Icon } from './Icon.jsx';
import { Badge, Card, Select } from './ui.jsx';
import { ROLES } from '../data/constants.js';
import { allowed } from '../data/navigation.js';
import { closeModal, openModal } from '../store/overlay.js';

import { useMemo, useState } from 'react';

const ROLE_ORDER = ['ceo', 'cofounder', 'gm', 'admin', 'hr', 'pm', 'emp'];

const ACTIONS = ['View', 'Create', 'Edit', 'Delete', 'Approve', 'Export'];

const SCOPES = [
  'Organization',
  'Department',
  'Assigned Team',
  'Own Records',
  'No Access',
];

const MODULE_CATALOG = [
  // Executive & Operations (10)
  { id: 'exec', label: 'Executive Overview', category: 'Executive & Operations' },
  { id: 'ops', label: 'Operations Overview', category: 'Executive & Operations' },
  { id: 'monitor', label: 'HR / Admin Monitoring', category: 'Executive & Operations' },
  { id: 'all-projects', label: 'Company Projects', category: 'Executive & Operations' },
  { id: 'approvals', label: 'Management Approvals', category: 'Executive & Operations' },
  { id: 'oversight', label: 'Request Oversight', category: 'Executive & Operations' },
  { id: 'requirements', label: 'Requirements', category: 'Executive & Operations' },
  { id: 'reports', label: 'Reports', category: 'Executive & Operations' },
  { id: 'audit', label: 'Audit Log', category: 'Executive & Operations' },
  { id: 'policy', label: 'Policy Settings', category: 'Executive & Operations' },
  // HR Management (12)
  { id: 'hr', label: 'HR Overview', category: 'HR Management' },
  { id: 'directory', label: 'Employee Directory', category: 'HR Management' },
  { id: 'org-attendance', label: 'Organization Attendance', category: 'HR Management' },
  { id: 'sessions', label: 'Login/Logout Records', category: 'HR Management' },
  { id: 'yearly', label: 'Yearly Attendance', category: 'HR Management' },
  { id: 'q-leave', label: 'Leave Requests Queue', category: 'HR Management' },
  { id: 'q-permission', label: 'Permission Requests Queue', category: 'HR Management' },
  { id: 'q-wfh', label: 'WFH Requests Queue', category: 'HR Management' },
  { id: 'q-correction', label: 'Attendance Corrections Queue', category: 'HR Management' },
  { id: 'balances', label: 'Leave Balances', category: 'HR Management' },
  { id: 'payroll', label: 'Payroll', category: 'HR Management' },
  { id: 'tickets', label: 'Help Desk', category: 'HR Management' },
  // Administration (7)
  { id: 'admin', label: 'Admin Overview', category: 'Administration' },
  { id: 'records', label: 'Employee Records', category: 'Administration' },
  { id: 'hr-access', label: 'HR Portal Access', category: 'Administration' },
  { id: 'on-leave', label: 'Employees on Leave', category: 'Administration' },
  { id: 't-permission', label: 'Permission Tracker', category: 'Administration' },
  { id: 't-wfh', label: 'WFH Tracker', category: 'Administration' },
  { id: 'q-admin', label: 'Admin Leave Approvals', category: 'Administration' },
  // Project Management (5)
  { id: 'pm-projects', label: 'Assigned Projects', category: 'Project Management' },
  { id: 'team', label: 'Teams', category: 'Project Management' },
  { id: 'pm-tasks', label: 'Tasks', category: 'Project Management' },
  { id: 'team-reports', label: 'Team Work Reports', category: 'Project Management' },
  { id: 'blockers', label: 'Blockers & Deadlines', category: 'Project Management' },
  // Employee Self-Service (14)
  { id: 'dashboard', label: 'My Dashboard', category: 'Employee Self-Service' },
  { id: 'profile', label: 'My Profile', category: 'Employee Self-Service' },
  { id: 'attendance', label: 'My Attendance', category: 'Employee Self-Service' },
  { id: 'apply-leave', label: 'Leave Application', category: 'Employee Self-Service' },
  { id: 'apply-permission', label: 'Permission Application', category: 'Employee Self-Service' },
  { id: 'apply-wfh', label: 'WFH Application', category: 'Employee Self-Service' },
  { id: 'history', label: 'Request History', category: 'Employee Self-Service' },
  { id: 'my-projects', label: 'My Projects', category: 'Employee Self-Service' },
  { id: 'work-reports', label: 'Daily Work Reports', category: 'Employee Self-Service' },
  { id: 'payslips', label: 'My Payslips', category: 'Employee Self-Service' },
  { id: 'announcements', label: 'Announcements', category: 'Employee Self-Service' },
  { id: 'calendar', label: 'Calendar & Events', category: 'Employee Self-Service' },
  { id: 'support', label: 'Help & Support', category: 'Employee Self-Service' },
  { id: 'settings', label: 'Settings', category: 'Employee Self-Service' },
];

const CATEGORIES = [...new Set(MODULE_CATALOG.map((m) => m.category))];

function defaultScopeFor(role, hasAccess) {
  if (!hasAccess) return 'No Access';
  if (['ceo', 'cofounder', 'gm', 'hr', 'admin'].includes(role)) return 'Organization';
  if (role === 'pm') return 'Assigned Team';
  return 'Own Records';
}

function buildBaselinePreview(role, accessSet) {
  const state = {};
  for (const m of MODULE_CATALOG) {
    const has = accessSet.has(m.id);
    state[m.id] = {
      actions: {
        View: has,
        Create: false,
        Edit: false,
        Delete: false,
        Approve: false,
        Export: false,
      },
      scope: defaultScopeFor(role, has),
    };
  }
  return state;
}

export function RolePermissionMatrix() {
  const [subTab, setSubTab] = useState('matrix');
  const [selectedRole, setSelectedRole] = useState('ceo');
  const [compareRoleA, setCompareRoleA] = useState('ceo');
  const [compareRoleB, setCompareRoleB] = useState('hr');
  const [compareFilter, setCompareFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [previewEdits, setPreviewEdits] = useState({});

  const roleAccessMap = useMemo(() => {
    const map = {};
    for (const r of ROLE_ORDER) {
      map[r] = new Set(allowed({ id: `matrix-${r}`, role: r }));
    }
    return map;
  }, []);

  const q = search.trim().toLowerCase();
  const filteredModules = MODULE_CATALOG.filter(
    (m) =>
      (!categoryFilter || m.category === categoryFilter) &&
      (!q || `${m.label} ${m.id} ${m.category}`.toLowerCase().includes(q)),
  );

  const baseline = useMemo(
    () => buildBaselinePreview(selectedRole, roleAccessMap[selectedRole]),
    [selectedRole, roleAccessMap],
  );

  const rolePreview = useMemo(() => previewEdits[selectedRole] || {}, [previewEdits, selectedRole]);

  const getModulePreview = (modId) => {
    const base = baseline[modId];
    const override = rolePreview[modId];
    if (!override) return base;
    return {
      actions: { ...base.actions, ...(override.actions || {}) },
      scope: override.scope ?? base.scope,
    };
  };

  const toggleAction = (modId, action) => {
    const cur = getModulePreview(modId);
    const nextVal = !cur.actions[action];
    setPreviewEdits((prev) => ({
      ...prev,
      [selectedRole]: {
        ...(prev[selectedRole] || {}),
        [modId]: {
          ...cur,
          actions: { ...cur.actions, [action]: nextVal },
        },
      },
    }));
  };

  const changeScope = (modId, scope) => {
    const cur = getModulePreview(modId);
    setPreviewEdits((prev) => ({
      ...prev,
      [selectedRole]: {
        ...(prev[selectedRole] || {}),
        [modId]: {
          ...cur,
          scope,
        },
      },
    }));
  };

  const changesList = useMemo(() => {
    const diffs = [];
    for (const m of MODULE_CATALOG) {
      const base = baseline[m.id];
      const override = rolePreview[m.id];
      if (!override) continue;
      const curActions = { ...base.actions, ...(override.actions || {}) };
      const curScope = override.scope ?? base.scope;
      const changedActions = ACTIONS.filter((a) => base.actions[a] !== curActions[a]).map(
        (a) => `${a}: ${curActions[a] ? 'On' : 'Off'}`,
      );
      const scopeChanged = base.scope !== curScope;
      if (changedActions.length || scopeChanged) {
        diffs.push({
          id: m.id,
          label: m.label,
          changedActions,
          scopeDiff: scopeChanged ? `${base.scope} → ${curScope}` : null,
        });
      }
    }
    return diffs;
  }, [baseline, rolePreview]);

  const resetRolePreview = () => {
    setPreviewEdits((prev) => {
      const next = { ...prev };
      delete next[selectedRole];
      return next;
    });
  };

  const openReviewDialog = () => {
    openModal(
      `Review Proposed Changes — ${ROLES[selectedRole]}`,
      <>
        <p className="note warn" style={{ marginTop: 0 }}>
          <Icon name="alert" />
          <span>
            Frontend preview only. Existing portal permissions in navigation.js remain unchanged
            until management approval and backend implementation.
          </span>
        </p>
        {changesList.length ? (
          <div className="list">
            {changesList.map((d) => (
              <div key={d.id} className="li">
                <div className="grow">
                  <b>{d.label}</b>
                  <small>
                    {[...d.changedActions, d.scopeDiff && `Scope: ${d.scopeDiff}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
                <Badge status="pending" text="Preview" />
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-s">No proposed changes in preview for {ROLES[selectedRole]}.</div>
        )}
      </>,
      <>
        {changesList.length > 0 && (
          <button
            type="button"
            className="btn gh"
            onClick={() => {
              resetRolePreview();
              closeModal();
            }}
          >
            Reset preview
          </button>
        )}
        <button type="button" className="btn" onClick={closeModal}>
          Close preview
        </button>
      </>,
      { wide: true },
    );
  };

  const selectedAccessCount = roleAccessMap[selectedRole].size;
  const selectedRestrictedCount = MODULE_CATALOG.length - selectedAccessCount;

  const groupedMatrix = CATEGORIES.map((cat) => ({
    cat,
    items: filteredModules.filter((m) => m.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <p className="note" style={{ margin: 0 }}>
        <Icon name="shield" />
        <span>
          Verified 48-module access matrix derived directly from navigation.js. Action-level
          permissions and data scopes below are frontend previews only and do not alter active
          portal access.
        </span>
      </p>

      <div className="stats">
        {ROLE_ORDER.map((r) => {
          const count = roleAccessMap[r].size;
          const isSel = r === selectedRole;
          return (
            <button
              key={r}
              type="button"
              className={`stat${isSel ? ' ok' : ''}`}
              style={isSel ? { borderColor: 'var(--blue)' } : undefined}
              onClick={() => {
                setSelectedRole(r);
                setSubTab('details');
              }}
            >
              <span className="si">
                <Icon name="shield" size={22} />
              </span>
              <div>
                <b>
                  {count}/{MODULE_CATALOG.length}
                </b>
                <span>{ROLES[r]}</span>
                <small>{MODULE_CATALOG.length - count} restricted</small>
              </div>
            </button>
          );
        })}
      </div>

      <Card>
        <div className="tt" style={{ justifyContent: 'space-between' }}>
          <div className="tabs" role="tablist" aria-label="Permission views">
            {[
              ['matrix', '48-Module Access Matrix'],
              ['details', 'Role Details & Action Preview'],
              ['compare', 'Compare Roles'],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={subTab === k}
                className={subTab === k ? 'on' : ''}
                onClick={() => setSubTab(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="btn-row">
            {subTab === 'details' && (
              <>
                {changesList.length > 0 && (
                  <button type="button" className="btn sm gh" onClick={resetRolePreview}>
                    Reset preview ({changesList.length})
                  </button>
                )}
                <button type="button" className="btn sm" onClick={openReviewDialog}>
                  Review changes {changesList.length ? `(${changesList.length})` : ''}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="tt">
          <label className="sr">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search 48 modules"
              aria-label="Search modules"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <Select
            name="modCat"
            options={[['', 'All categories'], ...CATEGORIES]}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Module category"
          />
          {subTab === 'details' && (
            <Select
              name="selRole"
              options={ROLE_ORDER.map((r) => [r, ROLES[r]])}
              value={selectedRole}
              onChange={(event) => setSelectedRole(event.target.value)}
              aria-label="Select role"
            />
          )}
          {subTab === 'compare' && (
            <>
              <Select
                name="cmpA"
                options={ROLE_ORDER.map((r) => [r, `Role A: ${ROLES[r]}`])}
                value={compareRoleA}
                onChange={(event) => setCompareRoleA(event.target.value)}
                aria-label="Role A"
              />
              <Select
                name="cmpB"
                options={ROLE_ORDER.map((r) => [r, `Role B: ${ROLES[r]}`])}
                value={compareRoleB}
                onChange={(event) => setCompareRoleB(event.target.value)}
                aria-label="Role B"
              />
              <Select
                name="cmpFilter"
                options={[
                  ['all', 'All modules'],
                  ['diff', 'Differences only'],
                  ['same', 'Shared access'],
                ]}
                value={compareFilter}
                onChange={(event) => setCompareFilter(event.target.value)}
                aria-label="Comparison filter"
              />
            </>
          )}
        </div>

        {subTab === 'matrix' && (
          <div className="scroll perm-matrix-wrap">
            <table className="tbl perm-matrix">
              <thead>
                <tr>
                  <th className="sticky-col">Module ({filteredModules.length})</th>
                  {ROLE_ORDER.map((r) => (
                    <th key={r} style={{ textAlign: 'center' }}>
                      {ROLES[r]}
                      <br />
                      <small className="muted" style={{ fontWeight: 500 }}>
                        {roleAccessMap[r].size} modules
                      </small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedMatrix.map((group) => (
                  <FragmentGroup key={group.cat} group={group} roleAccessMap={roleAccessMap} />
                ))}
                {!groupedMatrix.length && (
                  <tr>
                    <td colSpan={ROLE_ORDER.length + 1} className="empty">
                      No modules match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'details' && (
          <>
            <div className="sum3" style={{ marginBottom: '14px' }}>
              <div>
                <b>{ROLES[selectedRole]}</b>
                <span>Selected role</span>
              </div>
              <div>
                <b style={{ color: 'var(--ok)' }}>
                  {selectedAccessCount} accessible / {selectedRestrictedCount} restricted
                </b>
                <span>Existing module access</span>
              </div>
              <div>
                <b style={{ color: changesList.length ? 'var(--warn)' : 'inherit' }}>
                  {changesList.length} unsaved preview change{changesList.length === 1 ? '' : 's'}
                </b>
                <span>Proposed configuration</span>
              </div>
            </div>

            <div className="scroll perm-matrix-wrap">
              <table className="tbl perm-matrix">
                <thead>
                  <tr>
                    <th className="sticky-col">Module</th>
                    <th>Existing Access</th>
                    {ACTIONS.map((a) => (
                      <th key={a} style={{ textAlign: 'center' }}>
                        {a}
                        <br />
                        <small className="muted" style={{ fontWeight: 500 }}>
                          Preview
                        </small>
                      </th>
                    ))}
                    <th>Proposed Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModules.map((m) => {
                    const has = roleAccessMap[selectedRole].has(m.id);
                    const cur = getModulePreview(m.id);
                    return (
                      <tr key={m.id}>
                        <td className="sticky-col">
                          <b>{m.label}</b>
                          <br />
                          <small className="muted">
                            {m.category} · <code>{m.id}</code>
                          </small>
                        </td>
                        <td>
                          {has ? (
                            <Badge status="approved" text="Available" />
                          ) : (
                            <Badge status="cancelled" text="Restricted" />
                          )}
                        </td>
                        {ACTIONS.map((a) => (
                          <td key={a} style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={cur.actions[a]}
                              onChange={() => toggleAction(m.id, a)}
                              aria-label={`${m.label} ${a}`}
                              title={`Preview ${a} permission for ${m.label}`}
                              style={{ width: 17, height: 17, accentColor: 'var(--blue)', cursor: 'pointer' }}
                            />
                          </td>
                        ))}
                        <td style={{ minWidth: 165 }}>
                          <Select
                            name={`scope-${m.id}`}
                            options={SCOPES}
                            value={cur.scope}
                            onChange={(event) => changeScope(m.id, event.target.value)}
                            aria-label={`${m.label} data scope`}
                            className="compact-sel"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {subTab === 'compare' && (
          <div className="scroll perm-matrix-wrap">
            <table className="tbl perm-matrix">
              <thead>
                <tr>
                  <th className="sticky-col">Module</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'center' }}>{ROLES[compareRoleA]}</th>
                  <th style={{ textAlign: 'center' }}>{ROLES[compareRoleB]}</th>
                  <th>Comparison</th>
                </tr>
              </thead>
              <tbody>
                {filteredModules
                  .filter((m) => {
                    const a = roleAccessMap[compareRoleA].has(m.id);
                    const b = roleAccessMap[compareRoleB].has(m.id);
                    if (compareFilter === 'diff') return a !== b;
                    if (compareFilter === 'same') return a && b;
                    return true;
                  })
                  .map((m) => {
                    const a = roleAccessMap[compareRoleA].has(m.id);
                    const b = roleAccessMap[compareRoleB].has(m.id);
                    const label =
                      a && b
                        ? 'Both'
                        : !a && !b
                          ? 'Neither'
                          : a
                            ? `Only ${ROLES[compareRoleA]}`
                            : `Only ${ROLES[compareRoleB]}`;
                    return (
                      <tr key={m.id}>
                        <td className="sticky-col">
                          <b>{m.label}</b>
                        </td>
                        <td>{m.category}</td>
                        <td style={{ textAlign: 'center' }}>
                          {a ? (
                            <span className="pm-yes" title="Access available">
                              ✓
                            </span>
                          ) : (
                            <span className="pm-no" title="No access">
                              —
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {b ? (
                            <span className="pm-yes" title="Access available">
                              ✓
                            </span>
                          ) : (
                            <span className="pm-no" title="No access">
                              —
                            </span>
                          )}
                        </td>
                        <td>
                          <Badge status={a === b ? 'approved' : 'pending'} text={label} />
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function FragmentGroup({ group, roleAccessMap }) {
  return (
    <>
      <tr className="pm-cat">
        <td colSpan={ROLE_ORDER.length + 1}>{group.cat}</td>
      </tr>
      {group.items.map((m) => (
        <tr key={m.id}>
          <td className="sticky-col">
            <b>{m.label}</b>
            <br />
            <small className="muted">
              <code>#{m.id}</code>
            </small>
          </td>
          {ROLE_ORDER.map((r) => {
            const has = roleAccessMap[r].has(m.id);
            return (
              <td key={r} style={{ textAlign: 'center' }}>
                {has ? (
                  <span className="pm-yes" aria-label="Available" title="Access available">
                    ✓
                  </span>
                ) : (
                  <span className="pm-no" aria-label="Restricted" title="No access">
                    —
                  </span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

