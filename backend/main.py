from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from langchain_core.messages import HumanMessage, AIMessage

from database import get_db, engine, Base
import models
import schemas
from agent import graph_app

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI-First CRM HCP API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class HistoryMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: List[HistoryMessage] = []
    interaction_id: int | None = None

@app.post("/chat")
def chat_endpoint(request: ChatRequest, db: Session = Depends(get_db)):
    messages = []
    for m in request.history:
        if m.role == 'user':
            messages.append(HumanMessage(content=m.content))
        else:
            messages.append(AIMessage(content=m.content))
            
    content = request.message
    if request.interaction_id:
        content = f"[System Context: The current interaction ID being viewed is {request.interaction_id}]\n{content}"
    
    messages.append(HumanMessage(content=content))
    inputs = {"messages": messages}
    
    try:
        result = graph_app.invoke(inputs, config={"recursion_limit": 50})
        messages = result.get("messages", [])
        ai_response = ""
        for m in reversed(messages):
            if isinstance(m, AIMessage) and m.content:
                ai_response = m.content
                break
        
        # After chat, if any tools modified DB, we might want to return latest interaction state
        # But we'll rely on frontend to fetch the latest interaction if it changed
        return {"response": ai_response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/interactions", response_model=List[schemas.Interaction])
def get_interactions(db: Session = Depends(get_db)):
    return db.query(models.Interaction).all()

@app.get("/interactions/{interaction_id}", response_model=schemas.Interaction)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction

@app.get("/hcps", response_model=List[schemas.HCP])
def get_hcps(db: Session = Depends(get_db)):
    return db.query(models.HCP).all()

@app.post("/hcps", response_model=schemas.HCP)
def create_hcp(hcp: schemas.HCPCreate, db: Session = Depends(get_db)):
    db_hcp = models.HCP(name=hcp.name, specialty=hcp.specialty)
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp
