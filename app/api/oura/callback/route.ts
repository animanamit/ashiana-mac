import { NextRequest, NextResponse } from "next/server";
import type { OuraTokenResponse } from "@/lib/oura-types";

const OURA_TOKEN_URL = "https://api.ouraring.com/oauth/token";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  // Determine base URL from request (same logic as auth route)
  const host = request.headers.get("host") || "localhost:3000";
  const protocol = host.includes("localhost") ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;

  // Handle user denying access
  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/sleep?error=${encodeURIComponent(error)}`
    );
  }

  // Validate required parameters
  if (!code) {
    return NextResponse.redirect(
      `${baseUrl}/sleep?error=${encodeURIComponent("No authorization code received")}`
    );
  }

  // Verify state parameter
  const storedState = request.cookies.get("oura_oauth_state")?.value;
  if (!state || state !== storedState) {
    return NextResponse.redirect(
      `${baseUrl}/sleep?error=${encodeURIComponent("Invalid state parameter")}`
    );
  }

  const clientId = process.env.OURA_CLIENT_ID;
  const clientSecret = process.env.OURA_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      `${baseUrl}/sleep?error=${encodeURIComponent("Oura credentials not configured")}`
    );
  }

  const redirectUri = `${baseUrl}/api/oura/callback`;

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch(OURA_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Token exchange failed:", errorText);
      return NextResponse.redirect(
        `${baseUrl}/sleep?error=${encodeURIComponent("Failed to exchange authorization code")}`
      );
    }

    const tokenData: OuraTokenResponse = await tokenResponse.json();

    // Create response with access token stored in HTTP-only cookie
    const response = NextResponse.redirect(`${baseUrl}/sleep`);

    // Store access token in secure HTTP-only cookie
    response.cookies.set("oura_access_token", tokenData.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: tokenData.expires_in, // Use the expiry from Oura
      path: "/",
    });

    // Clear the state cookie
    response.cookies.delete("oura_oauth_state");

    return response;
  } catch (error) {
    console.error("OAuth callback error:", error);
    return NextResponse.redirect(
      `${baseUrl}/sleep?error=${encodeURIComponent("OAuth authentication failed")}`
    );
  }
}

