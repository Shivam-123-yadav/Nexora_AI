"""
Runs short code snippets in isolated subprocesses with a hard timeout.

SECURITY NOTE: subprocess isolation is a *baseline* safeguard only. For a
production deployment, run this inside a locked-down container/microVM
(e.g. gVisor, Firecracker, Docker with no network + read-only fs + strict
resource limits) rather than a bare subprocess on the host.
"""
import asyncio
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile

DEFAULT_TIMEOUT_SECONDS = 10


class CodeExecutionError(RuntimeError):
    pass


def _normalize_language(language: str) -> str:
    return (language or "python").strip().lower()


def _require_binary(binary: str) -> str:
    path = shutil.which(binary)
    if not path:
        raise CodeExecutionError(f"Required runtime '{binary}' is not installed on this server.")
    return path


def _run_command(command, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=timeout_seconds, check=False)
    except FileNotFoundError as exc:
        raise CodeExecutionError(f"Required runtime for command '{command[0]}' is not installed.") from exc
    except subprocess.TimeoutExpired as exc:
        raise CodeExecutionError(f"Execution timed out after {timeout_seconds}s") from exc

    if result.returncode != 0:
        stderr = (result.stderr or result.stdout).strip()
        raise CodeExecutionError(stderr or "Unknown execution error")

    return (result.stdout or "").replace("\r\n", "\n")


async def run_python(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name

    try:
        try:
            result = await asyncio.to_thread(
                subprocess.run,
                [sys.executable, "-I", tmp_path],
                capture_output=True,
                timeout=timeout_seconds,
                check=False,
            )
        except subprocess.TimeoutExpired as exc:
            raise CodeExecutionError(f"Execution timed out after {timeout_seconds}s") from exc

        if result.returncode != 0:
            raise CodeExecutionError(result.stderr.decode(errors="ignore") or "Unknown execution error")
        return result.stdout.decode(errors="ignore").replace("\r\n", "\n")
    finally:
        os.unlink(tmp_path)


async def run_sql(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    query = code.strip().rstrip(";")
    if not query:
        raise CodeExecutionError("No SQL query provided")

    def _execute_sql() -> str:
        conn = sqlite3.connect(":memory:")
        try:
            cursor = conn.execute(query)
            rows = cursor.fetchall()
            if not rows:
                return "Query executed successfully."
            headers = [description[0] for description in cursor.description]
            if headers:
                output_lines = [" | ".join(headers)]
                output_lines.extend(" | ".join(str(value) for value in row) for row in rows)
                return "\n".join(output_lines)
            return str(rows)
        finally:
            conn.close()

    try:
        return await asyncio.to_thread(_execute_sql)
    except sqlite3.Error as exc:
        raise CodeExecutionError(str(exc)) from exc


async def run_javascript(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    _require_binary("node")
    return await asyncio.to_thread(_run_command, ["node", "-e", code], timeout_seconds)


async def run_typescript(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    _require_binary("node")
    _require_binary("npx")
    with tempfile.NamedTemporaryFile(mode="w", suffix=".ts", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name
    try:
        output = await asyncio.to_thread(_run_command, ["npx", "--yes", "tsx", tmp_path], timeout_seconds)
        return output
    finally:
        os.unlink(tmp_path)


async def run_java(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    with tempfile.TemporaryDirectory() as tmpdir:
        source_path = os.path.join(tmpdir, "Main.java")
        with open(source_path, "w", encoding="utf-8") as tmp:
            tmp.write(code)

        _require_binary("javac")
        await asyncio.to_thread(_run_command, ["javac", source_path], timeout_seconds)
        return await asyncio.to_thread(_run_command, ["java", "-cp", tmpdir, "Main"], timeout_seconds)


async def run_cpp(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    with tempfile.TemporaryDirectory() as tmpdir:
        source_path = os.path.join(tmpdir, "main.cpp")
        exe_path = os.path.join(tmpdir, "main")
        with open(source_path, "w", encoding="utf-8") as tmp:
            tmp.write(code)

        _require_binary("g++")
        await asyncio.to_thread(_run_command, ["g++", "-std=c++17", source_path, "-o", exe_path], timeout_seconds)
        return await asyncio.to_thread(_run_command, [exe_path], timeout_seconds)


async def run_go(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    _require_binary("go")
    with tempfile.NamedTemporaryFile(mode="w", suffix=".go", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name
    try:
        return await asyncio.to_thread(_run_command, ["go", "run", tmp_path], timeout_seconds)
    finally:
        os.unlink(tmp_path)


async def run_rust(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    with tempfile.TemporaryDirectory() as tmpdir:
        source_path = os.path.join(tmpdir, "main.rs")
        exe_path = os.path.join(tmpdir, "main")
        with open(source_path, "w", encoding="utf-8") as tmp:
            tmp.write(code)

        _require_binary("rustc")
        await asyncio.to_thread(_run_command, ["rustc", source_path, "-o", exe_path], timeout_seconds)
        return await asyncio.to_thread(_run_command, [exe_path], timeout_seconds)


async def run_php(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    _require_binary("php")
    with tempfile.NamedTemporaryFile(mode="w", suffix=".php", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name
    try:
        return await asyncio.to_thread(_run_command, ["php", tmp_path], timeout_seconds)
    finally:
        os.unlink(tmp_path)


async def run_ruby(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    _require_binary("ruby")
    with tempfile.NamedTemporaryFile(mode="w", suffix=".rb", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name
    try:
        return await asyncio.to_thread(_run_command, ["ruby", tmp_path], timeout_seconds)
    finally:
        os.unlink(tmp_path)


async def run_code(code: str, language: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    language = _normalize_language(language)
    if language == "python":
        return await run_python(code, timeout_seconds)
    if language == "javascript":
        return await run_javascript(code, timeout_seconds)
    if language == "typescript":
        return await run_typescript(code, timeout_seconds)
    if language == "java":
        return await run_java(code, timeout_seconds)
    if language == "cpp":
        return await run_cpp(code, timeout_seconds)
    if language == "go":
        return await run_go(code, timeout_seconds)
    if language == "rust":
        return await run_rust(code, timeout_seconds)
    if language == "php":
        return await run_php(code, timeout_seconds)
    if language == "ruby":
        return await run_ruby(code, timeout_seconds)
    if language == "sql":
        return await run_sql(code, timeout_seconds)
    raise CodeExecutionError(f"{language} execution is not supported yet.")
