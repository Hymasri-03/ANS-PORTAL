import { Icon } from './Icon.jsx';

import { useLayoutEffect, useRef, useState } from 'react';

function extractText(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(' ');
  if (typeof node === 'object' && node.props) {
    if (node.props.employee)
      return `${node.props.employee.name || ''} ${node.props.employee.code || ''} ${node.props.detail || ''}`;
    if (node.props.status) return node.props.text || node.props.status;
    if (node.props.children !== undefined) return extractText(node.props.children);
  }
  return '';
}

function parseSortableValue(node, numeric) {
  const text = extractText(node).trim();
  if (numeric) {
    const cleaned = text.replace(/[^0-9.-]/g, '');
    const num = parseFloat(cleaned);
    if (!Number.isNaN(num)) return num;
  }
  return text.toLowerCase();
}

/* columns: [{ l: label, n: numeric }]   rows: [{ cells: [...], onClick }] */
export function DataTable({
  columns,
  rows,
  search,
  tools,
  empty = 'Nothing to show yet.',
  pageSize: initialPageSize = 12,
}) {
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [matchCount, setMatchCount] = useState(rows.length);
  const bodyRef = useRef(null);

  const sortedRows =
    sortCol == null
      ? rows
      : rows.slice().sort((a, b) => {
          const va = parseSortableValue(a.cells[sortCol], columns[sortCol]?.n);
          const vb = parseSortableValue(b.cells[sortCol], columns[sortCol]?.n);
          if (va < vb) return sortDir === 'asc' ? -1 : 1;
          if (va > vb) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });

  /* Filter against rendered row text, then apply pagination to matching rows. */
  useLayoutEffect(() => {
    if (!bodyRef.current) return;
    const trs = [...bodyRef.current.rows].filter((r) => !r.dataset.emptyRow);
    const text = query.trim().toLowerCase();
    const matching = [];
    for (const row of trs) {
      const ok = !text || row.textContent.toLowerCase().includes(text);
      if (ok) matching.push(row);
      else row.hidden = true;
    }
    const total = matching.length;
    const effSize = pageSize === 0 ? Math.max(1, total) : pageSize;
    const maxPage = Math.max(0, Math.ceil(total / effSize) - 1);
    const safePage = Math.min(page, maxPage);
    const start = safePage * effSize;
    const end = start + effSize;
    matching.forEach((row, idx) => {
      row.hidden = idx < start || idx >= end;
    });
    if (matchCount !== total) setMatchCount(total);
    if (safePage !== page) setPage(safePage);
  }, [query, pageSize, page, matchCount, rows.length, sortCol, sortDir]);

  const toggleSort = (index) => {
    if (sortCol === index) {
      if (sortDir === 'asc') setSortDir('desc');
      else setSortCol(null);
    } else {
      setSortCol(index);
      setSortDir('asc');
    }
    setPage(0);
  };

  const effSize = pageSize === 0 ? Math.max(1, matchCount) : pageSize;
  const totalPages = Math.max(1, Math.ceil(matchCount / effSize));
  const startItem = matchCount === 0 ? 0 : page * effSize + 1;
  const endItem = Math.min(matchCount, (page + 1) * effSize);

  return (
    <>
      {(search || tools) && (
        <div className="tt">
          {search && (
            <label className="sr">
              <Icon name="search" size={16} />
              <input
                type="search"
                placeholder={search}
                aria-label={search}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
              />
            </label>
          )}
          {tools}
        </div>
      )}
      <div className="scroll">
        <table className="tbl stack">
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={index} className={column.n ? 'n' : undefined}>
                  {column.l ? (
                    <button
                      type="button"
                      className={`th-sort${sortCol === index ? ' on' : ''}`}
                      onClick={() => toggleSort(index)}
                      title={`Sort by ${column.l}`}
                    >
                      <span>{column.l}</span>
                      {sortCol === index && (
                        <span aria-hidden="true">{sortDir === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </button>
                  ) : (
                    ''
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {sortedRows.map((row, index) => (
              <tr
                key={index}
                data-act={row.onClick ? '' : undefined}
                tabIndex={row.onClick ? 0 : undefined}
                onClick={row.onClick}
                onKeyDown={
                  row.onClick &&
                  ((event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    row.onClick();
                  })
                }
              >
                {row.cells.map((cell, i) => (
                  <td key={i} data-l={columns[i].l} className={columns[i].n ? 'n' : undefined}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
            {(!rows.length || matchCount === 0) && (
              <tr data-empty-row="1">
                <td colSpan={columns.length} className="empty">
                  {rows.length ? 'No matching records found.' : empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > initialPageSize && (
        <div className="tfoot">
          <span>
            Showing {startItem}–{endItem} of {matchCount}
          </span>
          <div className="tp">
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(0);
              }}
              className="compact-sel"
            >
              <option value={12}>12 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={0}>All</option>
            </select>
            <button
              type="button"
              className="btn sm gh"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              aria-label="Previous page"
              title="Previous page"
            >
              <Icon name="left" size={16} />
            </button>
            <span>
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              className="btn sm gh"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
              aria-label="Next page"
              title="Next page"
            >
              <Icon name="right" size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
