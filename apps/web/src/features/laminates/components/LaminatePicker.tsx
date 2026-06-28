import { useMemo, useState } from 'react';
import type { ApiLaminate } from '@fmos/shared-types';
import { useLaminates } from '../hooks/useLaminates';

export interface LaminatePickerProps {
  value: string | null;
  onChange: (laminate: ApiLaminate | null) => void;
  disabled?: boolean;
  className?: string;
}

export function LaminatePicker({ value, onChange, disabled, className }: LaminatePickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [finish, setFinish] = useState('');

  const queryParams = useMemo(
    () => ({
      search: search || undefined,
      brand: brand || undefined,
      finish: finish || undefined,
      pageSize: 100,
    }),
    [search, brand, finish],
  );

  const { data, isLoading, isError } = useLaminates(queryParams);
  const selected = data?.items.find((item) => item.id === value) ?? null;
  const filters = data?.filters;

  return (
    <div className={className}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {selected ? (
          <>
            <img
              src={selected.primaryImageUrl}
              alt={selected.name}
              className="h-10 w-10 rounded object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-slate-900">{selected.name}</div>
              <div className="truncate text-xs text-slate-500">
                {selected.code} · {selected.brand}
              </div>
            </div>
          </>
        ) : (
          <span className="text-slate-500">Select laminate…</span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h4 className="font-semibold text-slate-900">Laminate catalog</h4>
              <button
                type="button"
                className="text-sm text-slate-500 hover:text-slate-800"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 border-b px-4 py-3 sm:grid-cols-4">
              <input
                type="search"
                placeholder="Search name or code…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded border px-2 py-1.5 text-sm sm:col-span-2"
              />
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="rounded border px-2 py-1.5 text-sm"
              >
                <option value="">All brands</option>
                {filters?.brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className="rounded border px-2 py-1.5 text-sm"
              >
                <option value="">All finishes</option>
                {filters?.finishTypes.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {isLoading && <p className="text-sm text-slate-500">Loading laminates…</p>}
              {isError && (
                <p className="text-sm text-red-600">Failed to load laminate catalog.</p>
              )}
              {!isLoading && data?.items.length === 0 && (
                <p className="text-sm text-slate-500">No laminates match your filters.</p>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {data?.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                    className={`rounded border p-2 text-left transition hover:border-blue-400 ${
                      value === item.id ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200'
                    }`}
                  >
                    <img
                      src={item.primaryImageUrl}
                      alt={item.name}
                      className="mb-2 aspect-square w-full rounded object-cover"
                      loading="lazy"
                    />
                    <div className="truncate text-sm font-medium text-slate-900">{item.name}</div>
                    <div className="truncate text-xs text-slate-500">{item.code}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between border-t px-4 py-3">
              <button
                type="button"
                className="text-sm text-slate-600 hover:text-slate-900"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                Clear selection
              </button>
              <span className="text-xs text-slate-400">{data?.total ?? 0} laminates</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
