"use client";

import { ListFooter, Loadable, useAdminList } from "@/components/admin/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateTime } from "@/lib/format";

export default function Activity() {
  const query = useAdminList("activity");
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
          <ListFooter query={query} />
        </>
      )}
    </Loadable>
  );
}
