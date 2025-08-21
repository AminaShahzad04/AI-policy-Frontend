"""
Chat API endpoints for QA functionality
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
import uuid
import logging
from datetime import datetime

from app.db.database import get_db
from app.schemas.chat import ChatRequest, ChatResponse, ChatHistory, FeedbackRequest, FeedbackResponse, UserChatSessions, ChatSessionSummary
from app.schemas.feedback import FeedbackCreate, FeedbackResponse as FeedbackModelResponse
from app.services.rag_service_simple import RAGService
from app.services.ai_logging import AILogService
from app.services.analytics_service import UsageAnalyticsService
from app.models.chat_session import ChatSession, ChatMessage
from app.models.feedback import Feedback
from app.dependencies import get_current_user_optional
from app.models.user import User

router = APIRouter()
logger = logging.getLogger(__name__)

# Initialize RAG service
rag_service = RAGService()

@router.post("/ask", response_model=ChatResponse)
async def ask_question(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Ask a question to the AI assistant
    - Anonymous users get answers from public policy documents
    - Authenticated users get answers from their uploaded documents
    """
    try:
        # Generate session ID if not provided
        if not request.session_id:
            request.session_id = str(uuid.uuid4())
        
        # Get or create chat session
        chat_session = db.query(ChatSession).filter(
            ChatSession.session_id == request.session_id
        ).first()
        
        if not chat_session:
            chat_session = ChatSession(
                session_id=request.session_id,
                user_id=current_user.id if current_user else None,
                is_anonymous=current_user is None
            )
            db.add(chat_session)
            db.commit()
            db.refresh(chat_session)
        
        # Save user message
        user_message = ChatMessage(
            session_id=request.session_id,
            message_type="user",
            content=request.question,
            message_metadata={"timestamp": "now"}
        )
        db.add(user_message)
        
        # Get answer from RAG service
        start_time = datetime.utcnow()
        user_id = current_user.id if current_user else None
        rag_response = rag_service.ask_question(
            question=request.question,
            collection_name="",  # Will be determined in RAG service
            user_id=user_id,
            session_id=request.session_id
        )
        
        # Calculate response time
        response_time = (datetime.utcnow() - start_time).total_seconds()
        
        # Save assistant message
        assistant_message = ChatMessage(
            session_id=request.session_id,
            message_type="assistant",
            content=rag_response["answer"],
            message_metadata={
                "sources": rag_response["sources"],
                "rag_metadata": rag_response["metadata"],
                "response_time": response_time
            }
        )
        db.add(assistant_message)
        db.commit()
        
        # Track analytics
        try:
            UsageAnalyticsService.track_chat_query(
                db=db,
                user_id=user_id,
                session_id=request.session_id,
                query_text=request.question,
                response_successful=True,
                response_time=response_time,
                tokens_used=rag_response["metadata"].get("tokens_used"),
                sources_count=len(rag_response["sources"])
            )
        except Exception as analytics_error:
            logger.warning(f"Failed to track analytics: {analytics_error}")
        
        # Prepare response
        response = ChatResponse(
            session_id=request.session_id,
            answer=rag_response["answer"],
            sources=rag_response["sources"],
            metadata=rag_response["metadata"]
        )
        
        return response
        
    except Exception as e:
        logger.error(f"Error in ask_question: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while processing your question"
        )

@router.get("/sessions", response_model=UserChatSessions)
async def get_user_chat_sessions(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Get all chat sessions for the current user
    
    Returns a list of all chat sessions belonging to the authenticated user, sorted by most recent activity.
    
    **Response includes:**
    - Session ID and timestamps
    - Message count per session
    - Preview of the first user message
    - Session type (anonymous vs authenticated)
    
    **Authentication required:** This endpoint requires a valid user token.
    """
    try:
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required to view chat sessions"
            )
        
        # Get all chat sessions for the user
        chat_sessions = db.query(ChatSession).filter(
            ChatSession.user_id == current_user.id
        ).order_by(ChatSession.updated_at.desc()).all()
        
        session_summaries = []
        for session in chat_sessions:
            # Get message count and first user message
            messages = db.query(ChatMessage).filter(
                ChatMessage.session_id == session.session_id
            ).order_by(ChatMessage.created_at).all()
            
            first_user_message = None
            for msg in messages:
                if msg.message_type == "user":
                    first_user_message = msg.content[:100] + ("..." if len(msg.content) > 100 else "")
                    break
            
            session_summary = ChatSessionSummary(
                session_id=session.session_id,
                created_at=session.created_at.isoformat(),
                updated_at=session.updated_at.isoformat() if session.updated_at else None,
                message_count=len(messages),
                first_message=first_user_message,
                is_anonymous=session.is_anonymous
            )
            session_summaries.append(session_summary)
        
        return UserChatSessions(
            sessions=session_summaries,
            total_count=len(session_summaries)
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in get_user_chat_sessions: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while retrieving chat sessions"
        )

@router.get("/history/{session_id}", response_model=ChatHistory)
async def get_chat_history(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Get chat history for a specific session
    
    Retrieves the complete conversation history for a given session ID, including all user and assistant messages.
    
    **Parameters:**
    - `session_id`: The unique identifier for the chat session
    
    **Response includes:**
    - All messages in chronological order
    - Message metadata (sources, timestamps, etc.)
    - Session information (anonymous status)
    
    **Access Control:** Users can only access their own sessions. Anonymous sessions are accessible without authentication.
    """
    try:
        # Get chat session
        chat_session = db.query(ChatSession).filter(
            ChatSession.session_id == session_id
        ).first()
        
        if not chat_session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Chat session not found"
            )
        
        # Check if user has access to this session
        if chat_session.user_id and (not current_user or current_user.id != chat_session.user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Get messages
        messages = db.query(ChatMessage).filter(
            ChatMessage.session_id == session_id
        ).order_by(ChatMessage.created_at).all()
        
        # Format messages
        formatted_messages = []
        for msg in messages:
            formatted_messages.append({
                "type": msg.message_type,
                "content": msg.content,
                "metadata": msg.message_metadata,
                "timestamp": msg.created_at.isoformat()
            })
        
        return ChatHistory(
            session_id=session_id,
            messages=formatted_messages,
            is_anonymous=chat_session.is_anonymous
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in get_chat_history: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while retrieving chat history"
        )

@router.post("/feedback", response_model=FeedbackResponse)
async def provide_feedback(
    request: FeedbackRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Provide feedback on an AI response
    
    This endpoint allows users to rate and comment on AI assistant responses for continuous improvement.
    
    **Rating System:**
    - **1 star**: Poor response - Incorrect, unhelpful, or irrelevant information (Sad Emoji)
    - **2 stars**: Acceptable response - Partially correct but could be improved (Normal/Plain Emoji)
    - **3 stars**: Excellent response - Accurate, helpful, and well-structured (Happy Emoji)
    
    **Parameters:**
    - `session_id`: The chat session ID containing the message
    - `message_id`: The specific assistant message ID to rate
    - `rating`: Integer from 1-3 stars based on the system above
    - `comment`: Optional text feedback for additional context
    
    **Usage Notes:**
    - Feedback is used to improve AI model performance through analytics
    - Higher-rated responses may be used for model fine-tuning
    - Comments help identify specific areas for improvement
    - Feedback is associated with the user account if authenticated
    """
    try:
        # Find the message
        message = db.query(ChatMessage).filter(
            ChatMessage.id == request.message_id,
            ChatMessage.session_id == request.session_id,
            ChatMessage.message_type == "assistant"
        ).first()
        
        if not message:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found"
            )
        
        # Create feedback record in database
        feedback = Feedback(
            message_id=request.message_id,
            user_id=current_user.id if current_user else None,
            rating=request.rating,
            comment=request.comment
        )
        
        db.add(feedback)
        db.commit()
        db.refresh(feedback)
        
        # Also update message metadata for backward compatibility
        if not message.message_metadata:
            message.message_metadata = {}
        
        message.message_metadata["feedback"] = {
            "rating": request.rating,
            "comment": request.comment,
            "user_id": current_user.id if current_user else None,
            "timestamp": datetime.utcnow().isoformat(),
            "feedback_id": feedback.id
        }
        
        db.commit()
        
        # Log feedback for analytics
        AILogService.log_user_feedback(
            session_id=request.session_id,
            message_id=request.message_id,
            user_id=current_user.id if current_user else None,
            rating=request.rating,
            comment=request.comment,
            response_content=message.content,
            sources_used=message.message_metadata.get("sources", [])
        )
        
        # Track feedback analytics
        try:
            UsageAnalyticsService.track_feedback_submission(
                db=db,
                user_id=current_user.id if current_user else None,
                message_id=request.message_id,
                rating=request.rating,
                has_comment=bool(request.comment)
            )
        except Exception as analytics_error:
            logger.warning(f"Failed to track feedback analytics: {analytics_error}")
        
        logger.info(f"Feedback received for message {request.message_id}: {request.rating} stars")
        
        return FeedbackResponse(
            message="Feedback recorded successfully",
            feedback_id=feedback.id
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in provide_feedback: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while recording feedback"
        )
