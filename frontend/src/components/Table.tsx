import type { ReactNode } from "react";
import { Table as Base, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
    <Base className="block text-start md:table">
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader className="sr-only md:not-sr-only md:table-header-group">
        <TableRow>
          {columns.map((c) => (
            <TableHead key={c.name} scope="col">
              {c.name}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody className="block md:table-row-group">
        {rows.map((row) => (
          <TableRow key={row.id} className="block py-4 md:table-row md:py-0">
            {columns.map((c) => (
              <TableCell
                key={c.name}
                className="flex items-center justify-between gap-4 py-1 pe-0 md:table-cell md:py-3 md:pe-4 md:last:pe-0"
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
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Base>
  );
}
