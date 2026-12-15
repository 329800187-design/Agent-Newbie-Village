export interface PythonExperiment {
  id: string;
  title: string;
  code: string;
  input: Record<string, unknown>;
  expectedOutput: string;
  failureCode: string;
  failureCodeSample: string;
  validate(stdout: string, status: string): boolean;
}

const experiments: Omit<PythonExperiment, "validate">[] = [
  { id: "PY01", title: "变量与数据类型", code: 'amount = input["amount"]\nprint(type(amount).__name__)\nprint(amount + 2)', input: { amount: 3 }, expectedOutput: "int\n5\n", failureCode: "TYPE_MISMATCH", failureCodeSample: 'amount = "3"\nprint(amount + 2)' },
  { id: "PY02", title: "字符串处理", code: 'text = input["text"].strip().upper()\nprint(text)', input: { text: " brief " }, expectedOutput: "BRIEF\n", failureCode: "STRING_NORMALIZATION_MISSING", failureCodeSample: 'print(input["text"])' },
  { id: "PY03", title: "列表和字典", code: 'record = {"name": input["name"], "tags": ["ai", "practice"]}\nprint(record["tags"][0])', input: { name: "demo" }, expectedOutput: "ai\n", failureCode: "KEY_OR_INDEX_ERROR", failureCodeSample: 'print(record["missing"])' },
  { id: "PY04", title: "条件判断", code: 'score = input["score"]\nprint("pass" if score >= 60 else "retry")', input: { score: 72 }, expectedOutput: "pass\n", failureCode: "BRANCH_RULE_ERROR", failureCodeSample: 'print("pass" if score >= 80 else "retry")' },
  { id: "PY05", title: "循环", code: 'total = 0\nfor value in input["values"]:\n    total += value\nprint(total)', input: { values: [1, 2, 3] }, expectedOutput: "6\n", failureCode: "LOOP_BOUNDARY_ERROR", failureCodeSample: 'for value in input["values"][:2]:\n    total += value' },
  { id: "PY06", title: "函数", code: 'def double(value):\n    return value * 2\nprint(double(input["value"]))', input: { value: 4 }, expectedOutput: "8\n", failureCode: "FUNCTION_RETURN_MISSING", failureCodeSample: 'def double(value):\n    value * 2' },
  { id: "PY07", title: "文件读写", code: 'from pathlib import Path\npath = Path("/workspace/virtual.txt")\npath.write_text(input["virtual_file"])\nprint(path.read_text().strip())', input: { virtual_file: "hello file" }, expectedOutput: "hello file\n", failureCode: "VIRTUAL_FILE_REQUIRED", failureCodeSample: 'open("/etc/passwd").read()' },
  { id: "PY08", title: "JSON", code: 'import json\nrecord = json.loads(input["json_text"])\nprint(record["id"])', input: { json_text: '{"id":"A-1"}' }, expectedOutput: "A-1\n", failureCode: "JSON_PARSE_ERROR", failureCodeSample: 'json.loads("{bad")' },
  { id: "PY09", title: "CSV", code: 'import csv, io\nrows = list(csv.DictReader(io.StringIO(input["csv"])))\nprint(len(rows))', input: { csv: "name,value\na,1\nb,2\n" }, expectedOutput: "2\n", failureCode: "CSV_HEADER_ERROR", failureCodeSample: 'rows = list(csv.DictReader(io.StringIO("bad")))' },
  { id: "PY10", title: "数据清洗", code: 'values = [int(value) for value in input["values"] if value != ""]\nprint(sum(values))', input: { values: ["2", "", "3"] }, expectedOutput: "5\n", failureCode: "MISSING_VALUE_ERROR", failureCodeSample: 'values = [int(value) for value in input["values"]]' },
  { id: "PY11", title: "异常处理", code: 'try:\n    print(10 // input["divisor"])\nexcept ZeroDivisionError:\n    print("invalid")', input: { divisor: 0 }, expectedOutput: "invalid\n", failureCode: "EXCEPTION_UNHANDLED", failureCodeSample: 'print(10 // input["divisor"])' },
  { id: "PY12", title: "Debug", code: 'value = input["value"]\nprint(value + 1)', input: { value: 4 }, expectedOutput: "5\n", failureCode: "NAME_OR_TYPE_DEBUG_ERROR", failureCodeSample: 'print(value + missing)' },
  { id: "PY13", title: "模块和依赖", code: 'import math\nprint(math.sqrt(input["value"]))', input: { value: 9 }, expectedOutput: "3.0\n", failureCode: "DEPENDENCY_NOT_ALLOWED", failureCodeSample: 'import requests' },
  { id: "PY14", title: "小型数据处理项目", code: 'import json\nvalues = [row["value"] for row in input["rows"]]\nsummary = {"count": len(values), "total": sum(values)}\nprint(json.dumps(summary, separators=(",", ":")))', input: { rows: [{ value: 2 }, { value: 3 }] }, expectedOutput: '{"count":2,"total":5}\n', failureCode: "PROJECT_OUTPUT_INVALID", failureCodeSample: 'print({"total": sum(values)})' },
];

export const PYTHON_EXPERIMENTS: readonly PythonExperiment[] = experiments.map(experiment => ({
  ...experiment,
  validate: (stdout, status) => status === "ok" && stdout === experiment.expectedOutput,
}));
