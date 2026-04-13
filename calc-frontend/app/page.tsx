"use client";

import { useState, useEffect } from "react";

export default function CalculatorPage() {
  const [num1, setNum1] = useState("");
  const [num2, setNum2] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // 계산 이력을 가져오는 함수
  const fetchHistory = async () => {
    try {
      const response = await fetch("http://localhost:8000/history");
      if (response.ok) {
        const data = await response.json();
        setHistory(data.history);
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
      const response = await fetch("http://localhost:8000/calculate", {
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

      {/* 계산 이력 리스트 영역 */}
      <div className="bg-white p-6 rounded-xl shadow-md w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4 text-gray-700 border-b pb-2">
          최근 계산 기록 (File Storage)
        </h2>
        <ul className="space-y-2">
          {history.length > 0 ? (
            history.map((item, index) => (
              <li
                key={index}
                className="text-sm text-gray-600 bg-gray-50 p-2 rounded border-l-4 border-blue-400"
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
  );
}
