import { NextResponse } from "next/server";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

interface ValidationError {
  msg?: string;
  [key: string]: unknown;
}

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: "Email, password, and name are required" },
        { status: 400 }
      );
    }

    // Client-side validation
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

    const response = await fetch(`${BACKEND_URL}/users/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password, name }),
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {

      // Format error message for better user experience
      let errorMessage = "Registration failed";

      if (data.detail) {
        if (Array.isArray(data.detail)) {
          // Handle Pydantic validation errors
          const validationErrors = data.detail.map((err: ValidationError) => {
            if (err.msg) {
              // Make password error more user-friendly
              if (err.msg.includes("Password must be at least")) {
                return "Password must be at least 6 characters long";
              }
              return err.msg;
            }
            return String(err);
          });
          errorMessage = validationErrors.join(", ");
        } else if (typeof data.detail === "string") {
          errorMessage = data.detail;
        }
      } else if (data.error) {
        errorMessage = data.error;
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Frontend API: Registration error:", error);
    return error instanceof Error
      ? NextResponse.json({ error: error.message }, { status: 500 })
      : NextResponse.json({ error: "Unknown error occurred" }, { status: 500 });
  }
}
