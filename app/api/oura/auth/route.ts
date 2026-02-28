import { NextRequest, NextResponse } from "next/server";

const OURA_AUTHORIZE_URL = "https://cloud.ouraring.com/oauth/authorize";

export async function GET(request: NextRequest) {
  const clientId = process.env.OURA_CLIENT_ID;

  if (!clientId) {
    return NextResponse.json(
      { error: "OURA_CLIENT_ID not configured" },
      { status: 500 }
    );
  }

  // Determine base URL from request
  const host = request.headers.get("host") || "localhost:3000";
  const protocol = host.includes("localhost") ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;
  const redirectUri = `${baseUrl}/api/oura/callback`;

  // Request all valid scopes for health tracking
  // See: https://cloud.ouraring.com/docs/authentication#oauth2-scopes
  const scopes = [
    "email",
    "personal",
    "daily",
    "heartrate",
    "workout",
    "tag",
    "session",
    "spo2",
  ].join(" ");

  // Generate a simple state parameter for CSRF protection
  const state = crypto.randomUUID();

  // Build the authorization URL
  const authUrl = new URL(OURA_AUTHORIZE_URL);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", scopes);
  authUrl.searchParams.set("state", state);

  // Create response with state cookie for verification
  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set("oura_oauth_state", state, {
    httpOnly: true,
    secure: protocol === "https",
    sameSite: "lax",
    maxAge: 60 * 10, // 10 minutes
    path: "/",
  });

  return response;
}

