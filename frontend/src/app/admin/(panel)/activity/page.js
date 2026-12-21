"use client";

import { useState } from "react";
import { Loadable, Pager, useAdmin } from "@/components/admin/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateTime } from "@/lib/format";

export default function Activity() {
  const [page, setPage] = useState(1);
  const query = useAdmin("activity", { page });
  return (
    <Loadable query={query}>
      {(data) => (
        <>
          <Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>What changed</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.items.map((a) => <TableRow key={a.id}><TableCell>{dateTime(a.createdAt)}</TableCell><TableCell>{a.userName}</TableCell><TableCell className="whitespace-normal">{a.action}</TableCell></TableRow>)}
            </TableBody>
          </Table>
          <Pager data={data} page={page} onChange={setPage} />
        </>
      )}
    </Loadable>
  );
}
