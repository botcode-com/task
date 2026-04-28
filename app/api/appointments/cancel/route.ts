import { NextRequest, NextResponse } from "next/server";
import {
  extractBearerToken,
  verifyUserAuth,
  unauthorizedResponse,
  badRequestResponse,
  errorResponse,
} from "@/lib/auth-utils";
import { validateCancelAppointment } from "@/lib/validators/appointment.validator";
import { appointmentService } from "@/lib/services/appointment.service";

export async function POST(req: NextRequest) {
  try {
    // Validate input
    const body = await req.json();
    const { appointmentId, action } = validateCancelAppointment(body);

    // Verify authentication
    const token = extractBearerToken(req);
    if (!token) return unauthorizedResponse();

    const { user, error: authError } = await verifyUserAuth(token);
    if (authError || !user) return unauthorizedResponse();

    // Cancel/mark appointment
    const result = await appointmentService.cancelAppointment(user.id, appointmentId, action);

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error("Error updating appointment:", error);

    if (error.message.includes("required")) {
      return badRequestResponse(error.message);
    }

    if (error.message.includes("Unauthorized")) {
      return unauthorizedResponse();
    }

    if (error.message.includes("not found")) {
      return badRequestResponse(error.message);
    }

    if (error.message.includes("Cannot")) {
      return badRequestResponse(error.message);
    }

    return errorResponse(error.message);
  }
}

