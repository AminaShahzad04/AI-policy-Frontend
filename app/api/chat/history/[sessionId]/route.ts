import { type NextRequest, NextResponse } from "next/server"

const PYTHON_API_BASE = process.env.PYTHON_API_BASE || "http://localhost:8000"

export async function GET(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    const response = await fetch(`${PYTHON_API_BASE}/api/chat/history/${params.sessionId}`, {
      method: "GET",
      headers: {
        // Forward auth headers if present
        ...(request.headers.get("authorization") && {
          Authorization: request.headers.get("authorization")!,
        }),
      },
    })

    if (!response.ok) {
      throw new Error(`Python API error: ${response.status}`)
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Chat history API error:", error)
    return NextResponse.json({ error: "Failed to fetch chat history" }, { status: 500 })
  }
}
