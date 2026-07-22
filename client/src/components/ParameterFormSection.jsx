import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import api from '../api';
import { evaluateParam, STATUS_ORDER, STATUS_STYLES } from '../utils/paramEval';

const PRIORITY_IDS = [
  'core-tm',
  'core-dm',
  'core-adm',
  'core-totalGoal',
  'core-sessionsDone'
];

const CORE_PARAMS = [
  { _id: 'core-tm', name: 'TM Status', category: 'Core', isCore: true, type: 'select', options: ['yes', 'no', 'in progress'], hasName: true, label: 'TM' },
  { _id: 'core-dm', name: 'DM Status', category: 'Core', isCore: true, type: 'select', options: ['yes', 'no', 'in progress'], hasName: true, label: 'DM' },
  { _id: 'core-adm', name: 'ADM Status', category: 'Core', isCore: true, type: 'select', options: ['yes', 'no', 'in progress'], hasName: true, label: 'ADM' },
  { _id: 'core-tac', name: 'TAC Present', category: 'Core', isCore: true, type: 'select', options: ['yes', 'no'], hasName: true, label: 'TAC' },
  { _id: 'core-members', name: 'Members Present', category: 'Core', isCore: true, type: 'number', label: 'Members Present' },
  { _id: 'core-totalMembers', name: 'Total Team Members', category: 'Core', isCore: true, type: 'number', label: 'Total Team Members' },
  { _id: 'core-totalGoal', name: 'Total Goal', category: 'Core', isCore: true, type: 'number', label: 'Total Goal' },
  { _id: 'core-sessionsDone', name: 'Sessions Done', category: 'Core', isCore: true, type: 'number', label: 'Sessions Done' },
  { _id: 'core-cfm', name: 'Center Feedback Meetings', category: 'Core', isCore: true, type: 'number', label: 'Center Feedback Meetings' },
];

const getStatus = (param, valueObj) => {
  if (param.isCore) {
    if (param.type === 'select') {
      const coreVal = valueObj?.status || 'no';
      if (coreVal === 'yes') return 'green';
      if (coreVal === 'in progress') return 'yellow';
      return 'red';
    }
    const val = valueObj?.value;
    return (val !== '' && val !== null && val !== undefined) ? 'green' : 'empty';
  }
  return evaluateParam(param, valueObj);
};

/* ── Single parameter card ─────────────────────────────────────── */
function ParamCard({
  param,
  valueObj,
  onChange,
  memberNames = [],
  setMemberNames,
  totalMemberNames = [],
  setTotalMemberNames
}) {
  const status = getStatus(param, valueObj);
  const value = valueObj?.value ?? '';
  const s = STATUS_STYLES[status];

  const handleStatusChange = (e) => {
    onChange({ value, status: e.target.value });
  };

  const handleValueChange = (val) => {
    onChange({ value: val, status: valueObj?.status || 'no' });
  };

  const handleMembersCountChange = (count) => {
    const n = Math.max(0, Number(count));
    const names = [...memberNames];
    while (names.length < n) names.push('');
    const sliced = names.slice(0, n);
    setMemberNames(sliced);
    onChange({ value: count, status: count !== '' ? 'green' : 'empty' });
  };

  const handleMemberNameChange = (idx, nameVal) => {
    const names = [...memberNames];
    names[idx] = nameVal;
    setMemberNames(names);
  };

  const handleTotalMembersCountChange = (count) => {
    const n = Math.max(0, Number(count));
    const names = [...totalMemberNames];
    while (names.length < n) names.push('');
    const sliced = names.slice(0, n);
    setTotalMemberNames(sliced);
    onChange({ value: count, status: count !== '' ? 'green' : 'empty' });
  };

  const handleTotalMemberNameChange = (idx, nameVal) => {
    const names = [...totalMemberNames];
    names[idx] = nameVal;
    setTotalMemberNames(names);
  };

  return (
    <div className={`rounded-xl border p-3 transition-all duration-300 ${s.bg} ${s.border}`}>
      <div className="flex items-start gap-2">
        {/* Status dot */}
        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 transition-colors duration-300 ${s.dot}`} />
        <div className="flex-1 min-w-0">
          {/* Label row */}
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-surface-800 leading-tight">{param.name}</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${s.badge}`}>
              {s.label}
            </span>
          </div>
          {/* Category */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] text-surface-400 italic">{param.category}</span>
            {param.hint && (
              <span className="text-[10px] text-surface-400" title={param.hint}>ℹ</span>
            )}
          </div>
          
          <div className="flex gap-2 items-start">
            {param.isCore ? (
              <div className="flex-1 flex flex-col gap-2">
                {param.type === 'select' ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={valueObj?.status || 'no'}
                      onChange={handleStatusChange}
                      className="flex-1 border border-surface-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                    >
                      {param.options.map(opt => (
                        <option key={opt} value={opt}>
                          {opt === 'yes' ? 'Yes' : opt === 'no' ? 'No' : 'In Progress'}
                        </option>
                      ))}
                    </select>
                    {param.hasName && (valueObj?.status || 'no') === 'yes' && (
                      <input
                        type="text"
                        value={value}
                        onChange={e => handleValueChange(e.target.value)}
                        placeholder={`Enter name`}
                        className="flex-1 border border-surface-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                        required
                      />
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <input
                      type="number"
                      min={param._id.includes('members') || param._id.includes('Members') ? 1 : 0}
                      value={value}
                      onChange={e => {
                        if (param._id === 'core-members') {
                          handleMembersCountChange(e.target.value);
                        } else if (param._id === 'core-totalMembers') {
                          handleTotalMembersCountChange(e.target.value);
                        } else {
                          onChange({ value: e.target.value, status: e.target.value !== '' ? 'green' : 'empty' });
                        }
                      }}
                      placeholder={`Enter count`}
                      className="w-full border border-surface-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                      required
                    />

                    {/* Member names list */}
                    {param._id === 'core-members' && Number(value) > 0 && (
                      <div className="flex flex-col gap-1.5 mt-1 border-t border-surface-200/60 pt-2">
                        <p className="text-[10px] font-semibold text-green-700">Present Member Names</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Array.from({ length: Number(value) }).map((_, i) => (
                            <input
                              key={i}
                              type="text"
                              placeholder={`Present Member ${i + 1}`}
                              value={memberNames?.[i] || ''}
                              onChange={e => handleMemberNameChange(i, e.target.value)}
                              className="border border-surface-200 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                              required
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {param._id === 'core-totalMembers' && Number(value) > 0 && (
                      <div className="flex flex-col gap-1.5 mt-1 border-t border-surface-200/60 pt-2">
                        <p className="text-[10px] font-semibold text-surface-700">All Team Member Names</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Array.from({ length: Number(value) }).map((_, i) => (
                            <input
                              key={i}
                              type="text"
                              placeholder={`Team Member ${i + 1}`}
                              value={totalMemberNames?.[i] || ''}
                              onChange={e => handleTotalMemberNameChange(i, e.target.value)}
                              className="border border-surface-200 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                              required
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex-1">
                  <textarea
                    value={value ?? ''}
                    onChange={e => onChange({ value: e.target.value, status })}
                    placeholder="Enter value…"
                    rows={2}
                    className="w-full border border-surface-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white resize-none"
                  />
                </div>
                <div className="w-32 flex-shrink-0">
                  <select 
                    value={status} 
                    onChange={handleStatusChange}
                    className="w-full border border-surface-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                  >
                    <option value="empty">Empty</option>
                    <option value="green">Done (Green)</option>
                    <option value="yellow">Partial (Yellow)</option>
                    <option value="red">Attention (Red)</option>
                  </select>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Main section ──────────────────────────────────────────────── */
export default function ParameterFormSection({
  values = {},
  onChange,
  team,
  memberNames,
  setMemberNames,
  totalMemberNames,
  setTotalMemberNames
}) {
  const [params, setParams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('All');
  const [errorMsg, setErrorMsg] = useState('');
  
  const initialValuesRef = useRef(values);

  useEffect(() => {
    api.get('/api/parameters?enabled=true')
      .then(({ data }) => setParams(data))
      .catch(err => {
        console.error(err);
        setErrorMsg(err.message || String(err));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = useCallback((id, val) => {
    onChange(id, val);
  }, [onChange]);

  const activeParams = useMemo(() => {
    const dbParams = params.filter(p => {
      if (team && team.pausedParameters && team.pausedParameters.some(id => String(id) === String(p._id))) {
        return false;
      }
      const isGlobal = (!p.teams || p.teams.length === 0) && (!p.domains || p.domains.length === 0);
      if (isGlobal) return true;
      if (team && p.teams && p.teams.includes(team._id)) return true;
      if (team && team.domain && p.domains && p.domains.includes(team.domain)) return true;
      return false;
    });
    return [...CORE_PARAMS, ...dbParams];
  }, [params, team]);

  const categories = useMemo(() => {
    const cats = [...new Set(activeParams.map(p => p.category).filter(Boolean))].sort();
    return ['All', ...cats];
  }, [activeParams]);

  const sorted = useMemo(() => {
    let list = [...activeParams];
    if (filterCategory !== 'All') {
      list = list.filter(p => p.category === filterCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    if (filterStatus !== 'all') {
      list = list.filter(p => getStatus(p, values[p._id]) === filterStatus);
    }
    return list.sort((a, b) => {
      const valA = initialValuesRef.current[a._id];
      const valB = initialValuesRef.current[b._id];
      const sa = STATUS_ORDER[getStatus(a, valA)];
      const sb = STATUS_ORDER[getStatus(b, valB)];
      
      if (sa !== sb) return sa - sb;

      // If they have the same status and it is empty, place priority parameters first
      const statusStr = getStatus(a, valA);
      if (statusStr === 'empty') {
        const idxA = PRIORITY_IDS.indexOf(a._id);
        const idxB = PRIORITY_IDS.indexOf(b._id);
        if (idxA !== -1 && idxB === -1) return -1;
        if (idxA === -1 && idxB !== -1) return 1;
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      }

      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [activeParams, values, search, filterStatus, filterCategory]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-4 text-xs text-surface-400">
        <div className="w-4 h-4 border-2 border-surface-200 border-t-surface-600 rounded-full animate-spin" />
        Loading parameters…
      </div>
    );
  }

  const counts = activeParams.reduce((acc, p) => {
    acc[getStatus(p, values[p._id])]++;
    return acc;
  }, { empty: 0, red: 0, yellow: 0, green: 0 });
  const greenPct = Math.round((counts.green / activeParams.length) * 100);

  return (
    <div className="flex flex-col gap-3">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-surface-800">Meeting Parameters</h3>
          <p className="text-[10px] text-surface-500 mt-0.5">Fill all fields — done items move to the bottom automatically</p>
        </div>
        <div className="text-right">
          <div className="text-xs font-bold text-surface-700">{counts.green}/{activeParams.length}</div>
          <div className="text-[10px] text-surface-400">completed</div>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 bg-surface-200 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${greenPct}%`,
              background: greenPct === 100
                ? '#22c55e'
                : `linear-gradient(90deg, #ef4444 0%, #f59e0b ${greenPct}%, #22c55e ${greenPct}%)`,
            }}
          />
        </div>
        <span className="text-xs font-semibold text-surface-600">{greenPct}%</span>
      </div>

      {/* ── Status chips ── */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'all',    label: `All (${activeParams.length})`,      cls: 'bg-surface-100 text-surface-600' },
          { key: 'empty',  label: `Empty (${counts.empty})`,     cls: 'bg-gray-100 text-gray-600' },
          { key: 'red',    label: `Attention (${counts.red})`,   cls: 'bg-red-100 text-red-600' },
          { key: 'yellow', label: `Partial (${counts.yellow})`,  cls: 'bg-amber-100 text-amber-600' },
          { key: 'green',  label: `Done (${counts.green})`,      cls: 'bg-green-100 text-green-600' },
        ].map(({ key, label, cls }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterStatus(key)}
            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border transition-all ${
              filterStatus === key ? `${cls} border-current` : 'bg-white border-surface-200 text-surface-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Search + Category filter ── */}
      <div className="flex gap-2">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search parameters…"
          className="flex-1 border border-surface-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400"
        />
        <select
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className="border border-surface-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white min-w-[110px] max-w-[140px]"
          title="Filter by category"
        >
          {categories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* ── Param cards ── */}
      <div className="flex flex-col gap-2">
        {sorted.length === 0 ? (
          <p className="text-xs text-surface-400 text-center py-4">No parameters match your filter.</p>
        ) : (
          sorted.map(p => (
            <ParamCard
              key={p._id}
              param={p}
              valueObj={values[p._id]}
              onChange={val => handleChange(p._id, val)}
              memberNames={memberNames}
              setMemberNames={setMemberNames}
              totalMemberNames={totalMemberNames}
              setTotalMemberNames={setTotalMemberNames}
            />
          ))
        )}
      </div>
    </div>
  );
}
