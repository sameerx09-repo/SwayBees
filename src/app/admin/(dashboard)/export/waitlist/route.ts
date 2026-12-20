import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";
import { buildCsv, csvResponse } from "@/lib/csv";

/**
 * Waitlist signups from the public report card tool, oldest first. The
 * waitlist link is emailed manually for now, so this is the sheet to send
 * from. Biggest accounts are easy to spot via the Followers column.
 */

// Emails/handles are typed by the public. A cell starting with = + - @ would run
// as a formula when an admin opens the CSV in Excel/Sheets, so neutralise it.
function safe(value: string | null): string {
  if (!value) return "";
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) return new Response("Not signed in.", { status: 401 });

  const entries = await db.waitlistEntry.findMany({ orderBy: { createdAt: "asc" } });

  const headers = [
    "Email",
    "Instagram Handle",
    "Instagram Profile",
    "Instagram ID",
    "Followers",
    "Referred By",
    "Source",
    "Signed Up (UTC)",
  ];
  const rows = entries.map(e => [
    safe(e.email),
    safe(e.instagramHandle),
    e.instagramHandle ? `https://www.instagram.com/${e.instagramHandle}/` : "",
    e.instagramUserId ?? "",
    e.followers ?? "",
    safe(e.referredBy),
    e.source,
    e.createdAt.toISOString().replace("T", " ").slice(0, 19),
  ]);

  const date = new Date().toISOString().slice(0, 10);
  return csvResponse(buildCsv(headers, rows), `swaybees-waitlist-${date}.csv`);
}
