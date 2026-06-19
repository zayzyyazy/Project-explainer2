import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const bookings = await prisma.booking.findMany({ take: 20, orderBy: { startAt: "desc" } });
  return NextResponse.json(bookings);
}

export async function POST(req: Request) {
  const body = await req.json();
  const booking = await prisma.booking.create({ data: body });
  return NextResponse.json(booking, { status: 201 });
}
