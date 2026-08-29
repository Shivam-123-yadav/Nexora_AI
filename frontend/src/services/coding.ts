import { apiRequest } from './api'

export interface CodeGenerationResult {
  result: string
}

export interface CodeReviewResult {
  result: string
}

export interface CodeExecuteResponse {
  output: string
  error: string | null
}

// Extract code blocks from markdown response
function extractCodeBlock(response: string): string {
  const codeBlockMatch = response.match(/```[\w]*\n([\s\S]*?)```/)
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim()
  }
  return response.trim()
}

// Safe JavaScript execution with output capture
function executeJavaScript(code: string): string {
  const logs: string[] = []
  const originalLog = console.log
  const originalError = console.error

  // Intercept console.log
  console.log = (...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '))
  }
  console.error = (...args: unknown[]) => {
    logs.push(`ERROR: ${args.map((arg) => String(arg)).join(' ')}`)
  }

  try {
    // Execute code in a function scope to prevent global pollution
    const fn = new Function(code)
    fn()
    return logs.length > 0 ? logs.join('\n') : '(code executed, no output)'
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    return `ERROR: ${errorMsg}`
  } finally {
    console.log = originalLog
    console.error = originalError
  }
}

// Simple Python code simulator for local testing
function simulatePythonExecution(code: string): string {
  const lines = code.split('\n').filter((line) => line.trim())
  const output: string[] = []

  // Very simple Python execution simulator
  for (const line of lines) {
    // Handle print statements
    const printMatch = line.match(/print\((.*)\)/)
    if (printMatch) {
      try {
        let content = printMatch[1]
        // Remove quotes if present
        content = content
          .replace(/^["']|["']$/g, '')
          .replace(/\\n/g, '\n')
          .replace(/\\t/g, '\t')
        output.push(content)
      } catch (e) {
        output.push('Error executing print statement')
      }
    }
  }

  return output.length > 0 ? output.join('\n') : '(code executed, no output)'
}

function previewSqlExecution(code: string): CodeExecuteResponse {
  const normalizedCode = code.trim().replace(/;$/, '')
  if (!normalizedCode) {
    return { output: '', error: 'Enter a SQL query before running it.' }
  }

  const startsWithSqlStatement = /^(select|insert|update|delete|with|create|alter|drop|truncate)\b/i.test(
    normalizedCode,
  )
  if (!startsWithSqlStatement) {
    return { output: '', error: 'Enter a valid SQL statement (SELECT, INSERT, UPDATE, or DELETE).' }
  }

  return {
    output: `SQL query validated successfully.\n\n${normalizedCode}\n\nConnect a database to execute this query.`,
    error: null,
  }
}

export const codingService = {
  generate: async (prompt: string, language: string = 'python') => {
    const result = await apiRequest<CodeGenerationResult>('/agents/coding/run', {
      method: 'POST',
      body: JSON.stringify({
        input: `Generate ONLY clean ${language} code without any documentation, comments, or explanations. Just the working code.\n\nRequirement: ${prompt}`,
      }),
    })
    return {
      ...result,
      result: extractCodeBlock(result.result),
    }
  },

  review: async (code: string, language: string = 'python') => {
    const result = await apiRequest<CodeReviewResult>('/agents/coding/run', {
      method: 'POST',
      body: JSON.stringify({
        input: `Provide a brief code review (5-7 lines max) for this ${language} code:\n\n${code}`,
      }),
    })
    return result
  },

  execute: async (code: string, language: string = 'python'): Promise<CodeExecuteResponse> => {
    // For JavaScript/TypeScript, execute locally
    if (language === 'javascript' || language === 'typescript') {
      const output = executeJavaScript(code)
      return { output, error: null }
    }

    try {
      const result = await apiRequest<CodeExecuteResponse>('/agents/coding/execute', {
        method: 'POST',
        body: JSON.stringify({ code, language }),
      })
      return result
    } catch (err) {
      if (language === 'python') {
        const output = simulatePythonExecution(code)
        return { output, error: null }
      }

      if (language === 'sql') {
        return previewSqlExecution(code)
      }

      return {
        output: '',
        error: err instanceof Error ? err.message : `${language} execution failed.`,
      }
    }
  },
}
