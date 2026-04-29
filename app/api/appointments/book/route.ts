import { NextRequest, NextResponse } from "next/server";
import {
  extractBearerToken,
  verifyUserAuth,
  unauthorizedResponse,
  badRequestResponse,
  errorResponse,
} from "@/lib/auth-utils";
import { validateBookAppointment } from "@/lib/validators/appointment.validator";
import { appointmentService } from "@/lib/services/appointment.service";

export async function POST(req: NextRequest) {
  try {
    // Validate input
    const body = await req.json();
    const { slotId, doctorId } = validateBookAppointment(body);

    // Verify authentication
    const token = extractBearerToken(req);
    if (!token) return unauthorizedResponse();

    const { user, error: authError } = await verifyUserAuth(token);
    if (authError || !user) return unauthorizedResponse();

    // Book appointment
    const result = await appointmentService.bookAppointment(user.id, slotId, doctorId);

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error("Error booking appointment:", error);

    if (error.message.includes("required")) {
      return badRequestResponse(error.message);
    }

    if (error.message.includes("Unauthorized")) {
      return unauthorizedResponse();
    }

    if (error.message.includes("not found")) {
      return badRequestResponse(error.message);
    }

    if (error.message.includes("already")) {
      return badRequestResponse(error.message);
    }

    return errorResponse(error.message);
  }
}

