import type { ReactNode } from "react";

// action: the cell is a button, which needs no label beside it on a phone.
export type Column<T> = { name: string; cell: (row: T) => ReactNode; action?: boolean };

// A table on a laptop. On a phone each row becomes a block with its labels.
export default function Table<T extends { id: number | string }>({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
}) {
  return (
    <table className="block w-full text-start md:table">
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr className="border-b-2 border-navy">
          {columns.map((c) => (
            <th key={c.name} scope="col" className="py-2 pe-4 text-start font-normal text-mute last:pe-0">
              {c.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {rows.map((row) => (
          <tr key={row.id} className="block border-b border-line py-4 md:table-row md:py-0">
            {columns.map((c) => (
              <td
                key={c.name}
                className="flex items-center justify-between gap-4 py-1 md:table-cell md:py-3 md:pe-4 md:last:pe-0"
              >
                {!c.action && (
                  <span aria-hidden className="shrink-0 text-mute md:hidden">
                    {c.name}
                  </span>
                )}
                <span
                  className={`min-w-0 wrap-break-word md:text-start ${c.action ? "grid flex-1 md:inline" : "text-end"}`}
                >
                  {c.cell(row)}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
