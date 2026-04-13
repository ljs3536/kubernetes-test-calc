"use client";

import { useState, useEffect } from "react";

//const API_BASE_URL = "http://localhost:8000";
const API_BASE_URL = "http://192.168.1.101:31001";

export default function CalculatorPage() {
  const [num1, setNum1] = useState("");
  const [num2, setNum2] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [historyFile, setHistoryFile] = useState<string[]>([]);
  const [historyDB, setHistoryDB] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // 계산 이력을 가져오는 함수
  // 파일과 DB에서 각각 이력을 가져오는 함수
  const fetchHistory = async () => {
    try {
      // 1. 파일 이력 (history1) 호출
      const resFile = await fetch(`${API_BASE_URL}/history`);
      if (resFile.ok) {
        const dataFile = await resFile.json();
        setHistoryFile(dataFile.history);
      }

      // 2. DB 이력 (history2) 호출
      const resDB = await fetch(`${API_BASE_URL}/history2`);
      if (resDB.ok) {
        const dataDB = await resDB.json();
        setHistoryDB(dataDB.history);
      }
    } catch (error) {
      console.error("이력을 불러오는데 실패했습니다:", error);
    }
  };

  // 페이지 로드 시 초기 이력 호출
  useEffect(() => {
    fetchHistory();
  }, []);

  const handleCalculate = async (operator: string) => {
    if (!num1 || !num2) return;
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/calculate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          num1: parseFloat(num1),
          num2: parseFloat(num2),
          operator: operator,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setResult(String(data.result));
        await fetchHistory(); // 계산 직후 이력 갱신
      }
    } catch (error) {
      setResult("에러 발생");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4 gap-6">
      <div className="bg-white text-black p-8 rounded-xl shadow-lg w-full max-w-md">
        <h1 className="text-2xl font-bold text-center text-gray-800 mb-6">
          Cloud-Native 계산기 ☁️
        </h1>
        {/* ... 입력창 및 버튼 영역 (이전과 동일) ... */}
        <div className="space-y-4">
          <div className="flex space-x-4">
            <input
              type="number"
              value={num1}
              onChange={(e) => setNum1(e.target.value)}
              placeholder="숫자 1"
              className="w-1/2 p-3 border rounded-lg"
            />
            <input
              type="number"
              value={num2}
              onChange={(e) => setNum2(e.target.value)}
              placeholder="숫자 2"
              className="w-1/2 p-3 border rounded-lg"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["+", "-", "*", "/"].map((op) => (
              <button
                key={op}
                onClick={() => handleCalculate(op)}
                className="bg-blue-500 text-white p-3 rounded-lg"
              >
                {op}
              </button>
            ))}
          </div>
          <div className="mt-4 p-4 bg-gray-50 rounded-lg text-center font-bold">
            {loading ? "계산 중..." : result || "결과 대기 중"}
          </div>
        </div>
      </div>

      {/* 이력 표출 영역 (좌: 파일 / 우: DB) */}
      <div className="flex flex-col md:flex-row gap-6 w-full max-w-4xl">
        {/* 파일 이력 컨테이너 */}
        <div className="flex-1 bg-white p-6 rounded-xl shadow-md border-t-4 border-green-500">
          <h2 className="text-lg font-semibold mb-4 text-gray-700 flex justify-between">
            <span>📄 파일 저장소 (PV)</span>
            <span className="text-sm font-normal text-gray-400 bg-gray-100 px-2 py-1 rounded">
              /history
            </span>
          </h2>
          <ul className="space-y-2">
            {historyFile.length > 0 ? (
              historyFile.map((item, index) => (
                <li
                  key={index}
                  className="text-sm text-gray-600 bg-gray-50 p-2 rounded"
                >
                  {item}
                </li>
              ))
            ) : (
              <li className="text-sm text-gray-400 text-center">
                기록이 없습니다.
              </li>
            )}
          </ul>
        </div>

        {/* DB 이력 컨테이너 */}
        <div className="flex-1 bg-white p-6 rounded-xl shadow-md border-t-4 border-blue-500">
          <h2 className="text-lg font-semibold mb-4 text-gray-700 flex justify-between">
            <span>🐘 PostgreSQL (DB)</span>
            <span className="text-sm font-normal text-gray-400 bg-gray-100 px-2 py-1 rounded">
              /history2
            </span>
          </h2>
          <ul className="space-y-2">
            {historyDB.length > 0 ? (
              historyDB.map((item, index) => (
                <li
                  key={index}
                  className="text-sm text-gray-600 bg-gray-50 p-2 rounded"
                >
                  {item}
                </li>
              ))
            ) : (
              <li className="text-sm text-gray-400 text-center">
                기록이 없습니다.
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
