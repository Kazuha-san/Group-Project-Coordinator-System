// Gemini API client for NexusConnect AI Assistant
// Handles calls to both Gemini Flash (fast/cheap) and Gemini Pro (powerful/expensive)

// ==================== CONFIGURATION ====================
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_FLASH_MODEL = 'gemini-2.5-flash';
const GEMINI_PRO_MODEL = 'gemini-3.5-flash';

// ==================== UTILITY FUNCTIONS ====================
const callGemini = async (model, prompt) => {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key not configured. Please set VITE_GEMINI_API_KEY in environment variables.');
  }

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      return data.candidates[0].content.parts[0].text;
    } else {
      throw new Error('No valid response from Gemini');
    }
  } catch (error) {
    console.error('Gemini API call failed:', error);
    throw new Error(`Failed to get AI response: ${error.message}`);
  }
};

// ==================== PUBLIC API ====================

/**
 * Call Gemini Flash (fast, cheap) for classification, validation, and RAG responses
 * @param {string} prompt - The complete prompt including security rules
 * @returns {Promise<string>} - The model's response
 */
export const callGeminiFlash = async (prompt) => {
  return callGemini(GEMINI_FLASH_MODEL, prompt);
};

/**
 * Call Gemini Pro (powerful, expensive) for plan generation and complex reasoning
 * @param {string} prompt - The complete prompt including security rules
 * @returns {Promise<string>} - The model's response
 */
export const callGeminiPro = async (prompt) => {
  return callGemini(GEMINI_PRO_MODEL, prompt);
};

/**
 * Shared enhancement function for descriptions across the app
 * @param {string} prompt - The enhancement prompt (from assistantConfig.js)
 * @returns {Promise<string>} - Enhanced description
 */
export const enhanceDescription = async (prompt) => {
  return callGeminiFlash(prompt);
};

/**
 * Stream Gemini response for real-time typing effect
 * @param {string} model - 'gemini-2.0-flash' or other Gemini model name
 * @param {string} prompt - The prompt
 * @param {function} onChunk - Callback for each chunk of text
 * @returns {Promise<string>} - Complete response
 */
export const streamGeminiResponse = async (model, prompt, onChunk) => {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key not configured');
  }

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';
    let buffer = '';
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === '[' || trimmed === ']' || trimmed === ',') continue;
        try {
          const cleaned = trimmed.replace(/^,/, '');
          const parsed = JSON.parse(cleaned);
          const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            fullResponse += text;
            onChunk(text);
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    if (buffer.trim()) {
      try {
        const cleaned = buffer.trim().replace(/^,/, '');
        const parsed = JSON.parse(cleaned);
        const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          fullResponse += text;
          onChunk(text);
        }
      } catch {
        // final incomplete or malformed chunk ignored
      }
    }

    return fullResponse;
  } catch (error) {
    console.error('Gemini streaming failed:', error);
    throw new Error(`Failed to stream AI response: ${error.message}`);
  }
};

/**
 * Stream Gemini Flash response (for RAG chat)
 * @param {string} prompt - The prompt
 * @param {function} onChunk - Callback for each chunk
 * @returns {Promise<string>} - Complete response
 */
export const streamFlashResponse = async (prompt, onChunk) => {
  return streamGeminiResponse(GEMINI_FLASH_MODEL, prompt, onChunk);
};

/**
 * Stream Gemini Pro response (for plan generation)
 * @param {string} prompt - The prompt
 * @param {function} onChunk - Callback for each chunk
 * @returns {Promise<string>} - Complete response
 */
export const streamProResponse = async (prompt, onChunk) => {
  return streamGeminiResponse(GEMINI_PRO_MODEL, prompt, onChunk);
};