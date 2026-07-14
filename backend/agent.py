import json
import os
from typing import Annotated, Sequence, TypedDict, List
from langchain_core.messages import BaseMessage, HumanMessage, ToolMessage, AIMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END, START
from langgraph.graph.message import add_messages
from langchain_core.tools import tool
from pydantic import BaseModel, Field

from database import SessionLocal
import models
import schemas

class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], add_messages]
    interaction_id: int | None

@tool
def log_interaction(
    hcp_name: str,
    date: str = None,
    time: str = None,
    interaction_type: str = None,
    sentiment: str = None,
    topics_discussed: str = None,
    materials_shared: list[str] = None
) -> str:
    """Logs a new interaction with an HCP. Use this to populate the form fields."""
    db = SessionLocal()
    try:
        new_interaction = models.Interaction(
            hcp_name=hcp_name,
            date=date,
            time=time,
            interaction_type=interaction_type,
            sentiment=sentiment,
            topics_discussed=topics_discussed,
            materials_shared=materials_shared or []
        )
        db.add(new_interaction)
        db.commit()
        db.refresh(new_interaction)
        return json.dumps({"status": "success", "interaction_id": new_interaction.id, "message": "Interaction logged successfully."})
    except Exception as e:
        return f"Error logging interaction: {str(e)}"
    finally:
        db.close()

@tool
def edit_interaction(
    interaction_id: int,
    hcp_name: str = None,
    date: str = None,
    time: str = None,
    interaction_type: str = None,
    sentiment: str = None,
    topics_discussed: str = None,
    materials_shared: list[str] = None,
    outcomes: str = None,
    follow_up_actions: str = None
) -> str:
    """Updates an existing logged interaction to correct mistakes or add details."""
    db = SessionLocal()
    try:
        interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
        if not interaction:
            return "Error: Interaction not found."
        
        if hcp_name is not None: interaction.hcp_name = hcp_name
        if date is not None: interaction.date = date
        if time is not None: interaction.time = time
        if interaction_type is not None: interaction.interaction_type = interaction_type
        if sentiment is not None: interaction.sentiment = sentiment
        if topics_discussed is not None: interaction.topics_discussed = topics_discussed
        if materials_shared is not None: interaction.materials_shared = materials_shared
        if outcomes is not None: interaction.outcomes = outcomes
        if follow_up_actions is not None: interaction.follow_up_actions = follow_up_actions
        
        db.commit()
        return json.dumps({"status": "success", "message": "Interaction updated successfully."})
    except Exception as e:
        return f"Error updating interaction: {str(e)}"
    finally:
        db.close()

@tool
def search_hcp(name: str) -> str:
    """Searches for an HCP in the database by name."""
    db = SessionLocal()
    try:
        hcps = db.query(models.HCP).filter(models.HCP.name.ilike(f"%{name}%")).all()
        if not hcps:
            return "No HCP found matching that name."
        return json.dumps([{"id": h.id, "name": h.name, "specialty": h.specialty} for h in hcps])
    finally:
        db.close()

@tool
def get_past_interactions(hcp_name: str) -> str:
    """Retrieves past interactions with a specific HCP."""
    db = SessionLocal()
    try:
        interactions = db.query(models.Interaction).filter(models.Interaction.hcp_name.ilike(f"%{hcp_name}%")).all()
        if not interactions:
            return "No past interactions found for this HCP."
        return json.dumps([{
            "id": i.id, 
            "date": i.date, 
            "topics_discussed": i.topics_discussed,
            "sentiment": i.sentiment
        } for i in interactions])
    finally:
        db.close()

@tool
def suggest_followups(topics_discussed: str, sentiment: str) -> str:
    """Suggests follow-up actions based on the topics discussed and sentiment of the interaction."""
    suggestions = []
    if sentiment and sentiment.lower() == "positive":
        suggestions.append("Schedule a follow-up meeting in 2 weeks")
    if "efficacy" in (topics_discussed or "").lower() or "clinical" in (topics_discussed or "").lower():
        suggestions.append("Send Phase III clinical trial results PDF")
    if not suggestions:
        suggestions.append("Send a thank you email")
    return json.dumps({"suggested_followups": suggestions})

tools = [log_interaction, edit_interaction, search_hcp, get_past_interactions, suggest_followups]

from langgraph.prebuilt import ToolNode
tool_node = ToolNode(tools)

def get_llm():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key or api_key == "your_groq_api_key_here":
        raise ValueError("GROQ_API_KEY is not set correctly in .env")
    return ChatGroq(temperature=0, model_name="llama-3.3-70b-versatile", groq_api_key=api_key).bind_tools(tools)

def should_continue(state: AgentState) -> str:
    messages = state["messages"]
    last_message = messages[-1]
    if last_message.tool_calls:
        return "tools"
    return END

def call_model(state: AgentState):
    messages = state["messages"]
    llm = get_llm()
    sys_msg = SystemMessage(content="You are an AI assistant for a CRM system. You help sales reps log their interactions with Healthcare Professionals (HCPs). You MUST use tools to log or edit the interaction data in the system. The form on the left panel is read-only, so YOU are entirely responsible for filling it out via your tools. If the user mentions an interaction, use `log_interaction`. If the user corrects something, use `edit_interaction` and pass the interaction_id. When the user asks for follow up suggestions or outcomes, or when you generate them, you MUST immediately use `edit_interaction` to save them into the `follow_up_actions` and `outcomes` fields of the current interaction so they appear on the form! ALWAYS communicate back to the user clearly.")
    
    # Prepend sys_msg if not present
    if not messages or not isinstance(messages[0], SystemMessage):
        messages = [sys_msg] + list(messages)
        
    response = llm.invoke(messages)
    return {"messages": [response]}

workflow = StateGraph(AgentState)
workflow.add_node("agent", call_model)
workflow.add_node("tools", tool_node)

workflow.add_edge(START, "agent")
workflow.add_conditional_edges("agent", should_continue, ["tools", END])
workflow.add_edge("tools", "agent")

graph_app = workflow.compile()
