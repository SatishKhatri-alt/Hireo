
  Implementation Plan — Google Form + n8n Resume Collection Pipeline
  
  Problem Statement:
  
  Candidates need a way to submit applications (resume + profile data) without requiring a custom frontend. The solution uses Google Form as the intake UI, with n8n automating
  the flow into the existing backend pipeline.
  
  Requirements:
  
  - Universal Google Form with fields: job_id, name, email, phone, GitHub URL, portfolio URL, LinkedIn URL, cover note, resume upload (PDF)
  - Google Sheet captures all responses
  - One shared Google Drive folder stores all uploaded resumes
  - n8n polls the Sheet, fetches resume from Drive, converts to base64, calls backend
  - On failure: Slack/Discord notification to the company
  - Backend's existing POST /candidates/apply handles everything from there
  
  Architecture:
  
  flowchart LR
      A[Candidate] -->|fills| B[Google Form]
      B -->|response row| C[Google Sheet]
      B -->|resume file| D[Google Drive Folder]
      C -->|trigger: new row| E[n8n Workflow]
      E -->|download file| D
      E -->|POST /candidates/apply| F[Hireo Backend]
      E -->|on failure| G[Slack/Discord Alert]
      F -->|runs| H[AI Scoring Pipeline]
  
  Task Breakdown:
  
  Task 1: Create the Universal Google Form
  
  - Objective: Build a single reusable Google Form that maps to your CandidateApplicationCreate schema
  - Implementation guidance:
    - Create a Google Form with these fields (in order):
      1. Job ID — Short answer, required, help text: "Paste the Job ID from the job posting"
      2. Full Name — Short answer, required
      3. Email — Short answer, required, email validation enabled
      4. Phone — Short answer, optional
      5. GitHub URL — Short answer, optional, help text: "e.g. https://github.com/username (https://github.com/username)"
      6. Portfolio URL — Short answer, optional
      7. LinkedIn URL — Short answer, optional
      8. Cover Note — Paragraph, optional, help text: "Why are you a good fit for this role?"
      9. Resume (PDF) — File upload, required, restrict to PDF only, max 10MB
  
    - Set the form to collect email addresses automatically (Google setting)
    - Link responses to a new Google Sheet (Responses tab → Create Spreadsheet)
    - Confirm the Drive folder where uploads are stored (Settings → File upload destination)
  
  - Test: Submit a test response, verify the row appears in the Sheet and the PDF lands in the Drive folder
  - Demo: A working Google Form link that any candidate can fill, with data flowing to Sheet + Drive
  
  Task 2: Set Up n8n Google Sheets Trigger
  
  - Objective: Create an n8n workflow that triggers on every new row in the response Sheet
  - Implementation guidance:
    - Create a new n8n workflow named "Hireo — Candidate Intake"
    - Add a Google Sheets Trigger node:
      - Connect your Google OAuth credentials
      - Select the response spreadsheet and sheet tab
      - Trigger event: "Row Added"
      - Poll interval: every 1 minute (or your preference)
  
    - Add a Set node after the trigger to rename/map columns to clean variable names:
      - job_id ← Column A (Job ID)
      - name ← Column B (Full Name)
      - email ← Column C (Email)
      - phone ← Column D
      - github_url ← Column E
      - portfolio_url ← Column F
      - linkedin_url ← Column G
      - cover_note ← Column H
      - resume_drive_url ← Column I (the Drive file link)
  
  - Test: Submit a form response, verify n8n triggers and outputs the mapped fields correctly
  - Demo: n8n execution history shows the trigger firing with clean field names
  
  Task 3: Add Resume Download + Base64 Conversion
  
  - Objective: n8n downloads the resume PDF from Google Drive and converts it to base64
  - Implementation guidance:
    - Add a Google Drive node (Download File):
      - Extract the file ID from the Drive URL in the Sheet row (use an Expression: {{ $json.resume_drive_url.match(/[-\w]{25,}/)[0] }})
      - Download as binary
  
    - Add a Code node (or Move Binary Data node) to convert the downloaded binary to base64:
  
      const binaryData = items[0].binary.data;
      const base64 = binaryData.data; // n8n stores binary as base64 internally
      items[0].json.resume_base64 = base64;
      return items;
  
    - Set resume_format = "pdf"
  
  - Test: Verify the base64 string is valid by decoding a sample back to PDF
  - Demo: n8n execution shows the resume_base64 field populated with a valid base64 string
  
  Task 4: POST to Backend API
  
  - Objective: n8n sends the complete payload to POST /candidates/apply
  - Implementation guidance:
    - Add an HTTP Request node:
      - Method: POST
      - URL: http://localhost:8000/candidates/apply (use {{$env.API_BASE_URL}} for production)
      - Body (JSON):
  
        {
          "job_id": "{{ $json.job_id }}",
          "name": "{{ $json.name }}",
          "email": "{{ $json.email }}",
          "phone": "{{ $json.phone }}",
          "resume_base64": "{{ $json.resume_base64 }}",
          "resume_format": "pdf",
          "github_url": "{{ $json.github_url }}",
          "portfolio_url": "{{ $json.portfolio_url }}",
          "linkedin_url": "{{ $json.linkedin_url }}",
          "cover_note": "{{ $json.cover_note }}"
        }
  
      - Headers: Content-Type: application/json
  
    - Enable "Continue on Fail" so the workflow doesn't crash — errors go to the notification branch
  
  - Test: Submit a real form response with a valid job_id from your DB, verify the candidate appears in your system
  - Demo: End-to-end flow — form submission → n8n → backend → candidate scored and visible via GET /candidates/{id}
  
  Task 5: Add Error Handling + Slack/Discord Notification
  
  - Objective: On failure (backend unreachable, invalid job_id, etc.), send an alert
  - Implementation guidance:
    - Add an IF node after the HTTP Request:
      - Condition: {{ $json.statusCode }} is not 201 OR the node errored
  
    - On the failure branch, add a Slack or Discord node:
      - Message template:
  
        ⚠️ Candidate intake failed
        Name: {{ $json.name }}
        Email: {{ $json.email }}
        Job ID: {{ $json.job_id }}
        Error: {{ $json.error || $json.detail }}
  
      - Send to your team's hiring channel
  
    - On the success branch: optionally log or do nothing (the backend handles everything)
  
  - Test: Submit a form with an invalid job_id, verify the Slack/Discord alert fires
  - Demo: Failed submission triggers a notification with candidate details + error reason
  
  Task 6: End-to-End Integration Test
  
  - Objective: Verify the complete pipeline works with a real job posting
  - Implementation guidance:
    - Create a test job via your API (POST /hiring-request)
    - Copy the job_id
    - Fill the Google Form as a candidate (paste job_id, upload a real resume PDF)
    - Watch n8n trigger → download → POST → backend pipeline runs
    - Check candidate score via GET /candidates/{candidate_id}
    - Verify the AI scoring pipeline completed (score, decision, strengths/weaknesses populated)
  
  - Test: Full round-trip with real data
  - Demo: From form submission to scored candidate with AI analysis — no frontend needed, fully automated
  