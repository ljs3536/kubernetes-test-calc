const express = require("express");
const app = express();
const port = 8080;

app.get("/", (req, res) => {
  const { a, b, op } = req.query;
  let result =
    "숫자 a, b와 연산자 op(add, sub, mul)를 입력하세요. (예: ?a=10&b=5&op=add)";

  if (a && b && op) {
    const numA = parseInt(a);
    const numB = parseInt(b);
    if (op === "add") result = `${numA} + ${numB} = ${numA + numB}`;
    else if (op === "sub") result = `${numA} - ${numB} = ${numA - numB}`;
    else if (op === "mul") result = `${numA} * ${numB} = ${numA * numB}`;
  }
  res.send(`<h1>K8s 계산기 서비스</h1><p>${result}</p>`);
});

app.listen(port, () => {
  console.log(`Calculator app listening at http://localhost:${port}`);
});
