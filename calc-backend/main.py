import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

app = FastAPI()

# 파일 저장 경로 설정 (K8s PVC가 마운트될 위치)
STORAGE_DIR = "storage"
HISTORY_FILE = os.path.join(STORAGE_DIR, "history.txt")

# 저장 디렉터리 생성
if not os.path.exists(STORAGE_DIR):
    os.makedirs(STORAGE_DIR)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class CalcRequest(BaseModel):
    num1: float
    num2: float
    operator: str

@app.post("/calculate")
async def calculate(req: CalcRequest):
    # 1. 계산 수행
    if req.operator == '+': result = req.num1 + req.num2
    elif req.operator == '-': result = req.num1 - req.num2
    elif req.operator == '*': result = req.num1 * req.num2
    elif req.operator == '/':
        if req.num2 == 0: raise HTTPException(status_code=400, detail="0으로 나눌 수 없음")
        result = req.num1 / req.num2
    
    # 2. 파일에 기록 (Append 모드)
    log_entry = f"{req.num1} {req.operator} {req.num2} = {result}\n"
    with open(HISTORY_FILE, "a") as f:
        f.write(log_entry)

    return {"result": result}

@app.get("/history")
async def get_history():
    # 저장된 기록 읽어오기
    if not os.path.exists(HISTORY_FILE):
        return {"history": []}
    with open(HISTORY_FILE, "r") as f:
        lines = f.readlines()
    return {"history": [line.strip() for line in lines[-10:]]} # 최근 10개만 반환