Build a Next.js + React + Tailwind “Policy Query Assistant” UI with the following requirements. The UI must be production-ready, accessible, and mobile-responsive.

1) Top-level Goals

A chat-style interface where a user enters a policy question.

The app sends the question to POST /chat/ask with a session_id, receives an answer, and displays:

the Answer (main text),

the Highlighted policy snippet the answer referenced (clickable),

on click/tap of that snippet, open the full PDF and highlight that snippet inside the PDF viewer.

Under each assistant answer, show a 1–5 star rating and a feedback text box; submit to POST /chat/feedback.

Persist and restore sessions via session_id using GET /chat/sessions and GET /chat/history/{session_id}.

Use all of the provided endpoints (documents list, document detail, delete, chat ask, sessions list, session history, feedback).

2) API Endpoints (use all)

GET /documents/ — list user documents; build a filename → id map for resolving sources by filename.

GET /documents/{document_id} — fetch specific document metadata (show title/filename in viewer header).

DELETE /documents/{document_id} — allow deleting a doc from the documents panel; refresh the list.

POST /chat/ask — send { question, session_id }, receive answer with sources[], session_id, and optional metadata.

GET /chat/sessions — list prior sessions (show in a left sidebar).

GET /chat/history/{session_id} — load full chat history on session selection.

POST /chat/feedback — send feedback for a specific assistant message.

Note: To render the full PDF, attempt to load from /documents/{document_id}/download in the PDF viewer. If that route is not available, show a friendly message that the binary endpoint is missing and fall back to showing the snippet + metadata. (Still keep the viewer shell for future wiring.)

3) Data Contracts (assume/normalize)

/chat/ask (request):

{ "question": "string", "session_id": "string" }


/chat/ask (response):

{
  "answer": "string",
  "metadata": {
    "collection": "string",
    "model": "string",
    "top_k": 5,
    "confidence": 0.0,              // 0..1 (preferred) OR 0..100
    "classification": "positive"     // "positive" | "negative" | "neutral"
  },
  "session_id": "string",
  "sources": [
    {
      "content": "string",           // snippet text
      "metadata": {
        "document": "filename.pdf",  // filename
        "page": 1                    // (optional but preferred)
      }
    }
  ]
}


If metadata.confidence is missing, assume 0.6.

If metadata.classification is missing, assume "neutral".

/chat/history/{session_id} (response): use as documented.

/chat/sessions (response): use as documented.

/documents/ and /documents/{id}: use as documented.

/chat/feedback (request):

{ "session_id": "string", "message_id": number, "rating": 1, "comment": "string" }


Backend doc says 1–3. Our UI is 1–5 stars:

Map UI → API: 1–2 → 1, 3 → 2, 4–5 → 3.

Show a tooltip that explains the mapping.

4) App Structure

Left Sidebar (collapsible on mobile):

Sessions:

Fetch GET /chat/sessions on load.

Show list with: preview of first user message, message count, updated_at.

Clicking a session calls GET /chat/history/{session_id} and replaces the main chat with its transcript.

Documents:

Fetch GET /documents/ on load and whenever a document is deleted.

Show title/filename and status (processed/processing_status).

Each row has a Delete button → DELETE /documents/{document_id} then refresh list.

Main Area:

Header: “Policy Query Assistant”.

Chat timeline:

User messages right-aligned; assistant messages left-aligned.

Assistant message card contains:

Answer text in a confidence-based color background (see §6).

Source snippet block showing the snippet text and the resolved document (filename) & page.

This block is clickable → opens PDF viewer modal and highlights the snippet.

Feedback: a 1–5 star rating widget + textarea + Submit button (see §7).

Bottom Composer:

Text input (placeholder: “Ask about policies…”).

Submit button.

On submit:

Ensure we have a session_id:

If not in state, try localStorage.

If still missing, create a UUID client-side and persist to localStorage.

POST to /chat/ask.

Render assistant message using the response, including colors, snippet + link to PDF viewer.

If response includes a different session_id, update state + localStorage to that one.

5) Resolving Source → Document ID

From /chat/ask we get sources[].metadata.document (filename) and optional page, and sources[].content (snippet).

Use GET /documents/ to build a Map<filename, document_id>.

When rendering a source:

Resolve document_id = filenameToId[filename].

If not found, refetch GET /documents/ once; if still not found, mark as Unresolved but keep the snippet visible.

6) Confidence-based Color Logic (Answer bubble)

Goal: background color hue by classification, and opacity/intensity by confidence.

Classification → Base color:

"positive" → green

"negative" → red

"neutral" → amber

Confidence normalization:

If confidence is 0..1, use as is. If 0..100, divide by 100.

Clamp to [0.05, 0.95] so it’s always legible.

Tailwind implementation:

Compute inline style via HSL:

green: hsl(142, 76%, L%)

red: hsl(0, 84%, L%)

amber: hsl(38, 92%, L%)

Let L (lightness) decrease with confidence (higher confidence = darker background):

L = 95 - (confidence * 50) →

0.90 ⇒ L ≈ 50 (dark, saturated)

0.25 ⇒ L ≈ 82.5 (light/pastel)

Examples:

90% positive → dark green background.

25% negative → light red background.

Also set a border using a darker shade of the same hue to improve contrast.

7) Feedback (1–5 stars + comment)

Below each assistant message:

Star rating (hover + select), 1..5.

Textarea for comments (optional).

Submit button posts to /chat/feedback:

session_id: current session

message_id: the local numeric ID for the assistant message (ensure it’s a number; if using a string, parseInt safely).

rating: map 1–5 to 1–3 per mapping above.

comment: textarea value (allow empty string).

Disable the Submit button while posting and after success (to prevent duplicates).

Show success toast “Feedback recorded” or error toast.

8) PDF Viewer with Highlight

When a source snippet block is clicked:

Resolve document_id by filename (see §5).

Fetch metadata via GET /documents/{document_id} to display document title/filename in the modal header.

Open a modal (full-screen on mobile, centered dialog on desktop) that hosts a PDF.js viewer.

Load the PDF from GET /documents/{document_id}/download (if unavailable, display a fallback message).

Highlighting:

Prefer using sources[].content as the exact text to find.

If the response also provided page, jump to that page first to speed up search.

Run a text search in the PDF text layer for the snippet; highlight all matches; auto-scroll to the first match.

If no exact match (e.g., hyphenation/line breaks), do a fuzzy search: collapse whitespace/newlines and compare lowercased strings.

Provide controls: page nav, zoom in/out, “jump to highlight”, and “open in new tab”.

9) State & Persistence

session_id:

Stored in React state and in localStorage (policy_session_id).

On app load:

If URL query has session_id, use that and overwrite localStorage.

Else load from localStorage or create a new UUID.

Messages:

On session change, call GET /chat/history/{session_id} and render the transcript (user/assistant/error types).

Documents cache:

Cache results of GET /documents/ in memory.

Refresh after any DELETE /documents/{id}.

10) Error Handling & Empty States

/chat/ask failure: show an assistant “error” bubble with a red border and the error message.

/documents/ failures: show a non-blocking banner in the sidebar (“Could not load documents”).

/chat/history failures: show a toast, keep current messages.

PDF download missing: show an inline callout in the modal: “PDF download route unavailable; showing snippet instead.”

Skeletons/Loaders: show spinners for initial loads and while waiting on answers.

11) Accessibility

Use semantic roles for dialog, list, buttons.

Keyboard navigation:

ESC closes the PDF modal.

Tab order through stars, textarea, and submit.

Enter submits feedback when textarea not focused.

Provide ARIA labels on icons and tooltips.

12) Visual/UX Details (Tailwind)

Clean, modern cards with rounded-2xl, shadow, adequate padding.

User bubble: blue tinted; Assistant bubble: confidence-tinted per §6.

Source snippet block:

Left border in the same hue as the answer (green/red/amber).

Shows filename and page if available.

“View full policy” affordance.

Stars: large enough for touch, hover fill on desktop.

Toasts for success/error.

13) Components (suggested)

<SidebarSessions /> — calls GET /chat/sessions.

<SidebarDocuments /> — calls GET /documents/, supports delete via DELETE /documents/{id}.

<ChatTimeline /> — renders messages.

<Composer /> — input + send; posts /chat/ask.

<AssistantCard /> — answer bubble, source snippet, feedback form.

<FeedbackForm /> — 1–5 stars + textarea + POST /chat/feedback (with 1–3 mapping).

<PdfViewerModal /> — loads /documents/{id}/download via PDF.js, highlights snippet, nav controls.

14) Message Model (frontend)
type MessageType = "user" | "assistant" | "error";

type SourceRef = {
  filename: string;      // from sources[].metadata.document
  page?: number;         // from sources[].metadata.page
  snippet?: string;      // from sources[].content
  documentId?: number;   // resolved via /documents/
};

type AssistantMeta = {
  confidence: number;        // normalized 0..1
  classification: "positive" | "negative" | "neutral";
};

type ChatMessage = {
  id: number;                // numeric for feedback API
  type: MessageType;
  content: string;
  createdAt: string;
  meta?: AssistantMeta;
  source?: SourceRef;
};

15) Color Helper (pseudo-code)
function to01(conf?: number) {
  if (conf == null) return 0.6;
  return conf > 1 ? Math.min(1, Math.max(0, conf / 100)) : Math.min(1, Math.max(0, conf));
}

function answerStyles(classification: "positive"|"negative"|"neutral", confidence?: number) {
  const c = to01(confidence);
  const L = 95 - (c * 50); // 95..45
  const hues = { positive: 142, negative: 0, neutral: 38 };
  const h = hues[classification] ?? 38;
  const bg = `hsl(${h}, 80%, ${L}%)`;
  const border = `hsl(${h}, 80%, ${Math.max(30, L - 10)}%)`;
  return { backgroundColor: bg, borderColor: border };
}

16) Feedback Mapping (UI 1–5 → API 1–3)

UI shows 5 stars with labels:

1: “Very poor”

2: “Poor”

3: “Okay”

4: “Good”

5: “Excellent”

Map to backend:

1–2 ⇒ 1

3 ⇒ 2

4–5 ⇒ 3

Show helper text: “We store 1–3 internally.”

17) Load Flow Summary

On mount:

Read or create session_id (URL > localStorage > UUID).

GET /chat/sessions → sidebar.

GET /chat/history/{session_id} → timeline.

GET /documents/ → cache map filename→id.

On ask:

POST /chat/ask with { question, session_id }.

Render assistant message:

Use metadata.confidence (normalize) + metadata.classification.

Create a source from sources[0] (if any).

Resolve documentId via filename; if missing, try a refresh of /documents/.

On snippet click:

GET /documents/{document_id} → show title/filename in modal.

Open PDF viewer → try /documents/{document_id}/download.

Highlight snippet and scroll into view.

On feedback submit:

POST /chat/feedback.

18) Edge Cases

No sources → show answer only; show “No source provided”.

Multiple sources → show the first prominently; list others as collapsible links.

Snippet not found in PDF → show “Couldn’t locate text; PDFs may reflow.” and keep viewer open.

Session history empty → show “Ask your first question”.

Deleting a document currently referenced by a message → keep message but mark source as “document removed”.

19) Acceptance Criteria

All endpoints are called as described.

Session persists across refresh and is switchable via sidebar.

Answer colors visibly change with confidence/polarity.

Snippet click opens PDF modal and attempts highlight.

Feedback submits and disables appropriately; mapping is correct.

Documents pane lists and deletes docs; refreshes after deletion.

Fully responsive, keyboard accessible, and with helpful toasts.
