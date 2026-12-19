import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.routes.ai import router

app = FastAPI(title="LegalEase AI Service", version="1.1.0")

origins = [x.strip() for x in os.getenv("CLIENT_URL", "http://localhost:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins or ["http://localhost:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)

@app.get("/")
def root():
    return {"service":"LegalEase AI", "status":"ok", "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip())}

@app.get("/health")
def health():
    return {"status":"ok", "service":"LegalEase AI", "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip())}

@app.exception_handler(Exception)
async def unhandled_exception(request: Request, exc: Exception):
    print(f"Unhandled AI service error: {exc}")
    return JSONResponse(status_code=500, content={"message":"AI service internal error"})
