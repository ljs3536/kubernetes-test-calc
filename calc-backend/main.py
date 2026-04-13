import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

app = FastAPI()


# --- DB 설정 ---
# 로컬 테스트 시에는 localhost, K8s 배포 시에는 서비스 이름을 사용합니다.
#DATABASE_URL = "postgresql://admin:password123@localhost:5432/calc_db"
DATABASE_URL = "postgresql://admin:password123@postgres-svc:5432/calc_db"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# DB 테이블 모델 정의
class CalcHistory(Base):
    __tablename__ = "calculations"
    id = Column(Integer, primary_key=True, index=True)
    expression = Column(String)
    result = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=engine)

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
    # 1. 실제 연산 수행
    if req.operator == '+':
        result = req.num1 + req.num2
    elif req.operator == '-':
        result = req.num1 - req.num2
    elif req.operator == '*':
        result = req.num1 * req.num2
    elif req.operator == '/':
        if req.num2 == 0:
            raise HTTPException(status_code=400, detail="0으로 나눌 수 없습니다.")
        result = req.num1 / req.num2
    else:
        raise HTTPException(status_code=400, detail="지원하지 않는 연산자입니다.")

    # 2. 저장할 수식(문자열) 만들기 -> 여기서 expr 변수가 정의됩니다!
    expr = f"{req.num1} {req.operator} {req.num2}"
    
    # 3. [파일 저장 - history1]
    with open(HISTORY_FILE, "a") as f:
        f.write(f"{expr} = {result}\n")

    # 4. [DB 저장 - history2]
    db = SessionLocal()
    try:
        new_record = CalcHistory(expression=expr, result=result)
        db.add(new_record)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"DB 저장 실패: {e}")
    finally:
        db.close()

    return {"result": result}

@app.get("/history")
async def get_history():
    # 저장된 기록 읽어오기
    if not os.path.exists(HISTORY_FILE):
        return {"history": []}
    with open(HISTORY_FILE, "r") as f:
        lines = f.readlines()
    return {"history": [line.strip() for line in lines[-10:]]} # 최근 10개만 반환

@app.get("/history2")
async def get_history_db():
    # DB에서 최신 기록 10개 가져오기
    db = SessionLocal()
    records = db.query(CalcHistory).order_by(CalcHistory.id.desc()).limit(10).all()
    db.close()
    return {"history": [f"{r.expression} = {r.result}" for r in records]}