# AI-First CRM HCP Module - Log Interaction Screen

This repository contains the solution for the AI-First CRM HCP Module technical assignment. It is a full-stack application built to empower life science field representatives with an AI-first workflow. The application features a split-screen layout where the CRM form is strictly read-only and is entirely controlled via natural language using a LangGraph-powered AI assistant.

## Features & Architecture

* **Frontend:** Built with React, Vite, Redux Toolkit, and TailwindCSS, utilizing the Google Inter font.
* **Backend:** Built with Python, FastAPI, and SQLAlchemy.
* **Database:** PostgreSQL.
* **AI Framework:** LangGraph and LangChain.
* **LLM:** Powered by Groq's `llama-3.3-70b-versatile` (as `gemma2-9b-it` was decommissioned).

## The 5 LangGraph Tools

The AI assistant utilizes exactly 5 LangGraph tools to intelligently manage the CRM database:

1. **`search_hcp` (Custom):** Searches the database by HCP name or specialty to verify their existence.
2. **`get_past_interactions` (Custom):** Retrieves historical context and past meetings for a specific HCP.
3. **`log_interaction` (Mandatory):** Parses natural language to extract entities (time, topics, sentiment, materials) and saves a new interaction record to the database, instantly updating the read-only form.
4. **`suggest_followups` (Custom):** An NBA (Next Best Action) engine that analyzes the discussion and sentiment to generate strategic follow-up actions (e.g., sending a clinical trial PDF).
5. **`edit_interaction` (Mandatory):** Allows the AI to modify specific fields of a logged interaction based on user corrections, without overriding the rest of the data.

## How to Run the Application

### 1. Database Setup
1. Ensure Docker is installed and running.
2. Start the PostgreSQL database:
   ```bash
   docker-compose up -d
   ```

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   source venv/Scripts/activate  # On Windows
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set up your `.env` file in the root directory (based on `.env.example`), ensuring you add your Groq API key:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   DATABASE_URL=postgresql://postgres:Anand%402003@localhost:5432/crm_db
   ```
5. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```

### 3. Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.
